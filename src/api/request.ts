import { getToken, clearTokens, getRefreshToken, setToken } from '@/utils/token'
import { ApiCode, type ApiResponse, type RequestOptions, type UploadResult, type UploadType } from '@/types'

const BASE_URL = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api/v1'

export function getApiBase(): string {
  return BASE_URL
}

const ERROR_MESSAGES: Record<number, string> = {
  [ApiCode.VOICE_SPEAKER_FULL]: '发言席位已满，请等待其他用户下麦',
  [ApiCode.SMS_ERROR]: '验证码错误',
  [ApiCode.UNAUTHORIZED]: '登录已过期',
  [ApiCode.FORBIDDEN]: '无权限',
  [ApiCode.PARAM_ERROR]: '参数错误',
  [ApiCode.NOT_FOUND]: '资源不存在',
  [ApiCode.SERVER_ERROR]: '服务器异常'
}

let isRefreshing = false
let pendingQueue: Array<(token: string) => void> = []

function flushQueue(token: string) {
  pendingQueue.forEach((cb) => cb(token))
  pendingQueue = []
}

/** 去掉 undefined，保留 null（如 AI pet_id 可空） */
function sanitizeData(data: unknown): unknown {
  if (data == null || typeof data !== 'object' || Array.isArray(data)) return data
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
    if (v !== undefined && v !== '') out[k] = v
  }
  return out
}

function toastError(code?: number, fallback?: string) {
  const title =
    (code != null && ERROR_MESSAGES[code]) || fallback || '请求失败'
  uni.showToast({ title, icon: 'none' })
}

function redirectToLogin() {
  clearTokens()
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const route = current ? `/${(current as { route?: string }).route}` : ''
  if (route.includes('/pages/auth/')) return

  uni.reLaunch({
    url: `/pages/auth/login${route ? `?redirect=${encodeURIComponent(route)}` : ''}`
  })
}

/** 尝试刷新 Token —— 后端仅返回新的 access_token */
async function tryRefreshToken(): Promise<string | null> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return null

  try {
    const res = await uni.request({
      url: `${BASE_URL}/auth/token/refresh`,
      method: 'POST',
      data: { refresh_token: refreshToken },
      header: { 'Content-Type': 'application/json' }
    })
    const body = res.data as ApiResponse<{ access_token: string; expires_in: number }>
    if (res.statusCode === 200 && body.code === ApiCode.OK && body.data?.access_token) {
      setToken(body.data.access_token)
      return body.data.access_token
    }
  } catch (e) {
    console.error('[auth] refresh token failed', e)
  }
  return null
}

export function request<T = unknown>(options: RequestOptions): Promise<T> {
  const {
    url,
    method = 'GET',
    data,
    header = {},
    showLoading = false,
    showError = true,
    needAuth = true
  } = options

  if (showLoading) {
    uni.showLoading({ title: '加载中...', mask: true })
  }

  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...header
  }
  if (needAuth && token) {
    headers.Authorization = `Bearer ${token}`
  }

  const payload = sanitizeData(data)

  return new Promise((resolve, reject) => {
    uni.request({
      url: url.startsWith('http') ? url : `${BASE_URL}${url}`,
      method,
      data: payload as UniApp.RequestOptions['data'],
      header: headers,
      success: async (res) => {
        if (showLoading) uni.hideLoading()

        const statusCode = res.statusCode
        const body = res.data as ApiResponse<T>
        const bizCode = body?.code

        // 40002 / HTTP 401 → 刷新或跳登录
        if (statusCode === 401 || bizCode === ApiCode.UNAUTHORIZED) {
          if (!needAuth) {
            reject(body || { code: ApiCode.UNAUTHORIZED, message: '未授权' })
            return
          }

          if (isRefreshing) {
            pendingQueue.push((newToken: string) => {
              if (!newToken) {
                reject(body || { code: ApiCode.UNAUTHORIZED, message: '登录过期' })
                return
              }
              request<T>({ ...options }).then(resolve).catch(reject)
            })
            return
          }

          isRefreshing = true
          const newToken = await tryRefreshToken()
          isRefreshing = false

          if (newToken) {
            flushQueue(newToken)
            request<T>({ ...options }).then(resolve).catch(reject)
            return
          }

          flushQueue('')
          if (showError) toastError(ApiCode.UNAUTHORIZED)
          redirectToLogin()
          reject(body || { code: ApiCode.UNAUTHORIZED, message: '登录过期' })
          return
        }

        // HTTP 403 / 业务 40003
        if (statusCode === 403 || bizCode === ApiCode.FORBIDDEN) {
          if (showError) toastError(ApiCode.FORBIDDEN, body?.message)
          reject(body || { code: ApiCode.FORBIDDEN, message: '无权限' })
          return
        }

        if (statusCode >= 200 && statusCode < 300) {
          if (body && typeof body === 'object' && 'code' in body) {
            if (body.code === ApiCode.OK) {
              resolve(body.data as T)
            } else {
              if (showError) toastError(body.code, body.message)
              reject(body)
            }
          } else {
            resolve(body as unknown as T)
          }
          return
        }

        if (showError) {
          toastError(bizCode, body?.message || `网络错误(${statusCode})`)
        }
        reject(body || { code: statusCode, message: '网络错误' })
      },
      fail: (err) => {
        if (showLoading) uni.hideLoading()
        if (showError) {
          uni.showToast({ title: '网络连接失败', icon: 'none' })
        }
        reject(err)
      }
    })
  })
}

/**
 * 上传文件
 * - 默认 POST /files/upload，form: file + type
 * - 可指定 url（如 /users/avatar），此时可设 type: false 不传 type
 */
export function uploadFile(
  filePath: string,
  options?: {
    name?: string
    /** false 表示不传 type（如头像专用接口） */
    type?: UploadType | false
    formData?: Record<string, string>
    url?: string
  }
): Promise<UploadResult> {
  const token = getToken()
  const formData: Record<string, string> = { ...options?.formData }
  if (options?.type !== false) {
    formData.type = options?.type || 'avatar'
  }

  const uploadUrl = options?.url
    ? options.url.startsWith('http')
      ? options.url
      : `${BASE_URL}${options.url}`
    : `${BASE_URL}/files/upload`

  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: uploadUrl,
      filePath,
      name: options?.name || 'file',
      formData,
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success: (res) => {
        try {
          const body = JSON.parse(res.data) as ApiResponse<UploadResult>
          if (body.code === ApiCode.OK && body.data?.url) {
            resolve(body.data)
          } else {
            toastError(body.code, body.message || '上传失败')
            reject(body)
          }
        } catch {
          reject(new Error('上传响应解析失败'))
        }
      },
      fail: reject
    })
  })
}

export default request
