import { confirmAlbumMedia, getAlbumUploadToken } from '@/api/album'
import type { AlbumMediaConfirmResult, AlbumMediaType, AlbumUploadToken } from '@/types/album'

const PHOTO_MAX = 20 * 1024 * 1024
const VIDEO_MAX = 50 * 1024 * 1024

function fileNameFromPath(filePath: string, fallback: string) {
  const cleaned = filePath.split('?')[0] || fallback
  const name = cleaned.split('/').pop() || fallback
  return name.replace(/[^\w.\-]/g, '_') || fallback
}

function getFileInfo(filePath: string): Promise<{ size: number }> {
  return new Promise((resolve, reject) => {
    uni.getFileInfo({
      filePath,
      success: (res) => resolve({ size: res.size }),
      fail: reject
    })
  })
}

function isMockOssToken(token: AlbumUploadToken['oss_token']) {
  if (!token) return true
  if (typeof token === 'string') {
    return token.startsWith('mock') || token.includes('STS.mock') || token === 'xxx'
  }
  return (
    !!token.access_key_id?.startsWith('STS.mock') ||
    !!token.security_token?.startsWith('mock-') ||
    token.access_key_id === 'STS.xxx'
  )
}

/**
 * 聚会相册上传：先拿 STS，本地 OSS_MOCK 时跳过直传，直接 confirm。
 * 接真 OSS 后在 mock 判断处补阿里云直传即可。
 */
export async function uploadPartyAlbumMedia(
  partyId: number,
  filePath: string,
  mediaType: AlbumMediaType,
  extra?: {
    description?: string
    width?: number
    height?: number
    duration?: number
    fileName?: string
    fileSize?: number
  }
): Promise<AlbumMediaConfirmResult> {
  const info = extra?.fileSize != null ? { size: extra.fileSize } : await getFileInfo(filePath)
  const maxSize = mediaType === 'photo' ? PHOTO_MAX : VIDEO_MAX
  if (info.size > maxSize) {
    const label = mediaType === 'photo' ? '20MB' : '50MB'
    uni.showToast({ title: `文件不能超过 ${label}`, icon: 'none' })
    throw new Error('file too large')
  }

  const fallback = mediaType === 'photo' ? 'photo.jpg' : 'video.mp4'
  const fileName = extra?.fileName || fileNameFromPath(filePath, fallback)
  const token = await getAlbumUploadToken(partyId, {
    file_name: fileName,
    media_type: mediaType,
    file_size: info.size
  })

  if (!isMockOssToken(token.oss_token)) {
    // 真 STS 需按 OSS PostObject / SDK 直传；当前环境仍按凭证原样 confirm
    console.warn('[album] real OSS STS received, skip native SDK and confirm returned object_key')
  }

  return confirmAlbumMedia(partyId, {
    upload_id: token.upload_id,
    object_key: token.object_key,
    media_type: mediaType,
    description: extra?.description,
    width: extra?.width,
    height: extra?.height,
    duration: extra?.duration,
    file_size: info.size
  })
}

export function chooseAlbumPhoto(): Promise<{ path: string; size?: number }> {
  return new Promise((resolve, reject) => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const path = Array.isArray(res.tempFilePaths) ? res.tempFilePaths[0] : res.tempFilePaths
        resolve({ path })
      },
      fail: reject
    })
  })
}

export function chooseAlbumVideo(): Promise<{
  path: string
  duration?: number
  width?: number
  height?: number
  size?: number
}> {
  return new Promise((resolve, reject) => {
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      maxDuration: 60,
      compressed: true,
      success: (res) => {
        resolve({
          path: res.tempFilePath,
          duration: Math.round(res.duration || 0),
          width: res.width,
          height: res.height,
          size: res.size
        })
      },
      fail: reject
    })
  })
}
