/** 聚会相关小工具 */

/** 分享链接可能带 party_code（如 P2026091000001），大厅接口仍用整型 id */
export function parsePartyId(query?: Record<string, string | undefined> | null): number {
  const raw = query?.id || query?.party_id || ''
  if (!raw) return 0
  if (/^\d+$/.test(raw)) return Number(raw)
  const matched = raw.match(/(\d{1,10})$/)
  return matched ? Number(matched[1]) : 0
}

export const PET_CARD_EMOJIS = ['❤️', '🐾', '👍', '😍'] as const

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
