<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { registerDevice } from '@/api/user'
import { setupRouteInterceptor } from '@/utils/interceptor'
import { mapDevicePlatform } from '@/utils/platform'

onLaunch(async () => {
  const appStore = useAppStore()
  const authStore = useAuthStore()

  appStore.init()
  setupRouteInterceptor()
  const valid = await authStore.bootstrap()

  // #ifdef APP-PLUS
  try {
    const deviceId =
      appStore.systemInfo?.deviceId ||
      appStore.systemInfo?.system ||
      `app-${Date.now()}`
    const platform = mapDevicePlatform()

    if (typeof uni.getPushClientId === 'function') {
      uni.getPushClientId({
        success: (res) => {
          if (valid) {
            registerDevice({
              device_id: String(deviceId),
              platform,
              push_token: res.cid
            })
          }
        },
        fail: () => {
          if (valid) {
            registerDevice({
              device_id: String(deviceId),
              platform
            })
          }
        }
      })
    } else if (valid) {
      registerDevice({
        device_id: String(deviceId),
        platform
      })
    }
  } catch (e) {
    console.warn('[push] register failed', e)
  }
  // #endif

  console.log('[App] launched, auth valid:', valid)
})

onShow(() => {
  console.log('[App] show')
})

onHide(() => {
  console.log('[App] hide')
})
</script>

<style lang="scss">
@import 'uview-plus/index.scss';

page {
  background-color: $bg-color;
  color: $text-primary;
  font-size: 28rpx;
  box-sizing: border-box;
}

.page {
  min-height: 100vh;
  background: $bg-color;
}

.safe-bottom {
  padding-bottom: calc(24rpx + #{$safe-bottom});
}

.flex-row {
  display: flex;
  flex-direction: row;
  align-items: center;
}

.flex-between {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.text-primary {
  color: $primary;
}

.text-secondary {
  color: $text-secondary;
}

.text-muted {
  color: $text-placeholder;
}
</style>
