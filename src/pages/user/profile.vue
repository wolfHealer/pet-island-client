<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { uploadAvatar } from '@/api/user'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { usePetStore } from '@/stores/pet'
import { useMessageStore } from '@/stores/message'
import { chooseAndCompressImage } from '@/utils/platform'
import Avatar from '@/components/Avatar.vue'

const authStore = useAuthStore()
const appStore = useAppStore()
const petStore = usePetStore()
const messageStore = useMessageStore()

/** 后端 /users/me 的 phone 已脱敏，直接展示 */
const phoneDisplay = computed(() => authStore.user?.phone || '未绑定手机号')

const menus = [
  { title: '我的宠物', icon: 'heart', url: '/pages/pet/list', auth: true },
  { title: '我的聚会', icon: 'account-fill', url: '/pages/party/index', auth: true },
  { title: '智能场地', icon: 'map', url: '/pages/venue/index', auth: true },
  { title: '健康档案', icon: 'file-text', url: '/pages/medical/health-record', auth: true },
  { title: '收藏', icon: 'star', url: '/pages/user/favorites', auth: true },
  { title: '消息', icon: 'bell', url: '', auth: true, badge: true },
  { title: '账号绑定', icon: 'lock', url: '/pages/user/account', auth: true },
  { title: '设置', icon: 'setting', url: '/pages/user/settings', auth: false }
]

onShow(() => {
  if (authStore.isLoggedIn) {
    petStore.fetchList().catch(() => {})
    authStore.fetchProfile().catch(() => {})
  }
})

function goLogin() {
  uni.navigateTo({ url: '/pages/auth/login' })
}

function goSettings() {
  uni.navigateTo({ url: '/pages/user/settings' })
}

async function onChangeAvatar() {
  if (!authStore.isLoggedIn) {
    goLogin()
    return
  }
  try {
    const paths = await chooseAndCompressImage(1)
    uni.showLoading({ title: '上传中...', mask: true })
    await uploadAvatar(paths[0])
    await authStore.fetchProfile()
    uni.hideLoading()
    uni.showToast({ title: '头像已更新', icon: 'success' })
  } catch {
    uni.hideLoading()
  }
}

function goPets() {
  uni.navigateTo({ url: '/pages/pet/list' })
}

function goAI() {
  uni.navigateTo({ url: '/pages/ai/chat' })
}

function goMenu(item: (typeof menus)[0]) {
  if (item.auth && !authStore.isLoggedIn) {
    goLogin()
    return
  }
  if (!item.url) {
    uni.showToast({ title: '敬请期待', icon: 'none' })
    return
  }
  uni.navigateTo({ url: item.url })
}
</script>

<template>
  <view class="profile page">
    <view class="profile__header" :style="{ paddingTop: appStore.statusBarHeight + 24 + 'px' }">
      <view v-if="authStore.isLoggedIn" class="user">
        <view class="user__avatar" @tap="onChangeAvatar">
          <Avatar :src="authStore.avatar" :size="120" />
          <text class="user__avatar-tip">更换头像</text>
        </view>
        <view class="user__info" @tap="goSettings">
          <text class="user__name">{{ authStore.nickname }}</text>
          <text class="user__phone">{{ phoneDisplay }}</text>
        </view>
      </view>
      <view v-else class="user" @tap="goLogin">
        <Avatar src="/static/default-avatar.png" :size="120" />
        <view class="user__info">
          <text class="user__name">点击登录</text>
          <text class="user__phone">登录后享受完整服务</text>
        </view>
      </view>
    </view>

    <view class="stat" v-if="authStore.isLoggedIn">
      <view class="stat__item" @tap="goPets">
        <text class="stat__num">{{ petStore.list.length }}</text>
        <text class="stat__label">宠物</text>
      </view>
      <view class="stat__item">
        <text class="stat__num">{{ messageStore.unreadCount }}</text>
        <text class="stat__label">未读</text>
      </view>
      <view class="stat__item" @tap="goAI">
        <text class="stat__num">AI</text>
        <text class="stat__label">助手</text>
      </view>
    </view>

    <view class="menu">
      <view v-for="item in menus" :key="item.title" class="menu__item" @tap="goMenu(item)">
        <view class="menu__left">
          <u-icon :name="item.icon" color="#4CAF50" size="20" />
          <text class="menu__title">{{ item.title }}</text>
          <view v-if="item.badge && messageStore.hasUnread" class="menu__badge">
            {{ messageStore.badgeText }}
          </view>
        </view>
        <u-icon name="arrow-right" color="#CCC" size="14" />
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.profile {
  &__header {
    background: linear-gradient(135deg, #4caf50, #66bb6a);
    padding: 24rpx 32rpx 48rpx;
    border-radius: 0 0 32rpx 32rpx;
  }
}

.user {
  display: flex;
  align-items: center;

  &__avatar {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  &__avatar-tip {
    margin-top: 8rpx;
    font-size: 20rpx;
    color: rgba(255, 255, 255, 0.9);
  }

  &__info {
    margin-left: 24rpx;
    color: #fff;
  }

  &__name {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
  }

  &__phone {
    display: block;
    margin-top: 8rpx;
    font-size: 24rpx;
    opacity: 0.9;
  }
}

.stat {
  display: flex;
  margin: -24rpx 32rpx 24rpx;
  background: $white;
  border-radius: $card-radius;
  padding: 28rpx 0;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);

  &__item {
    flex: 1;
    text-align: center;
  }

  &__num {
    display: block;
    font-size: 34rpx;
    font-weight: 700;
    color: $primary;
  }

  &__label {
    display: block;
    margin-top: 6rpx;
    font-size: 22rpx;
    color: $text-secondary;
  }
}

.menu {
  margin: 0 32rpx;
  background: $white;
  border-radius: $card-radius;
  overflow: hidden;

  &__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32rpx 28rpx;
    border-bottom: 1rpx solid $border-color;

    &:last-child {
      border-bottom: none;
    }
  }

  &__left {
    display: flex;
    align-items: center;
    gap: 16rpx;
  }

  &__title {
    font-size: 28rpx;
  }

  &__badge {
    background: $danger;
    color: #fff;
    font-size: 20rpx;
    padding: 2rpx 10rpx;
    border-radius: 16rpx;
    min-width: 28rpx;
    text-align: center;
  }
}
</style>
