<script setup lang="ts">
import { computed } from 'vue'
import type { VenueListItem } from '@/types/venue'

const props = defineProps<{
  venue: VenueListItem
}>()

defineEmits<{
  click: [venue: VenueListItem]
}>()

const stars = computed(() => {
  const score = Math.round(props.venue.avg_rating || 0)
  return '★'.repeat(score) + '☆'.repeat(Math.max(5 - score, 0))
})
</script>

<template>
  <view class="venue-card" @tap="$emit('click', venue)">
    <image class="venue-card__cover" :src="venue.cover_image || '/static/logo.png'" mode="aspectFill" />
    <view class="venue-card__body">
      <view class="venue-card__head">
        <text class="venue-card__name">{{ venue.name }}</text>
        <text class="venue-card__open">{{ venue.open_status === 'open' ? '营业中' : venue.open_status === 'closed' ? '已打烊' : '时间未知' }}</text>
      </view>
      <text class="venue-card__addr">{{ venue.category_display || venue.category }} · {{ venue.distance_display || `${venue.distance}m` }}</text>
      <text class="venue-card__reason">{{ venue.recommend_reason || venue.address }}</text>
      <view class="venue-card__meta">
        <text>{{ stars }} {{ venue.avg_rating }}</text>
        <text>友好度 {{ venue.pet_friendly_level }}/5</text>
      </view>
      <view v-if="venue.tags?.length" class="venue-card__tags">
        <text v-for="tag in venue.tags" :key="tag">{{ tag }}</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.venue-card {
  display: flex;
  gap: 16rpx;
  padding: 20rpx;
  margin-bottom: 18rpx;
  background: $white;
  border-radius: $card-radius;

  &__cover {
    width: 160rpx;
    height: 160rpx;
    border-radius: 12rpx;
    background: #eee;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    justify-content: space-between;
    gap: 12rpx;
  }

  &__name {
    flex: 1;
    font-size: 30rpx;
    font-weight: 600;
  }

  &__open {
    color: $primary;
    font-size: 22rpx;
  }

  &__addr,
  &__reason,
  &__meta {
    display: block;
    margin-top: 8rpx;
    color: $text-secondary;
    font-size: 22rpx;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8rpx;
    margin-top: 10rpx;

    text {
      padding: 4rpx 10rpx;
      background: $bg-color;
      border-radius: 10rpx;
      font-size: 20rpx;
      color: $text-placeholder;
    }
  }
}
</style>
