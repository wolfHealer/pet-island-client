<script setup lang="ts">
withDefaults(
  defineProps<{
    src?: string
    size?: number
    name?: string
  }>(),
  {
    src: '/static/default-avatar.png',
    size: 80,
    name: ''
  }
)
</script>

<template>
  <view class="avatar" :style="{ width: size + 'rpx', height: size + 'rpx' }">
    <image class="avatar__img" :src="src" mode="aspectFill" />
  </view>
</template>

<style lang="scss" scoped>
.avatar {
  border-radius: 50%;
  overflow: hidden;
  background: #eee;
  flex-shrink: 0;

  &__img {
    width: 100%;
    height: 100%;
  }
}
</style>
