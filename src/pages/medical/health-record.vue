<script setup lang="ts">
import { onLoad, onShow } from '@dcloudio/uni-app'
import { usePetStore } from '@/stores/pet'
import { requireLogin } from '@/utils/permission'
import { ACTIVITY_LABEL, LIFE_STATUS_LABEL } from '@/utils/pet-health'
import HealthCard from '@/components/HealthCard.vue'
import Empty from '@/components/Empty.vue'
import type { PetListItem } from '@/types'

const petStore = usePetStore()

async function loadPets() {
  if (!requireLogin('/pages/medical/health-record')) return
  await petStore.fetchList()
}

onLoad(loadPets)
onShow(loadPets)

function goHealth(pet: PetListItem) {
  uni.navigateTo({ url: `/pages/pet/health?id=${pet.id}` })
}

function desc(pet: PetListItem) {
  const parts = [
    pet.breed || '品种未填',
    LIFE_STATUS_LABEL[pet.status ?? 1],
    `活跃度${ACTIVITY_LABEL[pet.activity_level ?? 2] || '中'}`
  ]
  if (pet.allergies?.length) parts.push(`过敏 ${pet.allergies.join('、')}`)
  return parts.join(' · ')
}
</script>

<template>
  <view class="page record">
    <view class="section-title">选择宠物查看健康档案</view>
    <template v-if="petStore.list.length">
      <view v-for="pet in petStore.list" :key="pet.id" @tap="goHealth(pet)">
        <HealthCard :title="pet.name" :desc="desc(pet)" />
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
