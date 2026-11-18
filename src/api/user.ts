import { request, uploadFile } from './request'
import type {
  BoundAccount,
  DeviceInfo,
  DevicePayload,
  OAuthProvider,
  UploadResult,
  UserInfo
} from '@/types'

/** GET /users/me */
export function getProfile() {
  return request<UserInfo>({
    url: '/users/me',
    method: 'GET'
  })
}

/** PUT /users/me —— 字段均可选 */
export function updateProfile(data: Partial<Pick<UserInfo, 'nickname' | 'avatar' | 'gender'>>) {
  return request<UserInfo>({
    url: '/users/me',
    method: 'PUT',
    data
  })
}

/** POST /users/avatar —— multipart 仅 file，同时写入用户头像 */
export function uploadAvatar(filePath: string) {
  return uploadFile(filePath, {
    url: '/users/avatar',
    name: 'file',
    type: false
  })
}

/** GET /users/accounts —— 已绑定列表；短信账号返回 [] */
export function getBoundAccounts() {
  return request<BoundAccount[]>({
    url: '/users/accounts',
    method: 'GET'
  })
}

/** POST /users/accounts/bind —— 覆盖当前 openid；已被他人绑定则报错 */
export function bindAccount(data: { provider: OAuthProvider; code: string }) {
  return request<null>({
    url: '/users/accounts/bind',
    method: 'POST',
    data
  })
}

/** POST /users/devices */
export function registerDevice(data: DevicePayload) {
  return request<DeviceInfo>({
    url: '/users/devices',
    method: 'POST',
    data,
    showError: false
  })
}

/** GET /users/devices */
export function listDevices() {
  return request<DeviceInfo[]>({
    url: '/users/devices',
    method: 'GET'
  })
}

/** DELETE /users/devices/{id} —— 路径参数是设备表主键 id，不是 device_id 字符串 */
export function deleteDevice(id: number) {
  return request<null>({
    url: `/users/devices/${id}`,
    method: 'DELETE'
  })
}

export type { UploadResult }
