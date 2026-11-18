<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getBoundAccounts, getProfile, bindAccount } from '@/api/user'
import { useAuthStore } from '@/stores/auth'
import { requireLogin } from '@/utils/permission'
import { oauthLogin } from '@/utils/platform'
import type { BoundAccount } from '@/types'
import type { OAuthPlatform } from '@/utils/platform'

const PROVIDERS: OAuthPlatform[] = ['wechat', 'alipay', 'apple']

const authStore = useAuthStore()
const boundList = ref<BoundAccount[]>([])
const phone = ref('')
const loading = ref(false)

const labels: Record<string, string> = {
  wechat: '微信',
  alipay: '支付宝',
  apple: 'Apple',
  google: 'Google'
}

const displayAccounts = computed(() => {
  const map = new Map(boundList.value.map((b) => [b.provider, b]))
  return PROVIDERS.map((provider) => ({
    provider,
    bound: map.has(provider),
    bind_time: map.get(provider)?.bind_time
  }))
})

onLoad(async () => {
  if (!requireLogin('/pages/user/account')) return
  await load()
})

async function load() {
  try {
    const [profile, bound] = await Promise.all([getProfile(), getBoundAccounts()])
    phone.value = profile.phone || ''
    authStore.user = { ...profile, roles: authStore.user?.roles || ['user'] }
    boundList.value = bound || []
  } catch {
    phone.value = authStore.user?.phone || ''
  }
}

async function onBind(item: { provider: OAuthPlatform; bound: boolean }) {
  if (loading.value) return
  if (item.bound) {
    uni.showToast({ title: '暂不支持解绑，请联系客服', icon: 'none' })
    return
  }

  loading.value = true
  try {
    const result = await oauthLogin(item.provider)
    await bindAccount({ provider: result.provider, code: result.code })
    uni.showToast({ title: '绑定成功', icon: 'success' })
    await load()
  } catch (e) {
    const msg = e instanceof Error ? e.message : '绑定失败'
    uni.showToast({ title: msg, icon: 'none' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <view class="page account">
    <view class="card">
      <text class="card__title">账号安全</text>

      <view class="row">
        <text class="row__label">手机号</text>
        <text class="row__value">{{ phone || '未绑定' }}</text>
      </view>

      <view
        v-for="item in displayAccounts"
        :key="item.provider"
        class="row"
        @tap="onBind(item)"
      >
        <text class="row__label">{{ labels[item.provider] }}</text>
        <view class="row__right">
          <text :class="item.bound ? 'bound' : 'unbound'">
            {{ item.bound ? `已绑定 ${item.bind_time || ''}` : '未绑定' }}
          </text>
          <u-icon name="arrow-right" color="#CCC" size="14" />
        </view>
      </view>
    </view>

    <view class="hint">绑定第三方账号后，可使用对应方式快捷登录</view>
  </view>
</template>

<style lang="scss" scoped>
.account {
  padding: 32rpx;
}

.card {
  background: $white;
  border-radius: $card-radius;
  padding: 8rpx 28rpx 8rpx;

  &__title {
    display: block;
    padding: 24rpx 0 8rpx;
    font-size: 30rpx;
    font-weight: 600;
  }
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 0;
  border-bottom: 1rpx solid $border-color;

  &:last-child {
    border-bottom: none;
  }

  &__label {
    font-size: 28rpx;
  }

  &__value {
    font-size: 28rpx;
    color: $text-secondary;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 8rpx;
    font-size: 26rpx;
  }
}

.bound {
  color: $primary;
}

.unbound {
  color: $text-placeholder;
}

.hint {
  margin-top: 24rpx;
  font-size: 22rpx;
  color: $text-placeholder;
  padding: 0 8rpx;
}
</style>
