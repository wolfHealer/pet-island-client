import { defineStore } from 'pinia'
import { getPlatform } from '@/utils/platform'

export const useAppStore = defineStore('app', {
  state: () => ({
    platform: getPlatform(),
    systemInfo: null as UniApp.GetSystemInfoResult | null,
    statusBarHeight: 20,
    safeAreaBottom: 0,
    tabIndex: 0,
    networkType: 'unknown' as string,
    config: {
      appName: import.meta.env.VITE_APP_NAME || '稀有宠物',
      primaryColor: '#4CAF50'
    }
  }),

  actions: {
    init() {
      try {
        const info = uni.getSystemInfoSync()
        this.systemInfo = info
        this.statusBarHeight = info.statusBarHeight || 20
        this.safeAreaBottom = info.safeAreaInsets?.bottom || 0
        this.platform = getPlatform()
      } catch (e) {
        console.warn('[app] getSystemInfo failed', e)
      }

      uni.getNetworkType({
        success: (res) => {
          this.networkType = res.networkType
        }
      })

      uni.onNetworkStatusChange((res) => {
        this.networkType = res.networkType
        if (!res.isConnected) {
          uni.showToast({ title: '网络已断开', icon: 'none' })
        }
      })
    },

    setTabIndex(index: number) {
      this.tabIndex = index
    }
  }
})
