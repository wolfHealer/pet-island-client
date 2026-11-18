<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { reportVenue } from '@/api/venue'
import { uploadFile } from '@/api/request'
import { getCurrentLocation } from '@/utils/location'
import { chooseAndCompressImage } from '@/utils/platform'
import { VENUE_CATEGORY_OPTIONS } from '@/utils/party'

const FEATURES = ['围栏', '饮水点', '便便袋', '停车场', '遮阳棚', '室内', '空调']
const SPECIES = [
  { label: '狗', value: 'dog' },
  { label: '猫', value: 'cat' },
  { label: '其他', value: 'other' }
]

const form = ref({
  name: '',
  category: 'park',
  address: '',
  description: '',
  latitude: 0,
  longitude: 0,
  pet_friendly_level: 3,
  photos: [] as string[],
  features: [] as string[],
  allowed_species: ['dog'] as string[]
})
const categoryLabel = ref('宠物公园')
const submitting = ref(false)

onLoad(async () => {
  try {
    const location = await getCurrentLocation()
    form.value.latitude = location.latitude
    form.value.longitude = location.longitude
  } catch {
    // location helper handles message
  }
})

function onCategory(e: { detail: { value: string } }) {
  const opt = VENUE_CATEGORY_OPTIONS[Number(e.detail.value)]
  if (opt) {
    form.value.category = opt.value
    categoryLabel.value = opt.label
  }
}

function toggle(list: string[], value: string) {
  const idx = list.indexOf(value)
  if (idx >= 0) list.splice(idx, 1)
  else list.push(value)
}

async function addPhoto() {
  try {
    const paths = await chooseAndCompressImage(3)
    uni.showLoading({ title: '上传中...', mask: true })
    for (const path of paths) {
      const result = await uploadFile(path, { type: 'party_image' })
      form.value.photos.push(result.url)
    }
  } catch {
    // ignore
  } finally {
    uni.hideLoading()
  }
}

async function relocate() {
  const location = await getCurrentLocation()
  form.value.latitude = location.latitude
  form.value.longitude = location.longitude
  uni.showToast({ title: '已使用当前位置', icon: 'success' })
}

async function onSubmit() {
  if (!form.value.name.trim()) {
    uni.showToast({ title: '请填写场地名称', icon: 'none' })
    return
  }
  if (!form.value.latitude || !form.value.longitude) {
    uni.showToast({ title: '请先获取定位', icon: 'none' })
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    await reportVenue({
      name: form.value.name.trim(),
      category: form.value.category,
      latitude: form.value.latitude,
      longitude: form.value.longitude,
      address: form.value.address.trim() || undefined,
      description: form.value.description.trim() || undefined,
      photos: form.value.photos,
      pet_friendly_level: form.value.pet_friendly_level,
      features: form.value.features,
      allowed_species: form.value.allowed_species
    })
    uni.showToast({ title: '已提交，待审核', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 600)
  } catch {
    // handled
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <view class="page report">
    <view class="card">
      <view class="field">
        <text>名称</text>
        <input v-model="form.name" maxlength="100" placeholder="场地名称" />
      </view>
      <picker :range="VENUE_CATEGORY_OPTIONS" range-key="label" @change="onCategory">
        <view class="field">
          <text>类型</text>
          <text>{{ categoryLabel }} ›</text>
        </view>
      </picker>
      <view class="field">
        <text>地址</text>
        <input v-model="form.address" maxlength="200" placeholder="选填" />
      </view>
      <view class="field col">
        <text>简介</text>
        <textarea v-model="form.description" maxlength="500" placeholder="环境、是否需要预约等" auto-height />
      </view>
    </view>

    <view class="card">
      <view class="field">
        <text>定位</text>
        <text @tap="relocate">{{ form.latitude ? '已定位 · 点击刷新' : '点击获取当前位置' }}</text>
      </view>
      <view class="field">
        <text>友好度</text>
        <slider
          :value="form.pet_friendly_level"
          min="1"
          max="5"
          step="1"
          activeColor="#4CAF50"
          @change="form.pet_friendly_level = Number($event.detail.value)"
        />
      </view>
      <text class="label">设施</text>
      <view class="tags">
        <text
          v-for="item in FEATURES"
          :key="item"
          :class="{ on: form.features.includes(item) }"
          @tap="toggle(form.features, item)"
        >
          {{ item }}
        </text>
      </view>
      <text class="label">允许物种</text>
      <view class="tags">
        <text
          v-for="item in SPECIES"
          :key="item.value"
          :class="{ on: form.allowed_species.includes(item.value) }"
          @tap="toggle(form.allowed_species, item.value)"
        >
          {{ item.label }}
        </text>
      </view>
      <view class="photos">
        <image v-for="url in form.photos" :key="url" :src="url" mode="aspectFill" />
        <view class="add" @tap="addPhoto">+</view>
      </view>
    </view>

    <view class="submit" :class="{ disabled: submitting }" @tap="onSubmit">
      {{ submitting ? '提交中...' : '提交审核' }}
    </view>
  </view>
</template>

<style lang="scss" scoped>
.report {
  padding: 24rpx 28rpx 60rpx;
}

.card {
  margin-bottom: 20rpx;
  padding: 8rpx 24rpx 24rpx;
  background: $white;
  border-radius: $card-radius;
}

.field {
  display: flex;
  align-items: center;
  gap: 16rpx;
  min-height: 88rpx;
  border-bottom: 1rpx solid $border-color;
  font-size: 27rpx;

  text:first-child {
    width: 120rpx;
    color: $text-secondary;
  }

  input,
  textarea {
    flex: 1;
  }

  &.col {
    flex-direction: column;
    align-items: stretch;
    padding: 20rpx 0;
  }
}

.label {
  display: block;
  margin: 18rpx 0 10rpx;
  color: $text-secondary;
  font-size: 24rpx;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;

  text {
    padding: 8rpx 16rpx;
    background: $bg-color;
    border-radius: 20rpx;
    font-size: 24rpx;

    &.on {
      color: #fff;
      background: $primary;
    }
  }
}

.photos {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 18rpx;

  image,
  .add {
    width: 140rpx;
    height: 140rpx;
    border-radius: 12rpx;
    background: $bg-color;
  }

  .add {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 48rpx;
    color: $text-placeholder;
  }
}

.submit {
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: $primary;
  border-radius: 44rpx;
  font-size: 30rpx;
  font-weight: 600;

  &.disabled {
    opacity: 0.6;
  }
}
</style>
