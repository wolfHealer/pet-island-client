import { request } from './request'
import type { LoginResult, OAuthProvider, RefreshResult } from '@/types'

/** POST /auth/sms/send */
export function sendSms(phone: string, scene: 'login' | 'bind_phone' | 'reset_password' = 'login') {
  return request<null>({
    url: '/auth/sms/send',
    method: 'POST',
    data: { phone, scene },
    needAuth: false
  })
}

/** POST /auth/sms/login */
export function smsLogin(data: { phone: string; code: string; client?: string }) {
  return request<LoginResult>({
    url: '/auth/sms/login',
    method: 'POST',
    data: {
      phone: data.phone,
      code: data.code,
      client: data.client || 'app'
    },
    needAuth: false
  })
}

/** POST /auth/oauth/login */
export function oauthLoginApi(data: {
  provider: OAuthProvider
  code: string
  client?: string
}) {
  return request<LoginResult>({
    url: '/auth/oauth/login',
    method: 'POST',
    data: {
      provider: data.provider,
      code: data.code,
      client: data.client || 'app'
    },
    needAuth: false
  })
}

/** POST /auth/token/refresh */
export function refreshToken(refresh_token: string) {
  return request<RefreshResult>({
    url: '/auth/token/refresh',
    method: 'POST',
    data: { refresh_token },
    needAuth: false,
    showError: false
  })
}
