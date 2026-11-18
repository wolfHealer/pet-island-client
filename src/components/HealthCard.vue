<script setup lang="ts">
defineProps<{
  title: string
  desc?: string
  date?: string
  statusColor?: string
}>()
</script>

<template>
  <view class="health-card">
    <view class="health-card__dot" :style="{ background: statusColor || '#4CAF50' }" />
    <view class="health-card__body">
      <text class="health-card__title">{{ title }}</text>
      <text v-if="desc" class="health-card__desc">{{ desc }}</text>
    </view>
    <text v-if="date" class="health-card__date">{{ date }}</text>
  </view>
</template>

<style lang="scss" scoped>
.health-card {
  display: flex;
  align-items: flex-start;
  padding: 24rpx;
  background: $white;
  border-radius: $card-radius;
  margin-bottom: 16rpx;

  &__dot {
    width: 16rpx;
    height: 16rpx;
    border-radius: 50%;
    margin-top: 10rpx;
    margin-right: 16rpx;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
  }

  &__title {
    font-size: 28rpx;
    color: $text-primary;
    font-weight: 500;
  }

  &__desc {
    display: block;
    margin-top: 8rpx;
    font-size: 24rpx;
    color: $text-secondary;
  }

  &__date {
    font-size: 22rpx;
    color: $text-placeholder;
    margin-left: 12rpx;
  }
}
</style>
