<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getDoctors } from '@/api/common'
import DoctorCard from '@/components/DoctorCard.vue'
import Empty from '@/components/Empty.vue'
import type { Doctor } from '@/types'

const list = ref<Doctor[]>([])
const loading = ref(false)

onLoad(() => {
  load()
})

async function load() {
  loading.value = true
  try {
    const res = await getDoctors({ page: 1, size: 20 })
    list.value = res?.items || []
  } catch {
    list.value = []
  } finally {
    loading.value = false
  }
}

function onConsult(doctor: Doctor) {
  uni.navigateTo({ url: `/pages/medical/consult?doctorId=${doctor.id}` })
}
</script>

<template>
  <view class="page list">
    <DoctorCard v-for="d in list" :key="d.id" :doctor="d" @click="onConsult" />
    <Empty v-if="!list.length && !loading" text="暂无医生" />
  </view>
</template>

<style lang="scss" scoped>
.list {
  padding: 24rpx 32rpx;
}
</style>
