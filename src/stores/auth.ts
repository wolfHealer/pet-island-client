import { defineStore } from 'pinia'
import { smsLogin as smsLoginApi, oauthLoginApi, sendSms } from '@/api/auth'
import { getProfile } from '@/api/user'
import { setToken, getToken, setRefreshToken, clearTokens, hasToken } from '@/utils/token'
import { setStorage, getStorage, removeStorage } from '@/utils/storage'
import type { LoginResult, OAuthProvider, UserInfo } from '@/types'

const USER_KEY = 'user_info'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: getToken() || '',
    user: (getStorage<UserInfo>(USER_KEY) || null) as UserInfo | null,
    bootstrapped: false
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    roles: (state) => state.user?.roles || (['user'] as const),
    nickname: (state) => state.user?.nickname || '未登录',
    avatar: (state) => state.user?.avatar || '/static/default-avatar.png'
  },

  actions: {
    /**
     * App 启动：有 Token 则拉取 /users/me 校验
     * 后端无独立 validate 接口，用 get_me 代替（40002 会清登录态）
     */
    async bootstrap() {
      if (!hasToken()) {
        this.token = ''
        this.user = null
        this.bootstrapped = true
        return false
      }

      this.token = getToken()
      try {
        await this.fetchProfile()
        this.bootstrapped = true
        return true
      } catch {
        // request 层已处理 40002；网络失败时保留本地态
        this.bootstrapped = true
        return !!this.token
      }
    },

    applyLogin(data: LoginResult) {
      this.token = data.access_token
      setToken(data.access_token)
      setRefreshToken(data.refresh_token)
      // 登录接口只返回 id/nickname，完整资料再拉一次
      this.user = {
        id: data.user.id,
        nickname: data.user.nickname,
        avatar: null,
        phone: null,
        gender: 0,
        roles: ['user']
      }
      setStorage(USER_KEY, this.user)
    },

    async sendSmsCode(phone: string) {
      return sendSms(phone, 'login')
    },

    async smsLogin(phone: string, code: string) {
      const data = await smsLoginApi({ phone, code, client: 'app' })
      this.applyLogin(data)
      try {
        await this.fetchProfile()
      } catch {
        // ignore
      }
      return data
    },

    async oauthLogin(provider: OAuthProvider, code: string) {
      const data = await oauthLoginApi({ provider, code, client: 'app' })
      this.applyLogin(data)
      try {
        await this.fetchProfile()
      } catch {
        // ignore
      }
      return data
    },

    async fetchProfile() {
      const user = await getProfile()
      this.user = {
        ...user,
        roles: this.user?.roles || ['user']
      }
      setStorage(USER_KEY, this.user)
      return this.user
    },

    /** 后端无 logout 接口，仅清本地态 */
    async logout() {
      this.clearAuth()
      uni.reLaunch({ url: '/pages/auth/login' })
    },

    clearAuth() {
      this.token = ''
      this.user = null
      clearTokens()
      removeStorage(USER_KEY)
    }
  }
})
