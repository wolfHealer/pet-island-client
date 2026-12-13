import { defineStore } from 'pinia'
import {
  getMyParties,
  getNearbyParties,
  getPartyDetail,
  getPartyInvitations,
  reportLocation
} from '@/api/party'
import { getCurrentLocation } from '@/utils/location'
import type { Coordinates, PartyBrief, PartyDetail, PartySocketEvent } from '@/types/party'

export const usePartyStore = defineStore('party', {
  state: () => ({
    location: null as Coordinates | null,
    nearby: [] as PartyBrief[],
    mine: [] as PartyBrief[],
    invitations: [] as PartyBrief[],
    current: null as PartyDetail | null,
    loading: false
  }),

  getters: {
    invitationCount: (state) => state.invitations.length
  },

  actions: {
    async locateAndReport() {
      const location = await getCurrentLocation()
      this.location = location
      const result = await reportLocation(location)
      const autoIds = result?.auto_checked_party_ids || []
      if (autoIds.length) {
        uni.showToast({
          title: autoIds.length === 1 ? '已进入场地，自动签到' : `已自动签到 ${autoIds.length} 场聚会`,
          icon: 'none'
        })
        if (this.current && autoIds.includes(this.current.id)) {
          await this.fetchDetail(this.current.id)
        }
      }
      return location
    },

    async fetchLobby(radius = 3000) {
      this.loading = true
      try {
        const location = this.location || (await this.locateAndReport())
        const [nearby, mine, invitations] = await Promise.all([
          getNearbyParties({ ...location, radius }),
          getMyParties(),
          getPartyInvitations()
        ])
        this.nearby = nearby.items || []
        this.mine = mine.items || []
        this.invitations = invitations.items || []
      } finally {
        this.loading = false
      }
    },

    async fetchDetail(id: number) {
      this.current = await getPartyDetail(id)
      return this.current
    },

    applySocketEvent(event: PartySocketEvent, myUserId?: number) {
      if (!this.current) return
      if (event.event === 'party_status') {
        this.current.status = event.status
        return
      }
      if (event.event === 'member_status') {
        const member = this.current.members.find((item) => item.user_id === event.user_id)
        if (member) {
          member.status = event.status
          member.checkin_time = event.checkin_time
        }
        if (myUserId && event.user_id === myUserId) {
          this.current.my_status = event.status
        }
        return
      }
      if (event.event === 'location') {
        const member = this.current.members.find((item) => item.user_id === event.user_id)
        if (member) {
          member.latitude = event.latitude
          member.longitude = event.longitude
          member.status = event.status
          member.eta_minutes = event.eta_minutes
        }
        if (myUserId && event.user_id === myUserId) {
          this.current.my_status = event.status
        }
      }
    },

    clear() {
      this.nearby = []
      this.mine = []
      this.invitations = []
      this.current = null
    }
  }
})
