import { defineStore } from 'pinia'
import type { NotificationItem } from '@/types'

export const useMessageStore = defineStore('message', {
  state: () => ({
    unreadCount: 0,
    notifications: [] as NotificationItem[]
  }),

  getters: {
    hasUnread: (state) => state.unreadCount > 0,
    badgeText: (state) => {
      if (state.unreadCount <= 0) return ''
      return state.unreadCount > 99 ? '99+' : String(state.unreadCount)
    }
  },

  actions: {
    setNotifications(list: NotificationItem[]) {
      this.notifications = list
      this.unreadCount = list.filter((n) => !n.is_read).length
      this.syncTabBadge()
    },

    setUnread(count: number) {
      this.unreadCount = Math.max(0, count)
      this.syncTabBadge()
    },

    clearUnread() {
      this.unreadCount = 0
      this.syncTabBadge()
    },

    syncTabBadge() {
      if (this.unreadCount > 0) {
        uni
          .setTabBarBadge({
            index: 3,
            text: this.badgeText
          })
          .catch(() => {})
      } else {
        uni.removeTabBarBadge({ index: 3 }).catch(() => {})
      }
    }
  }
})
