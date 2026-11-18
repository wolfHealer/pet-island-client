<script setup lang="ts">
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import { usePetStore } from '@/stores/pet'
import { requireLogin } from '@/utils/permission'
import PetCard from '@/components/PetCard.vue'
import Empty from '@/components/Empty.vue'
import type { PetListItem } from '@/types'

const petStore = usePetStore()

onLoad(async () => {
  if (!requireLogin('/pages/pet/list')) return
  await petStore.fetchList(true)
})

onPullDownRefresh(async () => {
  await petStore.fetchList(true)
  uni.stopPullDownRefresh()
})

function goDetail(pet: PetListItem) {
  uni.navigateTo({ url: `/pages/pet/detail?id=${pet.id}` })
}

function goAdd() {
  uni.navigateTo({ url: '/pages/pet/edit' })
}
</script>

<template>
  <view class="page list">
    <PetCard v-for="pet in petStore.list" :key="pet.id" :pet="pet" @click="goDetail" />
    <Empty v-if="!petStore.list.length && !petStore.loading" text="还没有宠物档案">
      <view class="add-btn" @tap="goAdd">添加宠物</view>
    </Empty>

    <view class="fab" @tap="goAdd">
      <u-icon name="plus" color="#fff" size="22" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.list {
  padding: 24rpx 32rpx 120rpx;
  min-height: 100vh;
}

.add-btn {
  margin-top: 24rpx;
  padding: 16rpx 40rpx;
  background: $primary;
  color: #fff;
  border-radius: 32rpx;
  font-size: 26rpx;
}

.fab {
  position: fixed;
  right: 40rpx;
  bottom: calc(40rpx + #{$safe-bottom});
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: $primary;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(76, 175, 80, 0.35);
}
</style>
