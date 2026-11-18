<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getArticleDetail, favoriteArticle } from '@/api/common'
import { requireLogin } from '@/utils/permission'
import { addFavorite, isFavorited } from '@/utils/favorites'
import type { Article } from '@/types'

const article = ref<Article | null>(null)
const favorited = ref(false)
const loading = ref(false)

onLoad(async (query) => {
  const id = Number(query?.id)
  if (!id) return
  try {
    article.value = await getArticleDetail(id)
    favorited.value = isFavorited(id)
  } catch {
    uni.showToast({ title: '加载失败', icon: 'none' })
  }
})

async function onFavorite() {
  if (!article.value) return
  if (!requireLogin(`/pages/article/detail?id=${article.value.id}`)) return
  if (loading.value) return
  loading.value = true
  try {
    await favoriteArticle(article.value.id)
    addFavorite(article.value)
    favorited.value = true
    uni.showToast({ title: '已收藏', icon: 'success' })
  } catch {
    // handled
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <view class="page article" v-if="article">
    <image
      v-if="article.cover"
      class="cover"
      :src="article.cover"
      mode="aspectFill"
    />
    <view class="header">
      <text class="title">{{ article.title }}</text>
      <view class="meta">
        <text v-if="article.category">{{ article.category }}</text>
        <text v-if="article.view_count != null">阅读 {{ article.view_count }}</text>
      </view>
    </view>
    <text class="content">{{ article.content || '暂无正文' }}</text>

    <view class="actions safe-bottom">
      <view
        class="fav-btn"
        :class="{ active: favorited, disabled: loading }"
        @tap="onFavorite"
      >
        <u-icon :name="favorited ? 'star-fill' : 'star'" :color="favorited ? '#FFA726' : '#666'" size="18" />
        <text>{{ favorited ? '已收藏' : '收藏文章' }}</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.article {
  min-height: 100vh;
  background: $white;
  padding-bottom: calc(140rpx + #{$safe-bottom});
}

.cover {
  width: 100%;
  height: 360rpx;
  background: #eee;
}

.header {
  padding: 32rpx 32rpx 16rpx;
}

.title {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  line-height: 1.4;
}

.meta {
  display: flex;
  gap: 24rpx;
  margin-top: 16rpx;
  font-size: 24rpx;
  color: $text-placeholder;
}

.content {
  display: block;
  padding: 16rpx 32rpx 32rpx;
  font-size: 30rpx;
  line-height: 1.8;
  color: $text-primary;
  white-space: pre-wrap;
}

.actions {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx 32rpx;
  background: $white;
  border-top: 1rpx solid $border-color;
  box-sizing: border-box;
}

.fav-btn {
  height: 80rpx;
  border-radius: 40rpx;
  border: 2rpx solid $border-color;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  font-size: 28rpx;
  color: $text-secondary;

  &.active {
    border-color: rgba(255, 167, 38, 0.45);
    background: rgba(255, 167, 38, 0.08);
    color: #f57c00;
  }

  &.disabled {
    opacity: 0.6;
  }
}
</style>
