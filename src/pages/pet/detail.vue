<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { usePetStore } from '@/stores/pet'
import { getPetHealthRecords, updatePet } from '@/api/pet'
import { uploadFile } from '@/api/request'
import { requireLogin } from '@/utils/permission'
import { chooseAndCompressImage } from '@/utils/platform'
import { SPECIES_LABEL, VACCINE_LABEL } from '@/utils/party'
import { ACTIVITY_LABEL, HEALTH_TYPE_LABEL, LIFE_STATUS_LABEL } from '@/utils/pet-health'
import HealthCard from '@/components/HealthCard.vue'
import type { HealthRecord, Pet } from '@/types'

const petStore = usePetStore()
const petId = ref(0)
const pet = ref<Pet | null>(null)
const health = ref<HealthRecord[]>([])

const avatar = computed(() => pet.value?.avatar_url || pet.value?.avatar || '/static/default-pet.png')
const photos = computed(() => pet.value?.photos || [])
const lifeStatus = computed(() => pet.value?.status ?? 1)
const activityText = computed(() => ACTIVITY_LABEL[pet.value?.activity_level ?? 2] || '中')

onLoad(async (query) => {
  if (!requireLogin()) return
  petId.value = Number(query?.id)
  await loadDetail()
})

onShow(async () => {
  if (!petId.value) return
  if (!pet.value) {
    await loadDetail()
    return
  }
  try {
    pet.value = await petStore.fetchDetail(petId.value)
  } catch {
    // ignore
  }
})

async function loadDetail() {
  if (!petId.value) return
  try {
    pet.value = await petStore.fetchDetail(petId.value)
    health.value = await getPetHealthRecords(petId.value)
  } catch {
    uni.showToast({ title: '加载失败', icon: 'none' })
  }
}

function speciesText(species?: string) {
  if (!species) return '-'
  return SPECIES_LABEL[species] || species
}

function previewPhoto(index: number) {
  const urls = photos.value.length ? photos.value : [avatar.value]
  uni.previewImage({ urls, current: urls[index] || urls[0] })
}

async function onChangeAvatar() {
  if (!pet.value) return
  try {
    const paths = await chooseAndCompressImage(1)
    uni.showLoading({ title: '上传中...', mask: true })
    const result = await uploadFile(paths[0], { type: 'pet_image' })
    const updated = await updatePet(pet.value.id, { avatar: result.url })
    pet.value = updated
    await petStore.fetchList(true)
    uni.hideLoading()
    uni.showToast({ title: '头像已更新', icon: 'success' })
  } catch {
    uni.hideLoading()
  }
}

function goEdit() {
  if (!pet.value) return
  uni.navigateTo({ url: `/pages/pet/edit?id=${pet.value.id}` })
}

function goHealth(tab?: string) {
  if (!pet.value) return
  const extra = tab ? `&tab=${tab}` : ''
  uni.navigateTo({ url: `/pages/pet/health?id=${pet.value.id}${extra}` })
}

function goAI() {
  if (!pet.value) return
  uni.navigateTo({ url: `/pages/ai/chat?petId=${pet.value.id}` })
}
</script>

<template>
  <view class="page detail" v-if="pet">
    <view class="hero">
      <image class="hero__avatar" :src="avatar" mode="aspectFill" @tap="onChangeAvatar" />
      <text class="hero__avatar-tip">点击更换头像</text>
      <view class="hero__name-row">
        <text class="hero__name">{{ pet.name }}</text>
        <text v-if="pet.is_default" class="badge">默认名片</text>
        <text v-if="lifeStatus !== 1" class="badge badge--muted">{{ LIFE_STATUS_LABEL[lifeStatus] }}</text>
      </view>
      <text class="hero__meta">
        {{ speciesText(pet.species) }} · {{ pet.breed || '品种未填' }}
        <template v-if="pet.age_display"> · {{ pet.age_display }}</template>
      </text>
      <text v-if="pet.description" class="hero__desc">{{ pet.description }}</text>
      <view v-if="pet.personality?.length" class="tags">
        <text v-for="tag in pet.personality" :key="tag" class="tag">{{ tag }}</text>
      </view>
    </view>

    <view class="section" v-if="photos.length">
      <text class="section__title">照片墙</text>
      <scroll-view scroll-x class="wall">
        <view class="wall__row">
          <image
            v-for="(url, index) in photos"
            :key="url"
            class="wall__item"
            :src="url"
            mode="aspectFill"
            @tap="previewPhoto(index)"
          />
        </view>
      </scroll-view>
    </view>

    <view class="section">
      <text class="section__title">基本信息</text>
      <view class="info-card">
        <view class="info-row"><text>品种</text><text>{{ pet.breed || '-' }}</text></view>
        <view class="info-row"><text>体重</text><text>{{ pet.weight != null ? pet.weight + ' kg' : '-' }}</text></view>
        <view class="info-row"><text>生日</text><text>{{ pet.birthday || '-' }}</text></view>
        <view class="info-row">
          <text>性别</text>
          <text>{{ pet.gender === 1 ? '公' : pet.gender === 2 ? '母' : '未知' }}</text>
        </view>
        <view class="info-row"><text>绝育</text><text>{{ pet.is_neutered ? '已绝育' : '未绝育' }}</text></view>
        <view class="info-row">
          <text>疫苗摘要</text>
          <text>{{ VACCINE_LABEL[pet.vaccine_status || 0] }}</text>
        </view>
        <view class="info-row"><text>活跃度</text><text>{{ activityText }}</text></view>
        <view class="info-row"><text>档案状态</text><text>{{ LIFE_STATUS_LABEL[lifeStatus] }}</text></view>
        <view class="info-row"><text>芯片号</text><text>{{ pet.microchip_no || '-' }}</text></view>
      </view>
    </view>

    <view class="section" v-if="pet.allergies?.length || pet.chronic_conditions?.length">
      <text class="section__title">健康备注</text>
      <view class="info-card">
        <view v-if="pet.allergies?.length" class="note">
          <text class="note__label">过敏源</text>
          <view class="tags tags--left">
            <text v-for="tag in pet.allergies" :key="tag" class="tag">{{ tag }}</text>
          </view>
        </view>
        <view v-if="pet.chronic_conditions?.length" class="note">
          <text class="note__label">慢性病</text>
          <view class="tags tags--left">
            <text v-for="tag in pet.chronic_conditions" :key="tag" class="tag">{{ tag }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section__head" @tap="goHealth()">
        <text class="section__title">健康档案</text>
        <text class="section__more">疫苗·体重·用药·提醒</text>
      </view>
      <view class="hub">
        <view class="hub__item" @tap="goHealth('record')">体检</view>
        <view class="hub__item" @tap="goHealth('vaccine')">疫苗</view>
        <view class="hub__item" @tap="goHealth('weight')">体重</view>
        <view class="hub__item" @tap="goHealth('med')">用药</view>
        <view class="hub__item" @tap="goHealth('remind')">提醒</view>
      </view>
      <HealthCard
        v-for="item in health.slice(0, 3)"
        :key="item.id"
        :title="item.title"
        :desc="HEALTH_TYPE_LABEL[item.type] || item.type"
        :date="item.date"
        :status-color="item.type === 'disease' ? '#EF5350' : '#4CAF50'"
      />
      <view v-if="!health.length" class="empty-tip">暂无体检或疾病记录</view>
    </view>

    <view class="actions safe-bottom">
      <view class="btn outline" @tap="goEdit">编辑资料</view>
      <view class="btn primary" @tap="goAI">AI 分析</view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48rpx 32rpx 32rpx;
  background: linear-gradient(180deg, #e8f5e9, $bg-color);

  &__avatar {
    width: 160rpx;
    height: 160rpx;
    border-radius: 50%;
    background: #eee;
    border: 6rpx solid #fff;
  }

  &__avatar-tip {
    margin-top: 10rpx;
    font-size: 22rpx;
    color: $primary;
  }

  &__name-row {
    display: flex;
    align-items: center;
    gap: 12rpx;
    margin-top: 20rpx;
  }

  &__name {
    font-size: 40rpx;
    font-weight: 700;
  }

  &__meta,
  &__desc {
    margin-top: 8rpx;
    font-size: 26rpx;
    color: $text-secondary;
    text-align: center;
  }

  &__desc {
    line-height: 1.5;
  }
}

.badge {
  padding: 4rpx 12rpx;
  color: $primary;
  background: rgba(76, 175, 80, 0.12);
  border-radius: 16rpx;
  font-size: 20rpx;

  &--muted {
    color: $text-secondary;
    background: rgba(0, 0, 0, 0.06);
  }
}

.tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10rpx;
  margin-top: 16rpx;

  &--left {
    justify-content: flex-start;
    margin-top: 8rpx;
  }
}

.tag {
  padding: 6rpx 16rpx;
  background: #fff;
  border-radius: 20rpx;
  color: $primary;
  font-size: 22rpx;
}

.section {
  padding: 16rpx 32rpx 0;

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    margin-bottom: 16rpx;
  }

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }

  &__more {
    font-size: 22rpx;
    color: $primary;
  }
}

.hub {
  display: flex;
  gap: 12rpx;
  margin-bottom: 16rpx;

  &__item {
    flex: 1;
    height: 64rpx;
    border-radius: 16rpx;
    background: $white;
    color: $primary;
    font-size: 22rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

.wall {
  width: 100%;

  &__row {
    display: flex;
    gap: 12rpx;
  }

  &__item {
    width: 180rpx;
    height: 180rpx;
    border-radius: 12rpx;
    background: #eee;
    flex-shrink: 0;
  }
}

.info-card {
  background: $white;
  border-radius: $card-radius;
  padding: 8rpx 28rpx;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 24rpx 0;
  border-bottom: 1rpx solid $border-color;
  font-size: 28rpx;

  &:last-child {
    border-bottom: none;
  }

  text:last-child {
    color: $text-secondary;
  }
}

.note {
  padding: 20rpx 0;
  border-bottom: 1rpx solid $border-color;

  &:last-child {
    border-bottom: none;
  }

  &__label {
    font-size: 24rpx;
    color: $text-secondary;
  }
}

.empty-tip {
  text-align: center;
  color: $text-placeholder;
  font-size: 24rpx;
  padding: 24rpx;
}

.actions {
  display: flex;
  gap: 20rpx;
  padding: 40rpx 32rpx;
}

.btn {
  flex: 1;
  height: 80rpx;
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  font-weight: 600;

  &.outline {
    border: 2rpx solid $primary;
    color: $primary;
    background: $white;
  }

  &.primary {
    background: $primary;
    color: #fff;
  }
}
</style>
