/** 后端数据库状态：1 进行中、2 已结束、3 已取消 */
export type PartyStatus = 1 | 2 | 3

export type PartyMemberStatus =
  | 'INVITED'
  | 'JOINED'
  | 'EN_ROUTE'
  | 'CHECKED_IN'
  | 'REJECTED'
  | 'LEFT'

export type PartyVisibility = 'public' | 'invite_only'
export type PartyPetFilter = 'dog' | 'cat' | 'other'
export type PartyMessageType = 'text' | 'image' | 'voice' | 'system'

export interface Coordinates {
  latitude: number
  longitude: number
}

export interface LocationReportResult {
  ok: boolean
  auto_checked_party_ids: number[]
}

export interface PartyCreatePayload extends Coordinates {
  title: string
  description?: string
  location_name: string
  radius: 1000 | 3000 | 5000 | 10000
  max_members: number
  pet_type_filter?: PartyPetFilter | null
  visibility: PartyVisibility
  start_time?: string | null
}

export interface PartyCreateResult {
  id: number
  invited_count: number
}

export interface PartyBrief extends Coordinates {
  id: number
  title: string
  location_name: string
  status: PartyStatus
  creator_id: number
  start_time?: string | null
  created_at?: string | null
  distance_m?: number
  member_count?: number
  my_status?: PartyMemberStatus | null
  party_code?: string | null
}

export interface PartyPark extends Coordinates {
  name: string
  city: string
  distance_m: number
}

export interface PartyMember {
  user_id: number
  nickname?: string | null
  avatar?: string | null
  status: PartyMemberStatus
  latitude: number | null
  longitude: number | null
  eta_minutes?: number | null
  joined_at?: string | null
  en_route_at?: string | null
  checkin_time?: string | null
  is_creator: boolean
}

export interface PartyDetail extends PartyBrief {
  description?: string | null
  radius: number
  max_members: number
  pet_type_filter?: PartyPetFilter | null
  visibility: PartyVisibility
  countdown_seconds?: number | null
  my_status?: PartyMemberStatus | null
  member_count: number
  members: PartyMember[]
}

export interface PartyMessage {
  event: 'chat'
  id: number
  party_id: number
  user_id?: number | null
  nickname?: string | null
  avatar?: string | null
  msg_type: PartyMessageType
  content: string
  created_at?: string | null
}

export interface PartySocketHello {
  event: 'hello'
  party_id: number
  user_id: number
}

export interface PartySocketMemberStatus {
  event: 'member_status'
  user_id: number
  nickname?: string | null
  avatar?: string | null
  status: PartyMemberStatus
  checkin_time?: string | null
}

export interface PartySocketLocation extends Coordinates {
  event: 'location'
  user_id: number
  status: PartyMemberStatus
  eta_minutes?: number | null
}

export interface PartySocketPartyStatus {
  event: 'party_status'
  status: PartyStatus
}

export interface PartySocketError {
  event: 'error'
  message: string
}

export interface PartySocketEnvelope<T = Record<string, unknown>> {
  type: string
  event: string
  seq: number
  data: T
  timestamp: number
}

export interface PartySocketPetCardLiked {
  event: 'pet_card_liked'
  type?: 'pet'
  pet_id: number
  from_user_id: number
  from_nickname?: string | null
  emoji: string
  total_likes: number
}

export interface PartySocketNewMedia {
  event: 'new_media'
  type?: 'album'
  media_id: number
  media_type: 'photo' | 'video'
  thumbnail_url?: string | null
  description?: string | null
  uploader?: {
    user_id: number
    nickname?: string | null
    avatar_url?: string | null
  }
}

export interface PartySocketMediaLiked {
  event: 'media_liked'
  type?: 'album'
  media_id: number
  from_user_id: number
  from_nickname?: string | null
  like_count: number
}

export interface PartySocketVoiceMemberJoined {
  event: 'voice_member_joined'
  type?: 'voice'
  user_id: number
  nickname?: string | null
  avatar_url?: string | null
  role: 'speaker' | 'listener'
}

export interface PartySocketVoiceMemberLeft {
  event: 'voice_member_left'
  type?: 'voice'
  user_id: number
  nickname?: string | null
}

export interface PartySocketVoiceRoleChanged {
  event: 'voice_role_changed'
  type?: 'voice'
  user_id: number
  nickname?: string | null
  role: 'speaker' | 'listener'
}

export interface PartySocketVoiceMuteChanged {
  event: 'voice_mute_changed'
  type?: 'voice'
  user_id: number
  muted: boolean
}

export interface PartySocketVoiceModeChanged {
  event: 'voice_mode_changed'
  type?: 'voice'
  mode: 'ptt' | 'free'
}

export interface PartySocketSpeakingState {
  event: 'speaking_state'
  type?: 'voice'
  user_id: number
  nickname?: string | null
  avatar_url?: string | null
  is_speaking: boolean
  volume: number
}

export type PartySocketEvent =
  | PartyMessage
  | PartySocketHello
  | PartySocketMemberStatus
  | PartySocketLocation
  | PartySocketPartyStatus
  | PartySocketError
  | { event: 'pong' }
  | PartySocketPetCardLiked
  | PartySocketNewMedia
  | PartySocketMediaLiked
  | PartySocketVoiceMemberJoined
  | PartySocketVoiceMemberLeft
  | PartySocketVoiceRoleChanged
  | PartySocketVoiceMuteChanged
  | PartySocketVoiceModeChanged
  | PartySocketSpeakingState
