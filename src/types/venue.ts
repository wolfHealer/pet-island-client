export type VenueCategory = 'park' | 'cafe' | 'pet_store' | 'pet_hospital' | 'open_space' | string
export type VenueOpenStatus = 'open' | 'closed' | 'unknown'
export type VenueSort = 'recommend' | 'distance' | 'rating'

export interface VenueNearbyParty {
  party_id: number
  title: string
  start_time?: string | null
  member_count?: number
}

export interface VenueListItem {
  venue_id: number
  name: string
  category: VenueCategory
  category_display?: string
  address?: string | null
  distance: number
  distance_display?: string
  latitude: number
  longitude: number
  pet_friendly_level: number
  allowed_species?: string[]
  features?: string[]
  area_sqm?: number | null
  max_capacity?: number | null
  cover_image?: string | null
  avg_rating: number
  review_count: number
  open_status: VenueOpenStatus
  open_hours_display?: string | null
  recommend_score?: number
  recommend_reason?: string
  tags?: string[]
  city?: string | null
}

export interface VenueRecommendResult {
  total: number
  list: VenueListItem[]
}

export interface VenueReview {
  user_id: number
  nickname?: string | null
  avatar_url?: string | null
  rating: number
  content?: string | null
  photos?: string[]
  tags?: string[]
  created_at?: string | null
}

export interface VenueDetail {
  venue_id: number
  name: string
  category: VenueCategory
  category_display?: string
  address?: string | null
  latitude: number
  longitude: number
  pet_friendly_level: number
  allowed_species?: string[]
  features?: string[]
  area_sqm?: number | null
  max_capacity?: number | null
  images?: string[]
  avg_rating: number
  review_count: number
  open_hours?: Record<string, { open?: string; close?: string }>
  open_status: VenueOpenStatus
  open_hours_display?: string | null
  reviews: VenueReview[]
  nearby_parties: VenueNearbyParty[]
  tips?: string[]
}

export interface VenueReviewPayload {
  rating: number
  content?: string
  photos?: string[]
  tags?: string[]
}

export interface VenueReportPayload {
  name: string
  category: VenueCategory
  latitude: number
  longitude: number
  address?: string
  description?: string
  photos?: string[]
  pet_friendly_level?: number
  features?: string[]
  allowed_species?: string[]
}

export interface VenueReportResult {
  venue_id: number
  status: string
}

export interface VenueRecommendQuery {
  latitude: number
  longitude: number
  pet_type?: string
  category?: VenueCategory
  radius?: number
  sort?: VenueSort
  page?: number
  page_size?: number
}
