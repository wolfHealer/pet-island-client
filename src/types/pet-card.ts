import type { Pet } from './index'
import type { PartyMemberStatus } from './party'

export type PetCardEmoji = '❤️' | '🐾' | '👍' | '😍'

export interface PartyPetCard extends Pet {
  owner_id: number
  owner_nickname?: string | null
  owner_avatar?: string | null
  like_count: number
  my_liked_emoji?: PetCardEmoji | string | null
  member_status?: PartyMemberStatus | string | null
  checkin_rank?: number | null
}

export interface PartyPetCardListResult {
  cards: PartyPetCard[]
  total: number
}

export interface PetCardLikeResult {
  pet_id: number
  like_count: number
  my_liked_emoji: string | null
}
