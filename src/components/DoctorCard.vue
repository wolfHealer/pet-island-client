<script setup lang="ts">
import type { Doctor } from '@/types'

defineProps<{
  doctor: Doctor
}>()

const emit = defineEmits<{
  click: [doctor: Doctor]
}>()
</script>

<template>
  <view class="doctor-card" @tap="emit('click', doctor)">
    <image
      class="doctor-card__avatar"
      :src="doctor.avatar || '/static/default-avatar.png'"
      mode="aspectFill"
    />
    <view class="doctor-card__body">
      <view class="flex-row">
        <text class="doctor-card__name">{{ doctor.name }}</text>
        <text v-if="doctor.title" class="doctor-card__title">{{ doctor.title }}</text>
      </view>
      <text v-if="doctor.specialty" class="doctor-card__hospital">{{ doctor.specialty }}</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.doctor-card {
  display: flex;
  padding: 24rpx;
  background: $white;
  border-radius: $card-radius;
  margin-bottom: 16rpx;

  &__avatar {
    width: 100rpx;
    height: 100rpx;
    border-radius: 50%;
    background: #eee;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    margin-left: 20rpx;
  }

  &__name {
    font-size: 30rpx;
    font-weight: 600;
    margin-right: 12rpx;
  }

  &__title {
    font-size: 24rpx;
    color: $primary;
  }

  &__hospital {
    display: block;
    margin-top: 8rpx;
    font-size: 24rpx;
    color: $text-secondary;
  }
}

.flex-row {
  display: flex;
  align-items: center;
}
</style>
