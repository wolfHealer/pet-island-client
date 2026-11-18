<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { usePetStore } from '@/stores/pet'
import { requireLogin } from '@/utils/permission'
import HealthCard from '@/components/HealthCard.vue'
import Empty from '@/components/Empty.vue'

const petStore = usePetStore()

onLoad(async () => {
  if (!requireLogin('/pages/medical/health-record')) return
  if (!petStore.list.length) {
    await petStore.fetchList()
  }
})

function goDetail(id: number) {
  uni.navigateTo({ url: `/pages/pet/detail?id=${id}` })
}
</script>

<template>
  <view class="page record">
    <view class="section-title">宠物健康档案</view>
    <template v-if="petStore.list.length">
      <view v-for="pet in petStore.list" :key="pet.id" @tap="goDetail(pet.id)">
        <HealthCard :title="pet.name" :desc="pet.breed || '点击查看健康记录'" />
      </view>
    </template>
    <Empty v-else text="暂无健康档案，请先添加宠物" />
  </view>
</template>

<style lang="scss" scoped>
.record {
  padding: 32rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: 600;
  margin-bottom: 20rpx;
}
</style>
