<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { oauthLogin, getPlatform } from '@/utils/platform'
import type { OAuthPlatform } from '@/utils/platform'

const authStore = useAuthStore()
const appStore = useAppStore()

const phone = ref('')
const code = ref('')
const countdown = ref(0)
const loading = ref(false)
const redirect = ref('')
let timer: ReturnType<typeof setInterval> | null = null

const phoneValid = computed(() => /^1\d{10}$/.test(phone.value))
const canLogin = computed(() => phoneValid.value && code.value.length >= 4 && !loading.value)

const platform = getPlatform()
const showWechat = computed(() => platform === 'mp-weixin' || platform === 'app' || platform === 'h5')
const showAlipay = computed(() => platform === 'mp-alipay' || platform === 'app')
const showApple = computed(() => platform === 'app')

onLoad((query) => {
  if (query?.redirect) {
    redirect.value = decodeURIComponent(query.redirect as string)
  }
  if (authStore.isLoggedIn) {
    goHome()
  }
})

function goHome() {
  if (redirect.value) {
    uni.reLaunch({ url: redirect.value })
  } else {
    uni.switchTab({ url: '/pages/index/index' })
  }
}

async function onSendSms() {
  if (!phoneValid.value) {
    uni.showToast({ title: '请输入正确手机号', icon: 'none' })
    return
  }
  if (countdown.value > 0) return

  try {
    await authStore.sendSmsCode(phone.value)
    uni.showToast({ title: '验证码已发送', icon: 'success' })
    countdown.value = 60
    timer = setInterval(() => {
      countdown.value -= 1
      if (countdown.value <= 0 && timer) {
        clearInterval(timer)
        timer = null
      }
    }, 1000)
  } catch {
    // toast handled by request
  }
}

async function onSmsLogin() {
  if (!canLogin.value) return
  loading.value = true
  try {
    await authStore.smsLogin(phone.value, code.value)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(goHome, 400)
  } catch {
    // handled
  } finally {
    loading.value = false
  }
}

async function onOAuth(provider: OAuthPlatform) {
  loading.value = true
  try {
    const result = await oauthLogin(provider)
    await authStore.oauthLogin(result.provider, result.code)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(goHome, 400)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '登录失败'
    uni.showToast({ title: msg, icon: 'none' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <view class="login-page" :style="{ paddingTop: appStore.statusBarHeight + 40 + 'px' }">
    <view class="login-page__brand">
      <image class="login-page__logo" src="/static/logo.png" mode="aspectFit" />
      <text class="login-page__title">稀有宠物</text>
      <text class="login-page__subtitle">欢迎回来</text>
    </view>

    <view class="login-page__form">
      <view class="field">
        <u-icon name="phone" color="#4CAF50" size="20" />
        <input
          v-model="phone"
          class="field__input"
          type="number"
          maxlength="11"
          placeholder="请输入手机号"
          placeholder-class="placeholder"
        />
      </view>

      <view class="field">
        <u-icon name="email" color="#4CAF50" size="20" />
        <input
          v-model="code"
          class="field__input"
          type="number"
          maxlength="6"
          placeholder="请输入验证码"
          placeholder-class="placeholder"
        />
        <view
          class="sms-btn"
          :class="{ disabled: countdown > 0 || !phoneValid }"
          @tap="onSendSms"
        >
          {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
        </view>
      </view>

      <view class="login-btn" :class="{ disabled: !canLogin }" @tap="onSmsLogin">
        <text>{{ loading ? '登录中...' : '登录' }}</text>
      </view>
    </view>

    <view class="login-page__others">
      <view class="divider">
        <view class="divider__line" />
        <text class="divider__text">其他方式</text>
        <view class="divider__line" />
      </view>

      <view class="oauth-list">
        <view v-if="showWechat" class="oauth-item" @tap="onOAuth('wechat')">
          <view class="oauth-item__icon wechat">微</view>
          <text>微信登录</text>
        </view>
        <view v-if="showAlipay" class="oauth-item" @tap="onOAuth('alipay')">
          <view class="oauth-item__icon alipay">支</view>
          <text>支付宝登录</text>
        </view>
        <view v-if="showApple" class="oauth-item" @tap="onOAuth('apple')">
          <view class="oauth-item__icon apple"></view>
          <text>Apple登录</text>
        </view>
      </view>
    </view>

    <view class="login-page__agree">
      <text class="text-muted">登录即表示同意</text>
      <text class="text-primary">《用户协议》</text>
      <text class="text-muted">与</text>
      <text class="text-primary">《隐私政策》</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  padding: 0 48rpx 60rpx;
  background: linear-gradient(180deg, #e8f5e9 0%, $bg-color 40%, $bg-color 100%);
  box-sizing: border-box;

  &__brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 64rpx;
  }

  &__logo {
    width: 140rpx;
    height: 140rpx;
    border-radius: 32rpx;
    background: $white;
    margin-bottom: 24rpx;
  }

  &__title {
    font-size: 48rpx;
    font-weight: 700;
    color: $primary-dark;
    letter-spacing: 4rpx;
  }

  &__subtitle {
    margin-top: 12rpx;
    font-size: 28rpx;
    color: $text-secondary;
  }

  &__form {
    background: $white;
    border-radius: 24rpx;
    padding: 40rpx 32rpx;
    box-shadow: 0 8rpx 32rpx rgba(76, 175, 80, 0.08);
  }

  &__others {
    margin-top: 64rpx;
  }

  &__agree {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(40rpx + #{$safe-bottom});
    text-align: center;
    font-size: 22rpx;
  }
}

.field {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid $border-color;
  margin-bottom: 16rpx;

  &__input {
    flex: 1;
    margin-left: 16rpx;
    font-size: 30rpx;
    height: 48rpx;
  }
}

.placeholder {
  color: $text-placeholder;
}

.sms-btn {
  font-size: 26rpx;
  color: $primary;
  padding: 8rpx 16rpx;
  white-space: nowrap;

  &.disabled {
    color: $text-placeholder;
  }
}

.login-btn {
  margin-top: 40rpx;
  height: 88rpx;
  border-radius: 44rpx;
  background: linear-gradient(135deg, $primary 0%, $primary-light 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: $white;
  font-size: 32rpx;
  font-weight: 600;

  &.disabled {
    opacity: 0.5;
  }
}

.divider {
  display: flex;
  align-items: center;
  margin-bottom: 40rpx;

  &__line {
    flex: 1;
    height: 1rpx;
    background: $border-color;
  }

  &__text {
    margin: 0 24rpx;
    font-size: 24rpx;
    color: $text-placeholder;
  }
}

.oauth-list {
  display: flex;
  justify-content: center;
  gap: 48rpx;
}

.oauth-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 22rpx;
  color: $text-secondary;
  gap: 12rpx;

  &__icon {
    width: 80rpx;
    height: 80rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: $white;
    font-size: 28rpx;
    font-weight: 600;

    &.wechat {
      background: #07c160;
    }
    &.alipay {
      background: #1677ff;
    }
    &.apple {
      background: #111;
    }
  }
}
</style>
