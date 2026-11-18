const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'

export function setToken(token: string) {
  uni.setStorageSync(ACCESS_TOKEN_KEY, token)
}

export function getToken(): string {
  return uni.getStorageSync(ACCESS_TOKEN_KEY) || ''
}

export function removeToken() {
  uni.removeStorageSync(ACCESS_TOKEN_KEY)
}

export function setRefreshToken(token: string) {
  uni.setStorageSync(REFRESH_TOKEN_KEY, token)
}

export function getRefreshToken(): string {
  return uni.getStorageSync(REFRESH_TOKEN_KEY) || ''
}

export function removeRefreshToken() {
  uni.removeStorageSync(REFRESH_TOKEN_KEY)
}

export function clearTokens() {
  removeToken()
  removeRefreshToken()
}

export function hasToken(): boolean {
  return !!getToken()
}
