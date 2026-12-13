/** 通用 API 响应 —— { code, message, data } */
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

/** 业务错误码（文档约定） */
export const ApiCode = {
  OK: 0,
  VOICE_SPEAKER_FULL: 2006,
  SMS_ERROR: 40001,
  UNAUTHORIZED: 40002,
  FORBIDDEN: 40003,
  PARAM_ERROR: 40004,
  NOT_FOUND: 40005,
  SERVER_ERROR: 50000
} as const

/** 分页 —— { items, total }，查询 page / size */
export interface PageResult<T> {
  items: T[]
  total: number
}

export interface PageQuery {
  page?: number
  size?: number
}

/** 用户角色（C 端 /users/me 不返回，仅前端本地扩展） */
export type UserRole = 'user' | 'expert' | 'admin'

/** 登录态内嵌用户（sms/oauth 返回） */
export interface TokenUser {
  id: number
  nickname: string
}

/** GET /users/me —— phone 已脱敏；gender: 0未知 1男 2女 */
export interface UserInfo {
  id: number
  nickname: string
  avatar?: string | null
  phone?: string | null
  gender: number
  roles?: UserRole[]
}

/** POST /auth/sms/login | /auth/oauth/login */
export interface LoginResult {
  access_token: string
  refresh_token: string
  expires_in: number
  user: TokenUser
}

/** POST /auth/token/refresh —— 仅刷新 access_token */
export interface RefreshResult {
  access_token: string
  expires_in: number
}

export type OAuthProvider = 'wechat' | 'alipay' | 'apple' | 'google'

/** GET /users/accounts —— 仅返回已绑定项；短信账号返回 [] */
export interface BoundAccount {
  provider: OAuthProvider | string
  bind_time: string
}

/** POST /users/devices —— platform 建议 ios | android | wechat */
export type DevicePlatform = 'ios' | 'android' | 'wechat' | string

export interface DevicePayload {
  device_id: string
  platform: DevicePlatform
  push_token?: string
}

export interface DeviceInfo {
  id: number
  device_id: string
  platform: string
  push_token?: string | null
}

/** 宠物物种：仅 dog / cat / other */
export type PetSpecies = 'dog' | 'cat' | 'other' | string

/** 疫苗状态摘要：0 未接种 / 1 部分接种 / 2 已完成 */
export type VaccineStatus = 0 | 1 | 2

/** 活跃度：1 低 / 2 中 / 3 高 */
export type PetActivityLevel = 1 | 2 | 3

/** 档案状态：1 在世 / 2 去世 / 3 送养 */
export type PetLifeStatus = 1 | 2 | 3

/** GET /pets 列表项 */
export interface PetListItem {
  id: number
  name: string
  breed?: string | null
  avatar?: string | null
  status?: PetLifeStatus
  activity_level?: PetActivityLevel
  allergies?: string[]
  chronic_conditions?: string[]
  microchip_no?: string | null
  weight?: number | null
}

export interface PetPayload {
  name?: string
  species?: PetSpecies
  breed?: string
  gender?: number
  birthday?: string
  weight?: number
  avatar?: string
  avatar_url?: string
  photos?: string[]
  personality?: string[]
  description?: string
  is_neutered?: boolean
  vaccine_status?: VaccineStatus
  is_default?: boolean
  allergies?: string[]
  chronic_conditions?: string[]
  activity_level?: PetActivityLevel
  status?: PetLifeStatus
  microchip_no?: string
}

/** GET /pets/{id}、GET /pets/mine —— gender: 0未知 1公 2母 */
export interface Pet {
  id: number
  pet_id?: number
  name: string
  species: PetSpecies
  breed?: string | null
  gender: number
  birthday?: string | null
  age_display?: string | null
  weight?: number | null
  avatar?: string | null
  avatar_url?: string | null
  photos?: string[]
  personality?: string[]
  description?: string | null
  is_neutered?: boolean
  vaccine_status?: VaccineStatus
  is_default?: boolean
  allergies?: string[]
  chronic_conditions?: string[]
  activity_level?: PetActivityLevel
  status?: PetLifeStatus
  microchip_no?: string | null
}

export interface MyPetsResult {
  pets: Pet[]
}

/** POST /pets 创建返回 */
export interface PetCreateResult {
  id: number
  pet_id?: number
}

/** 健康记录 type：仅 disease（疾病）/ check（体检）；疫苗走 /vaccines */
export type HealthRecordType = 'disease' | 'check'

export interface HealthRecord {
  id: number
  type: HealthRecordType
  title: string
  content?: string | null
  date: string
}

export interface HealthRecordCreate {
  type: HealthRecordType
  title: string
  content?: string
  date: string
}

/** AI —— POST /ai/sessions → { id, briefing }；POST /ai/chat → { answer } */
export interface AISessionCreateResult {
  id: number
  briefing?: string
}

export interface AIChatResult {
  answer: string
}

export interface AIImageAnalysisResult {
  image_url: string
  analysis: string
  pet_id?: number | null
}

export interface Message {
  id?: number | string
  role: 'user' | 'ai' | 'assistant'
  content: string
  createdAt?: string
}

/** GET /articles —— category 表无对应列；cover 为封面 URL */
export interface Article {
  id: number
  title: string
  cover?: string | null
  category?: string | null
  content?: string
  view_count?: number
}

/** GET /hospitals */
export interface Hospital {
  id: number
  name: string
  address?: string | null
  city?: string | null
  phone?: string | null
  description?: string | null
}

/** GET /doctors —— specialty 对应表 description */
export interface Doctor {
  id: number
  name: string
  title?: string | null
  specialty?: string | null
  hospital_id?: number | null
  avatar?: string | null
}

/** 帖子审核状态 */
export type PostStatus = 'PENDING' | 'PASS' | 'REJECT' | string

/** GET /posts /posts/{id} —— 列表无 images；详情有 images/status/user_id */
export interface Post {
  id: number
  title: string
  content: string
  category?: string | null
  images?: string[]
  like_count: number
  comment_count: number
  status?: PostStatus
  user_id?: number
}

/** GET /notifications —— is_read: 0/1 */
export interface NotificationItem {
  id: number
  title: string
  content: string
  type: string
  is_read: number
  created_at?: string | null
}

/** POST /files/upload type */
export type UploadType = 'avatar' | 'pet_image' | 'medical_report' | 'party_image'

export interface UploadResult {
  url: string
}

export interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, unknown> | unknown
  header?: Record<string, string>
  showLoading?: boolean
  showError?: boolean
  needAuth?: boolean
}
