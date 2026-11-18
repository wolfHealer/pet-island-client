export type VoiceRole = 'speaker' | 'listener'
export type VoiceMode = 'ptt' | 'free'
export type VoiceRoomStatus = 'active' | 'closed'

export interface VoiceMemberBrief {
  user_id: number
  nickname?: string | null
  avatar_url?: string | null
  role?: VoiceRole
  is_muted?: boolean
  is_speaking?: boolean
  speaking_volume?: number
}

export interface VoiceJoinResult {
  room_id: string
  channel_name: string
  mode: VoiceMode
  rtc_token: string
  uid: string
  app_id: string
  expire_at: number
  max_speakers: number
  current_speakers: number
  members: VoiceMemberBrief[]
}

export interface VoiceSwitchRoleResult {
  user_id: number
  role: VoiceRole
  current_speaker_count: number
  max_speakers: number
}

export interface VoiceMuteResult {
  user_id: number
  muted: boolean
}

export interface VoiceStatus {
  room_id: string
  status: VoiceRoomStatus
  mode: VoiceMode
  total_members: number
  speaker_count: number
  max_speakers: number
  speakers: VoiceMemberBrief[]
  listeners: VoiceMemberBrief[]
}

export interface VoiceModeResult {
  mode: VoiceMode
}

export interface VoiceSpeakingResult {
  user_id: number
  is_speaking: boolean
  volume: number
}
