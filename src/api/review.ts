import { request } from './request'
import type { PartyReview, ReviewGenerateResult, ReviewSharePlatform, ReviewShareResult } from '@/types/review'

export function generatePartyReview(partyId: number) {
  return request<ReviewGenerateResult>({
    url: `/parties/${partyId}/review/generate`,
    method: 'POST'
  })
}

export function getPartyReview(partyId: number) {
  return request<PartyReview>({
    url: `/parties/${partyId}/review`,
    method: 'GET',
    showError: false
  })
}

export function sharePartyReview(partyId: number, platform: ReviewSharePlatform) {
  return request<ReviewShareResult>({
    url: `/parties/${partyId}/review/share`,
    method: 'POST',
    data: { platform }
  })
}
