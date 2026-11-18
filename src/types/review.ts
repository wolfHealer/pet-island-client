export type ReviewStatus = 'generating' | 'completed' | 'failed'
export type ReviewSharePlatform =
  | 'wechat_friends'
  | 'wechat_moments'
  | 'weibo'
  | 'xiaohongshu'
  | 'save_image'

export interface ReviewGenerateResult {
  review_id: number
  status: ReviewStatus
  estimated_seconds?: number
}

export interface ReviewStats {
  total_invited?: number
  total_joined?: number
  total_checked_in?: number
  total_pets?: number
  total_photos?: number
  total_videos?: number
  duration_minutes?: number
  total_distance_km?: number
  species_breakdown?: Record<string, number>
  breed_breakdown?: Record<string, number>
}

export interface ReviewHighlights {
  first_checkin?: {
    user_id: number
    nickname?: string | null
    checkin_time?: string | null
  } | null
  top_photographer?: {
    user_id: number
    nickname?: string | null
    upload_count: number
  } | null
  most_popular_pet?: {
    pet_id: number
    pet_name?: string | null
    owner_nickname?: string | null
    like_count: number
  } | null
}

export interface ReviewRouteSummary {
  total_distance_km?: number
  max_speed_kmh?: number
  avg_speed_kmh?: number
  duration_minutes?: number
  map_snapshot_url?: string | null
}

export interface ReviewPetWallItem {
  pet_id: number
  name: string
  breed?: string | null
  avatar_url?: string | null
}

export interface PartyReview {
  review_id: number
  party_id: number
  party_code?: string
  status: ReviewStatus
  card_image_url?: string | null
  stats: ReviewStats
  highlights: ReviewHighlights
  selected_photos: string[]
  route_summary: ReviewRouteSummary
  pet_wall: ReviewPetWallItem[]
  share_url?: string
  share_count?: number
  created_at?: string | null
}

export interface ReviewShareResult {
  share_url: string
  share_image?: string | null
  share_text: string
  mini_program_path: string
  platform: ReviewSharePlatform
}
