<script setup lang="ts">
import { requireLogin } from '@/utils/permission'

const menus = [
  { title: '医院查询', desc: '查找附近宠物医院', icon: 'map', url: '/pages/medical/hospital', auth: false },
  { title: '医生列表', desc: '专科兽医在线', icon: 'account', url: '/pages/medical/doctor', auth: false },
  { title: '在线咨询', desc: '一对一专业问诊', icon: 'chat', url: '/pages/medical/consult', auth: true },
  { title: '健康档案', desc: '疫苗·体重·用药·提醒', icon: 'file-text', url: '/pages/medical/health-record', auth: true }
]

function go(item: (typeof menus)[0]) {
  if (item.auth && !requireLogin(item.url)) return
  uni.navigateTo({ url: item.url })
}
</script>

<template>
  <view class="medical page">
    <view class="medical__banner">
      <text class="medical__title">宠物医疗</text>
      <text class="medical__desc">专业诊疗 · 健康守护</text>
    </view>

    <view class="menu-grid">
      <view v-for="item in menus" :key="item.title" class="menu-item" @tap="go(item)">
        <view class="menu-item__icon">
          <u-icon :name="item.icon" color="#4CAF50" size="28" />
        </view>
        <text class="menu-item__title">{{ item.title }}</text>
        <text class="menu-item__desc">{{ item.desc }}</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.medical {
  &__banner {
    margin: 24rpx 32rpx;
    padding: 40rpx 32rpx;
    border-radius: 24rpx;
    background: linear-gradient(135deg, #43a047, #66bb6a);
    color: #fff;
  }

  &__title {
    display: block;
    font-size: 40rpx;
    font-weight: 700;
  }

  &__desc {
    display: block;
    margin-top: 8rpx;
    font-size: 26rpx;
    opacity: 0.9;
  }
}

.menu-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
  padding: 0 32rpx 40rpx;
}

.menu-item {
  background: $white;
  border-radius: $card-radius;
  padding: 32rpx 24rpx;

  &__icon {
    width: 72rpx;
    height: 72rpx;
    border-radius: 20rpx;
    background: rgba(76, 175, 80, 0.12);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16rpx;
  }

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
  }

  &__desc {
    display: block;
    margin-top: 8rpx;
    font-size: 22rpx;
    color: $text-placeholder;
  }
}
</style>
