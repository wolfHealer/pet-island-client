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
      await reportLocation(location)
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

    applySocketEvent(event: PartySocketEvent) {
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
