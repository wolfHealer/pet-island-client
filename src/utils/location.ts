import type { Coordinates } from '@/types/party'

export function getCurrentLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    uni.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,
      highAccuracyExpireTime: 5000,
      success: (res) => {
        resolve({
          latitude: res.latitude,
          longitude: res.longitude
        })
      },
      fail: (error) => {
        uni.showToast({
          title: '请开启定位权限后重试',
          icon: 'none'
        })
        reject(error)
      }
    })
  })
}

export function formatDistance(distance?: number): string {
  if (distance == null) return ''
  if (distance < 1000) return `${Math.round(distance)}m`
  return `${(distance / 1000).toFixed(1)}km`
}
