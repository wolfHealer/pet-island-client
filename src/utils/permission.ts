import { useAuthStore } from '@/stores/auth'
import type { UserRole } from '@/types'

/** 是否拥有指定角色（C 端默认 user） */
export function hasRole(role: UserRole | UserRole[]): boolean {
  const authStore = useAuthStore()
  const roles = authStore.user?.roles || ['user']
  if (Array.isArray(role)) {
    return role.some((r) => roles.includes(r))
  }
  return roles.includes(role)
}

export function isLoggedIn(): boolean {
  const authStore = useAuthStore()
  return authStore.isLoggedIn
}

export function requireLogin(redirectUrl?: string): boolean {
  if (isLoggedIn()) return true

  const url = redirectUrl
    ? `/pages/auth/login?redirect=${encodeURIComponent(redirectUrl)}`
    : '/pages/auth/login'

  uni.navigateTo({ url })
  return false
}

export function isExpert(): boolean {
  return hasRole('expert')
}

export function isAdmin(): boolean {
  return hasRole('admin')
}
