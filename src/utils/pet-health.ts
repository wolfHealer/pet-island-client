export const ACTIVITY_LABEL: Record<number, string> = {
  1: '低',
  2: '中',
  3: '高'
}

export const LIFE_STATUS_LABEL: Record<number, string> = {
  1: '在世',
  2: '去世',
  3: '送养'
}

export const HEALTH_TYPE_LABEL: Record<string, string> = {
  disease: '疾病',
  check: '体检'
}

export const VACCINE_RECORD_LABEL: Record<number, string> = {
  0: '计划',
  1: '已接种',
  2: '逾期'
}

export const WEIGHT_SOURCE_LABEL: Record<number, string> = {
  1: '主人',
  2: '医院',
  3: '设备'
}

export const MEDICATION_STATUS_LABEL: Record<number, string> = {
  1: '进行中',
  2: '已停'
}

export const REMIND_TYPE_LABEL: Record<string, string> = {
  vaccine: '疫苗',
  deworm: '驱虫',
  med: '用药',
  checkup: '体检'
}

export const REMINDER_STATUS_LABEL: Record<number, string> = {
  0: '待提醒',
  1: '已提醒',
  2: '已完成',
  3: '忽略'
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function todayDate() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function nowDateTime() {
  const d = new Date()
  return `${todayDate()}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}

export function formatDateTime(value?: string | null) {
  if (!value) return ''
  return value.replace('T', ' ').slice(0, 16)
}

export function normalizeSpecies(species?: string) {
  if (species === 'dog' || species === 'cat' || species === 'other') return species
  return 'other'
}

export function unwrapItems<T>(data: T[] | { items?: T[] } | null | undefined): T[] {
  if (Array.isArray(data)) return data
  return data?.items ?? []
}

export function splitDateTime(value?: string | null) {
  if (!value) return { date: '', time: '09:00' }
  const normalized = value.replace(' ', 'T')
  const [datePart, timePart = ''] = normalized.split('T')
  return {
    date: datePart.slice(0, 10),
    time: timePart.slice(0, 5) || '09:00'
  }
}

export function joinDateTime(date: string, time: string) {
  const hm = time.length === 5 ? `${time}:00` : time
  return `${date}T${hm}`
}
