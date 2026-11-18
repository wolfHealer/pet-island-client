import { request, getApiBase } from './request'
import type { AIChatResult, AIImageAnalysisResult, AISessionCreateResult, ApiResponse } from '@/types'
import { ApiCode } from '@/types'
import { getToken } from '@/utils/token'

/** POST /ai/sessions —— pet_id 可空 */
export function createChatSession(petId?: number, title = '健康咨询') {
  return request<AISessionCreateResult>({
    url: '/ai/sessions',
    method: 'POST',
    data: {
      pet_id: petId ?? null,
      title
    }
  })
}

/** POST /ai/chat —— { session_id, message } → { answer } */
export function sendChat(data: { sessionId: number; message: string }) {
  return request<AIChatResult>({
    url: '/ai/chat',
    method: 'POST',
    data: {
      session_id: data.sessionId,
      message: data.message
    },
    showLoading: true
  })
}

/** POST /ai/image-analysis —— multipart: image + 可选 pet_id */
export function analyzeImage(filePath: string, petId?: number) {
  const token = getToken()
  const formData: Record<string, string> = {}
  if (petId != null) formData.pet_id = String(petId)

  return new Promise<AIImageAnalysisResult>((resolve, reject) => {
    uni.uploadFile({
      url: `${getApiBase()}/ai/image-analysis`,
      filePath,
      name: 'image',
      formData,
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success: (res) => {
        try {
          const body = JSON.parse(res.data) as ApiResponse<AIImageAnalysisResult>
          if (body.code === ApiCode.OK) {
            resolve(body.data)
          } else {
            uni.showToast({ title: body.message || '分析失败', icon: 'none' })
            reject(body)
          }
        } catch (e) {
          reject(e)
        }
      },
      fail: reject
    })
  })
}
