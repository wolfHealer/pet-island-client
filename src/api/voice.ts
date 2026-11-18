import { request } from './request'
import type {
  VoiceJoinResult,
  VoiceMode,
  VoiceModeResult,
  VoiceMuteResult,
  VoiceRole,
  VoiceSpeakingResult,
  VoiceStatus,
  VoiceSwitchRoleResult
} from '@/types/voice'

export function joinVoiceRoom(partyId: number) {
  return request<VoiceJoinResult>({
    url: `/parties/${partyId}/voice/join`,
    method: 'POST'
  })
}

export function switchVoiceRole(partyId: number, role: VoiceRole) {
  return request<VoiceSwitchRoleResult>({
    url: `/parties/${partyId}/voice/switch-role`,
    method: 'POST',
    data: { role }
  })
}

export function muteVoice(partyId: number, muted: boolean) {
  return request<VoiceMuteResult>({
    url: `/parties/${partyId}/voice/mute`,
    method: 'POST',
    data: { muted }
  })
}

export function leaveVoiceRoom(partyId: number) {
  return request<null>({
    url: `/parties/${partyId}/voice/leave`,
    method: 'POST'
  })
}

export function getVoiceStatus(partyId: number) {
  return request<VoiceStatus>({
    url: `/parties/${partyId}/voice/status`,
    method: 'GET'
  })
}

export function setVoiceMode(partyId: number, mode: VoiceMode) {
  return request<VoiceModeResult>({
    url: `/parties/${partyId}/voice/mode`,
    method: 'POST',
    data: { mode }
  })
}

export function reportVoiceSpeaking(partyId: number, isSpeaking: boolean, volume = 0) {
  return request<VoiceSpeakingResult>({
    url: `/parties/${partyId}/voice/speaking`,
    method: 'POST',
    data: { is_speaking: isSpeaking, volume }
  })
}
