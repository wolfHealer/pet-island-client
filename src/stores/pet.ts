import { defineStore } from 'pinia'
import { getMyPets, getPetDetail } from '@/api/pet'
import { setCache, getCache } from '@/utils/storage'
import type { Pet, PetListItem } from '@/types'

const PET_LIST_CACHE = 'cache_pet_list'

function toListItem(pet: Pet): PetListItem {
  return {
    id: pet.id || pet.pet_id || 0,
    name: pet.name,
    breed: pet.breed,
    avatar: pet.avatar_url || pet.avatar,
    status: pet.status,
    activity_level: pet.activity_level,
    allergies: pet.allergies,
    chronic_conditions: pet.chronic_conditions,
    microchip_no: pet.microchip_no,
    weight: pet.weight
  }
}

export const usePetStore = defineStore('pet', {
  state: () => ({
    list: [] as PetListItem[],
    mine: [] as Pet[],
    current: null as Pet | null,
    loading: false,
    total: 0
  }),

  getters: {
    hasPets: (state) => state.list.length > 0,
    currentId: (state) => state.current?.id ?? 0,
    defaultPet: (state) => state.mine.find((item) => item.is_default) || state.mine[0] || null
  },

  actions: {
    async fetchList(force = false) {
      if (!force) {
        const cached = getCache<PetListItem[]>(PET_LIST_CACHE)
        if (cached?.length) {
          this.list = cached
        }
      }

      this.loading = true
      try {
        const res = await getMyPets()
        this.mine = res?.pets || []
        this.list = this.mine.map(toListItem)
        this.total = this.list.length
        setCache(PET_LIST_CACHE, this.list, 5 * 60 * 1000)
        return this.list
      } finally {
        this.loading = false
      }
    },

    async fetchDetail(id: number) {
      const pet = await getPetDetail(id)
      this.current = pet
      return pet
    },

    setCurrent(pet: Pet | null) {
      this.current = pet
    },

    clear() {
      this.list = []
      this.mine = []
      this.current = null
      this.total = 0
    }
  }
})
