<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app'
import { requireLogin } from '@/utils/permission'

onLoad(() => {
  if (!requireLogin('/pages/user/account')) return
  uni.redirectTo({ url: '/pages/user/account' })
})
</script>

<template>
  <view class="page">
    <text>跳转账号绑定...</text>
  </view>
</template>
