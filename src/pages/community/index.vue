<script setup lang="ts">
import { ref } from 'vue'
import { onShow, onReachBottom } from '@dcloudio/uni-app'
import { getPosts } from '@/api/common'
import { requireLogin } from '@/utils/permission'
import Empty from '@/components/Empty.vue'
import type { Post } from '@/types'

const list = ref<Post[]>([])
const page = ref(1)
const finished = ref(false)
const loading = ref(false)

onShow(() => {
  load(true)
})

onReachBottom(() => {
  if (!finished.value) load()
})

async function load(reset = false) {
  if (loading.value) return
  if (reset) {
    page.value = 1
    finished.value = false
  }
  loading.value = true
  try {
    // 公开列表仅返回已审核通过帖子
    const res = await getPosts({
      page: page.value,
      size: 10
    })
    const items = res?.items || []
    list.value = reset ? items : [...list.value, ...items]
    if (items.length < 10) finished.value = true
    else page.value += 1
  } catch {
    if (reset) list.value = []
  } finally {
    loading.value = false
  }
}

function goDetail(id: number) {
  uni.navigateTo({ url: `/pages/community/detail?id=${id}` })
}

function goPublish() {
  if (!requireLogin('/pages/community/publish')) return
  uni.navigateTo({ url: '/pages/community/publish' })
}

function goParties() {
  if (!requireLogin('/pages/party/index')) return
  uni.navigateTo({ url: '/pages/party/index' })
}
</script>

<template>
  <view class="community page">
    <view class="party-entry" @tap="goParties">
      <view>
        <text class="party-entry__title">🐕 附近宠友聚会</text>
        <text class="party-entry__desc">找场地 · 约宠友 · 相册语音回顾</text>
      </view>
      <text class="party-entry__arrow">进入 ›</text>
    </view>
    <view class="feed">
      <view v-for="post in list" :key="post.id" class="post" @tap="goDetail(post.id)">
        <text class="post__title">{{ post.title }}</text>
        <text class="post__content">{{ post.content }}</text>
        <view class="post__meta">
          <text>赞 {{ post.like_count }}</text>
          <text>评论 {{ post.comment_count }}</text>
        </view>
      </view>
      <Empty v-if="!list.length && !loading" text="暂无动态（仅展示已审核通过）" />
    </view>

    <view class="fab" @tap="goPublish">
      <u-icon name="edit-pen" color="#fff" size="22" />
      <text>发帖</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.community {
  min-height: 100vh;
  padding-bottom: calc(140rpx + #{$safe-bottom});
}

.party-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 22rpx 32rpx 0;
  padding: 27rpx;
  color: #fff;
  background: linear-gradient(135deg, #43a047, #7cb342);
  border-radius: 20rpx;

  &__title,
  &__desc {
    display: block;
  }

  &__title {
    font-size: 30rpx;
    font-weight: 600;
  }

  &__desc {
    margin-top: 8rpx;
    font-size: 22rpx;
    opacity: 0.9;
  }

  &__arrow {
    font-size: 24rpx;
  }
}

.feed {
  padding: 24rpx 32rpx;
}

.post {
  background: $white;
  border-radius: $card-radius;
  padding: 24rpx;
  margin-bottom: 20rpx;

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    margin-bottom: 12rpx;
  }

  &__content {
    font-size: 28rpx;
    line-height: 1.6;
    color: $text-secondary;
    white-space: pre-wrap;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    overflow: hidden;
  }

  &__meta {
    display: flex;
    gap: 24rpx;
    margin-top: 16rpx;
    font-size: 22rpx;
    color: $text-placeholder;
  }
}

.fab {
  position: fixed;
  right: 32rpx;
  bottom: calc(140rpx + #{$safe-bottom});
  height: 88rpx;
  padding: 0 28rpx;
  border-radius: 44rpx;
  background: $primary;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 28rpx;
  font-weight: 600;
  box-shadow: 0 10rpx 28rpx rgba(76, 175, 80, 0.35);
  z-index: 20;
}
</style>
