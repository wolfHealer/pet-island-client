/// <reference types="@dcloudio/types" />
/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface ImportMetaEnv {
  readonly VITE_API_BASE: string
  readonly VITE_APP_ENV: string
  readonly VITE_APP_NAME: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module 'uview-plus'

/** 支付宝小程序全局 */
declare const my: {
  getAuthCode: (options: {
    scopes: string
    success: (res: { authCode: string }) => void
    fail: (err: unknown) => void
  }) => void
}
