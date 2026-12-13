import { request } from './request'
import type { PageResult } from '@/types'
import type {
  Coordinates,
  LocationReportResult,
  PartyBrief,
  PartyCreatePayload,
  PartyCreateResult,
  PartyDetail,
  PartyMember,
  PartyMemberStatus,
  PartyMessage,
  PartyMessageType,
  PartyPark
} from '@/types/party'

export function reportLocation(data: Coordinates) {
  return request<LocationReportResult>({
    url: '/location',
    method: 'POST',
    data
  })
}

export function getPartyParks(data: Coordinates) {
  return request<PartyPark[]>({
    url: '/parties/parks',
    method: 'GET',
    data
  })
}

export function createParty(data: PartyCreatePayload) {
  return request<PartyCreateResult>({
    url: '/parties',
    method: 'POST',
    data
  })
}

export function getNearbyParties(data: Coordinates & { radius?: number }) {
  return request<PageResult<PartyBrief>>({
    url: '/parties/nearby',
    method: 'GET',
    data
  })
}

export function getMyParties() {
  return request<PageResult<PartyBrief>>({
    url: '/parties/mine',
    method: 'GET'
  })
}

export function getPartyInvitations() {
  return request<PageResult<PartyBrief>>({
    url: '/parties/invitations',
    method: 'GET'
  })
}

export function getPartyDetail(id: number) {
  return request<PartyDetail>({
    url: `/parties/${id}`,
    method: 'GET'
  })
}

function partyAction<T = null>(id: number, action: string, data?: unknown) {
  return request<T>({
    url: `/parties/${id}/${action}`,
    method: 'POST',
    data
  })
}

export function joinParty(id: number) {
  return partyAction<{ id: number; status: PartyMemberStatus }>(id, 'join')
}

export function rejectParty(id: number) {
  return partyAction(id, 'reject')
}

export function departParty(id: number) {
  return partyAction<{ status: PartyMemberStatus }>(id, 'depart')
}

export function checkinParty(id: number, data: Coordinates & { auto?: boolean }) {
  return partyAction<{ status: PartyMemberStatus; distance_m: number; auto: boolean }>(
    id,
    'checkin',
    data
  )
}

export function leaveParty(id: number) {
  return partyAction(id, 'leave')
}

export function cancelParty(id: number) {
  return partyAction(id, 'cancel')
}

export function endParty(id: number) {
  return partyAction(id, 'end')
}

export function invitePartyUsers(id: number, userIds: number[]) {
  return partyAction<{ invited_count: number }>(id, 'invite', {
    user_ids: userIds
  })
}

export function getPartyMembers(id: number) {
  return request<PageResult<PartyMember>>({
    url: `/parties/${id}/members`,
    method: 'GET'
  })
}

export function getPartyMessages(id: number, afterId = 0, size = 50) {
  return request<PageResult<PartyMessage>>({
    url: `/parties/${id}/messages`,
    method: 'GET',
    data: { after_id: afterId, size }
  })
}

export function sendPartyMessage(
  id: number,
  content: string,
  msgType: Exclude<PartyMessageType, 'system'> = 'text'
) {
  return request<{ id: number }>({
    url: `/parties/${id}/messages`,
    method: 'POST',
    data: { content, msg_type: msgType }
  })
}

/** 作者或发起者可删；系统消息只有发起者能删 */
export function deletePartyMessage(partyId: number, messageId: number) {
  return request<null>({
    url: `/parties/${partyId}/messages/${messageId}`,
    method: 'DELETE'
  })
}
