<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { usePetStore } from '@/stores/pet'
import { getPetHealthRecords } from '@/api/pet'
import { requireLogin } from '@/utils/permission'
import { SPECIES_LABEL, VACCINE_LABEL } from '@/utils/party'
import HealthCard from '@/components/HealthCard.vue'
import type { HealthRecord, Pet } from '@/types'

const petStore = usePetStore()
const pet = ref<Pet | null>(null)
const health = ref<HealthRecord[]>([])

const avatar = computed(() => pet.value?.avatar_url || pet.value?.avatar || '/static/default-pet.png')
const photos = computed(() => pet.value?.photos || [])

onLoad(async (query) => {
  if (!requireLogin()) return
  const id = Number(query?.id)
  if (!id) return
  try {
    pet.value = await petStore.fetchDetail(id)
    health.value = await getPetHealthRecords(id)
  } catch {
    uni.showToast({ title: '加载失败', icon: 'none' })
  }
})

function speciesText(species?: string) {
  if (!species) return '-'
  return SPECIES_LABEL[species] || species
}

function previewPhoto(index: number) {
  const urls = photos.value.length ? photos.value : [avatar.value]
  uni.previewImage({ urls, current: urls[index] || urls[0] })
}

function goEdit() {
  if (!pet.value) return
  uni.navigateTo({ url: `/pages/pet/edit?id=${pet.value.id}` })
}

function goAI() {
  if (!pet.value) return
  uni.navigateTo({ url: `/pages/ai/chat?petId=${pet.value.id}` })
}
</script>

<template>
  <view class="page detail" v-if="pet">
    <view class="hero">
      <image class="hero__avatar" :src="avatar" mode="aspectFill" @tap="previewPhoto(0)" />
      <view class="hero__name-row">
        <text class="hero__name">{{ pet.name }}</text>
        <text v-if="pet.is_default" class="badge">默认名片</text>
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
      </view>
    </view>

    <view class="section">
      <text class="section__title">健康档案</text>
      <HealthCard
        v-for="item in health"
        :key="item.id"
        :title="item.title"
        :desc="item.content || item.type"
        :date="item.date"
      />
      <view v-if="!health.length" class="empty-tip">暂无健康记录</view>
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
}

.tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10rpx;
  margin-top: 16rpx;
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
