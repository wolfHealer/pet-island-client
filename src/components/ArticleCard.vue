<script setup lang="ts">
import type { Article } from '@/types'

defineProps<{
  article: Article
}>()

const emit = defineEmits<{
  click: [article: Article]
}>()
</script>

<template>
  <view class="article-card" @tap="emit('click', article)">
    <image
      class="article-card__cover"
      :src="article.cover || '/static/default-pet.png'"
      mode="aspectFill"
    />
    <view class="article-card__body">
      <text class="article-card__title">{{ article.title }}</text>
      <text class="article-card__summary">{{ article.category || '资讯' }}</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.article-card {
  display: flex;
  padding: 20rpx;
  background: $white;
  border-radius: $card-radius;
  margin-bottom: 16rpx;

  &__cover {
    width: 180rpx;
    height: 120rpx;
    border-radius: 12rpx;
    background: #eee;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    margin-left: 20rpx;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }

  &__title {
    font-size: 28rpx;
    font-weight: 500;
    color: $text-primary;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  &__summary {
    font-size: 22rpx;
    color: $text-placeholder;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
