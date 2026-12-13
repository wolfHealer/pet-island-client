export type AlbumMediaType = 'photo' | 'video'
export type AlbumMediaStatus = 0 | 1 | 2 | 'normal' | 'reviewing' | 'deleted'

export interface AlbumUploader {
  user_id: number
  nickname?: string | null
  avatar_url?: string | null
}

export interface AlbumOssToken {
  access_key_id: string
  access_key_secret: string
  security_token: string
  expiration: string
}

export interface AlbumUploadToken {
  upload_id: string
  /** 当前多为占位 STS；确认时必须原样带回 upload_id 和 object_key */
  oss_token: AlbumOssToken | string
  bucket: string
  region: string
  object_key: string
  callback_url?: string
  max_file_size: number
  allowed_types: string[]
}

export interface AlbumUploadTokenPayload {
  file_name: string
  media_type: AlbumMediaType
  file_size: number
}

export interface AlbumMediaConfirmPayload {
  upload_id: string
  object_key: string
  media_type: AlbumMediaType
  description?: string
  width?: number
  height?: number
  duration?: number
  file_size?: number
}

export interface AlbumMediaConfirmResult {
  media_id: number
  url: string
  thumbnail_url?: string | null
  status: AlbumMediaStatus | string
  created_at?: string | null
}

export interface AlbumSummary {
  total_photos: number
  total_videos: number
  cover_url?: string | null
}

export interface AlbumMedia {
  media_id: number
  media_type: AlbumMediaType
  url: string
  thumbnail_url?: string | null
  width?: number | null
  height?: number | null
  duration?: number | null
  description?: string | null
  uploader: AlbumUploader
  like_count: number
  comment_count: number
  my_liked: boolean
  status: AlbumMediaStatus | number | string
  created_at?: string | null
}

export interface AlbumListResult {
  total: number
  page: number
  album: AlbumSummary
  list: AlbumMedia[]
}

export interface AlbumLikeResult {
  media_id: number
  like_count: number
  my_liked: boolean
}

export interface AlbumComment {
  id: number
  user_id: number
  nickname?: string | null
  avatar_url?: string | null
  content: string
  created_at?: string | null
}

export interface AlbumCommentListResult {
  items: AlbumComment[]
  total: number
}

export interface AlbumCommentCreateResult {
  id: number
  comment_count: number
}
