<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'

onLoad(() => {
  // 短信登录已合并到 login.vue，此处保留兼容跳转
  uni.redirectTo({ url: '/pages/auth/login' })
})

const tip = ref('正在跳转登录页...')
</script>

<template>
  <view class="page">
    <text>{{ tip }}</text>
  </view>
</template>
