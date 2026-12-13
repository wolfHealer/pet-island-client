/** 聚会相关小工具 */
import type { PartyStatus } from '@/types/party'

/** 分享链接可能带 party_code（如 P2026091000001），大厅接口仍用整型 id */
export function parsePartyId(query?: Record<string, string | undefined> | null): number {
  const raw = query?.id || query?.party_id || ''
  if (!raw) return 0
  if (/^\d+$/.test(raw)) return Number(raw)
  const matched = raw.match(/(\d{1,10})$/)
  return matched ? Number(matched[1]) : 0
}

export const PET_CARD_EMOJIS = ['❤️', '🐾', '👍', '😍'] as const

/** 用户接口聚会状态：1 进行中 / 2 已结束 / 3 已取消 */
export const PARTY_STATUS_LABEL: Record<PartyStatus | number, string> = {
  1: '进行中',
  2: '已结束',
  3: '已取消'
}

export const MEMBER_STATUS_LABEL: Record<string, string> = {
  INVITED: '已邀请',
  JOINED: '已参加',
  EN_ROUTE: '已出发',
  CHECKED_IN: '已签到',
  REJECTED: '已拒绝',
  LEFT: '已离开',
  invited: '已邀请',
  joined: '已参加',
  en_route: '已出发',
  checked_in: '已签到',
  rejected: '已拒绝',
  left: '已离开'
}

/** 大厅成员：可看相册、名片、语音、回顾，可连 WebSocket */
export const HALL_MEMBER_STATUSES = ['INVITED', 'JOINED', 'EN_ROUTE', 'CHECKED_IN'] as const

/** 计入人数且可聊天 */
export const CHAT_MEMBER_STATUSES = ['JOINED', 'EN_ROUTE', 'CHECKED_IN'] as const

export function isHallMember(status?: string | null) {
  return !!status && HALL_MEMBER_STATUSES.includes(status as (typeof HALL_MEMBER_STATUSES)[number])
}

export function canPartyChat(status?: string | null) {
  return !!status && CHAT_MEMBER_STATUSES.includes(status as (typeof CHAT_MEMBER_STATUSES)[number])
}

export function memberStatusText(status?: string | null) {
  if (!status) return ''
  return MEMBER_STATUS_LABEL[status] || status
}

export function partyStatusText(status?: PartyStatus | number | null) {
  if (status == null) return ''
  return PARTY_STATUS_LABEL[status] || String(status)
}

export function formatCountdown(seconds?: number | null) {
  if (seconds == null || seconds <= 0) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h} 小时 ${m} 分钟后开始`
  if (m > 0) return `${m} 分钟后开始`
  return '即将开始'
}

export function formatPartyTime(value?: string | null) {
  if (!value) return ''
  return value.replace('T', ' ').slice(0, 16)
}

export const SPECIES_LABEL: Record<string, string> = {
  dog: '狗',
  cat: '猫',
  bird: '鸟',
  rabbit: '兔',
  other: '其他'
}

export const VACCINE_LABEL: Record<number, string> = {
  0: '未接种',
  1: '部分接种',
  2: '已完成'
}

export const VENUE_CATEGORY_OPTIONS = [
  { label: '宠物公园', value: 'park' },
  { label: '宠物咖啡厅', value: 'cafe' },
  { label: '宠物店', value: 'pet_store' },
  { label: '宠物医院', value: 'pet_hospital' },
  { label: '开放场地', value: 'open_space' }
] as const
