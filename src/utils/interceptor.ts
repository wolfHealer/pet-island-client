import { requireLogin } from '@/utils/permission'
import { getToken } from '@/utils/token'

/** 需要登录的页面路径前缀 */
const AUTH_PAGES = [
  '/pages/pet/',
  '/pages/ai/',
  '/pages/party/',
  '/pages/venue/',
  '/pages/user/account',
  '/pages/user/settings',
  '/pages/user/favorites',
  '/pages/community/publish',
  '/pages/medical/consult',
  '/pages/medical/health-record',
  '/pages/auth/bind-account'
]

function needAuth(url: string): boolean {
  const path = url.split('?')[0]
  return AUTH_PAGES.some((p) => path.startsWith(p) || path.includes(p.replace(/^\//, '')))
}

/**
 * 路由拦截：未登录访问受保护页面时跳转登录
 * 在 App.vue onLaunch 中调用
 */
export function setupRouteInterceptor() {
  const methods: Array<'navigateTo' | 'redirectTo' | 'reLaunch' | 'switchTab'> = [
    'navigateTo',
    'redirectTo',
    'reLaunch',
    'switchTab'
  ]

  methods.forEach((method) => {
    uni.addInterceptor(method, {
      invoke(args: { url: string }) {
        if (!args?.url) return args
        if (needAuth(args.url) && !getToken()) {
          requireLogin(args.url)
          return false
        }
        return args
      }
    })
  })
}
