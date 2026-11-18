/** uniStorage 封装 */

export function setStorage<T>(key: string, value: T) {
  try {
    uni.setStorageSync(key, value)
  } catch (e) {
    console.error('[storage] set failed:', key, e)
  }
}

export function getStorage<T>(key: string, defaultValue?: T): T | undefined {
  try {
    const value = uni.getStorageSync(key)
    if (value === '' || value === undefined || value === null) {
      return defaultValue
    }
    return value as T
  } catch (e) {
    console.error('[storage] get failed:', key, e)
    return defaultValue
  }
}

export function removeStorage(key: string) {
  try {
    uni.removeStorageSync(key)
  } catch (e) {
    console.error('[storage] remove failed:', key, e)
  }
}

export function clearStorage() {
  try {
    uni.clearStorageSync()
  } catch (e) {
    console.error('[storage] clear failed:', e)
  }
}

/** 带过期时间的缓存 */
export function setCache<T>(key: string, value: T, ttlMs: number) {
  setStorage(key, {
    data: value,
    expireAt: Date.now() + ttlMs
  })
}

export function getCache<T>(key: string): T | undefined {
  const cached = getStorage<{ data: T; expireAt: number }>(key)
  if (!cached) return undefined
  if (Date.now() > cached.expireAt) {
    removeStorage(key)
    return undefined
  }
  return cached.data
}
