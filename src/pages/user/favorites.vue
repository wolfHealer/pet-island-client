<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { requireLogin } from '@/utils/permission'
import { getFavoriteList, removeFavorite, type FavoriteItem } from '@/utils/favorites'
import Empty from '@/components/Empty.vue'

const list = ref<FavoriteItem[]>([])

onShow(() => {
  if (!requireLogin('/pages/user/favorites')) return
  list.value = getFavoriteList()
})

function goDetail(id: number) {
  uni.navigateTo({ url: `/pages/article/detail?id=${id}` })
}

function onRemove(item: FavoriteItem) {
  uni.showModal({
    title: '取消本地收藏？',
    content: '后端暂无取消收藏接口，仅从本机列表移除',
    success: (res) => {
      if (!res.confirm) return
      removeFavorite(item.id)
      list.value = getFavoriteList()
    }
  })
}
</script>

<template>
  <view class="page favorites">
    <view class="hint">收藏列表暂存本机（后端仅提供收藏接口，无列表接口）</view>
    <view
      v-for="item in list"
      :key="item.id"
      class="item"
      @tap="goDetail(item.id)"
    >
      <image
        class="item__cover"
        :src="item.cover || '/static/default-pet.png'"
        mode="aspectFill"
      />
      <view class="item__body">
        <text class="item__title">{{ item.title }}</text>
        <text class="item__meta">{{ item.category || '资讯' }}</text>
      </view>
      <text class="item__remove" @tap.stop="onRemove(item)">移除</text>
    </view>
    <Empty v-if="!list.length" text="还没有收藏文章" />
  </view>
</template>

<style lang="scss" scoped>
.favorites {
  padding: 24rpx 32rpx 48rpx;
}

.hint {
  font-size: 22rpx;
  color: $text-placeholder;
  margin-bottom: 20rpx;
  line-height: 1.4;
}

.item {
  display: flex;
  align-items: center;
  padding: 20rpx;
  background: $white;
  border-radius: $card-radius;
  margin-bottom: 16rpx;

  &__cover {
    width: 140rpx;
    height: 100rpx;
    border-radius: 12rpx;
    background: #eee;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    margin: 0 20rpx;
    overflow: hidden;
  }

  &__title {
    display: block;
    font-size: 28rpx;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: block;
    margin-top: 10rpx;
    font-size: 22rpx;
    color: $text-placeholder;
  }

  &__remove {
    font-size: 24rpx;
    color: $danger;
    flex-shrink: 0;
  }
}
</style>
