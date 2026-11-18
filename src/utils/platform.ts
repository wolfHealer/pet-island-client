/**
 * 多端 OAuth 差异处理
 * 微信：uni.login / wx.login
 * 支付宝：my.getAuthCode
 * APP：plus.oauth
 */

export type OAuthPlatform = 'wechat' | 'alipay' | 'apple'

export interface OAuthResult {
  provider: OAuthPlatform
  code: string
}

/** 判断当前运行平台 */
export function getPlatform(): 'mp-weixin' | 'mp-alipay' | 'app' | 'h5' | 'unknown' {
  // #ifdef MP-WEIXIN
  return 'mp-weixin'
  // #endif
  // #ifdef MP-ALIPAY
  return 'mp-alipay'
  // #endif
  // #ifdef APP-PLUS
  return 'app'
  // #endif
  // #ifdef H5
  return 'h5'
  // #endif
  return 'unknown'
}

/** 微信登录获取 code */
export function wechatLogin(): Promise<OAuthResult> {
  return new Promise((resolve, reject) => {
    uni.login({
      provider: 'weixin',
      success: (res: UniApp.LoginRes) => {
        if (res.code) {
          resolve({ provider: 'wechat', code: res.code })
        } else {
          reject(new Error('微信登录失败：未获取到 code'))
        }
      },
      fail: (err: unknown) => reject(err)
    })
  })
}

/** 支付宝登录获取 authCode */
export function alipayLogin(): Promise<OAuthResult> {
  return new Promise((resolve, reject) => {
    // #ifdef MP-ALIPAY
    my.getAuthCode({
      scopes: 'auth_user',
      success: (res: { authCode: string }) => {
        resolve({ provider: 'alipay', code: res.authCode })
      },
      fail: (err: unknown) => reject(err)
    })
    // #endif
    // #ifndef MP-ALIPAY
    uni.login({
      provider: 'alipay',
      success: (res: UniApp.LoginRes) => {
        if (res.code) {
          resolve({ provider: 'alipay', code: res.code })
        } else {
          reject(new Error('支付宝登录失败'))
        }
      },
      fail: (err: unknown) => reject(err)
    } as unknown as UniApp.LoginOptions)
    // #endif
  })
}

/** Apple 登录（仅 iOS APP） */
export function appleLogin(): Promise<OAuthResult> {
  return new Promise((resolve, reject) => {
    // #ifdef APP-PLUS
    uni.login({
      provider: 'apple',
      success: (res) => {
        const code = (res as UniApp.LoginRes & { appleInfo?: { identityToken?: string } })
          .appleInfo?.identityToken || res.code
        if (code) {
          resolve({ provider: 'apple', code })
        } else {
          reject(new Error('Apple 登录失败'))
        }
      },
      fail: (err) => reject(err)
    })
    // #endif
    // #ifndef APP-PLUS
    reject(new Error('当前平台不支持 Apple 登录'))
    // #endif
  })
}

/**
 * 按平台发起第三方登录。
 * 后端当前 OAuth 为 Mock（provider + code 生成 openid）；
 * H5 无法拿真实微信 code，开发环境直接用 mock code 联调。
 */
export async function oauthLogin(provider: OAuthPlatform): Promise<OAuthResult> {
  const runtime = getPlatform()
  if (runtime === 'h5') {
    return {
      provider,
      code: `mock_${provider}_${Date.now()}`
    }
  }

  switch (provider) {
    case 'wechat':
      return wechatLogin()
    case 'alipay':
      return alipayLogin()
    case 'apple':
      return appleLogin()
    default:
      throw new Error(`不支持的登录方式: ${provider}`)
  }
}

/** 映射到后端设备 platform：ios | android | wechat */
export function mapDevicePlatform(): 'ios' | 'android' | 'wechat' {
  const p = getPlatform()
  if (p === 'mp-weixin') return 'wechat'
  if (p === 'app') {
    try {
      const info = uni.getSystemInfoSync()
      if ((info.platform || '').toLowerCase() === 'ios') return 'ios'
    } catch {
      // ignore
    }
  }
  return 'android'
}

/** 选择并压缩图片 */
export function chooseAndCompressImage(count = 1): Promise<string[]> {
  return new Promise((resolve, reject) => {
    uni.chooseImage({
      count,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) =>
        resolve(Array.isArray(res.tempFilePaths) ? res.tempFilePaths : [res.tempFilePaths]),
      fail: reject
    })
  })
}

/** 手机号脱敏展示 */
export function maskPhone(phone: string): string {
  if (!phone || phone.length < 7) return phone || ''
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}
