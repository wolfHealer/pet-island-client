<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const authStore = useAuthStore()
const appStore = useAppStore()
const envName = import.meta.env.VITE_APP_ENV

function onLogout() {
  uni.showModal({
    title: '提示',
    content: '确定退出登录？',
    success: (res) => {
      if (res.confirm) authStore.logout()
    }
  })
}
</script>

<template>
  <view class="page settings">
    <view class="group">
      <view class="cell">
        <text>当前环境</text>
        <text class="cell__value">{{ appStore.platform }} / {{ envName }}</text>
      </view>
      <view class="cell">
        <text>版本</text>
        <text class="cell__value">3.0.0</text>
      </view>
    </view>

    <view v-if="authStore.isLoggedIn" class="logout" @tap="onLogout">退出登录</view>
  </view>
</template>

<style lang="scss" scoped>
.settings {
  padding: 32rpx;
}

.group {
  background: $white;
  border-radius: $card-radius;
  overflow: hidden;
}

.cell {
  display: flex;
  justify-content: space-between;
  padding: 32rpx 28rpx;
  border-bottom: 1rpx solid $border-color;
  font-size: 28rpx;

  &:last-child {
    border-bottom: none;
  }

  &__value {
    color: $text-placeholder;
  }
}

.logout {
  margin-top: 48rpx;
  height: 88rpx;
  background: $white;
  border-radius: $card-radius;
  display: flex;
  align-items: center;
  justify-content: center;
  color: $danger;
  font-size: 30rpx;
}
</style>
