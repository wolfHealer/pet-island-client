<script setup lang="ts">
withDefaults(
  defineProps<{
    text?: string
    icon?: string
  }>(),
  {
    text: '暂无数据',
    icon: 'empty-data'
  }
)
</script>

<template>
  <view class="empty">
    <u-empty :text="text" :icon="icon" mode="data" />
    <slot />
  </view>
</template>

<style lang="scss" scoped>
.empty {
  padding: 80rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}
</style>
