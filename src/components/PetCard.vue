<script setup lang="ts">
import type { PetListItem } from '@/types'

defineProps<{
  pet: PetListItem
}>()

const emit = defineEmits<{
  click: [pet: PetListItem]
}>()
</script>

<template>
  <view class="pet-card" @tap="emit('click', pet)">
    <image
      class="pet-card__avatar"
      :src="pet.avatar || '/static/default-pet.png'"
      mode="aspectFill"
    />
    <view class="pet-card__body">
      <text class="pet-card__name">{{ pet.name }}</text>
      <text class="pet-card__meta">{{ pet.breed || '品种未填' }}</text>
    </view>
    <u-icon name="arrow-right" color="#CCCCCC" size="14" />
  </view>
</template>

<style lang="scss" scoped>
.pet-card {
  display: flex;
  align-items: center;
  padding: 24rpx;
  background: $white;
  border-radius: $card-radius;
  margin-bottom: 20rpx;

  &__avatar {
    width: 96rpx;
    height: 96rpx;
    border-radius: 50%;
    background: #eee;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    margin: 0 20rpx;
    overflow: hidden;
  }

  &__name {
    display: block;
    font-size: 32rpx;
    font-weight: 600;
    color: $text-primary;
    margin-bottom: 8rpx;
  }

  &__meta {
    font-size: 24rpx;
    color: $text-secondary;
  }
}
</style>
