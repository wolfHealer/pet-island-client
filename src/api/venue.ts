import { request } from './request'
import type {
  VenueDetail,
  VenueRecommendQuery,
  VenueRecommendResult,
  VenueReportPayload,
  VenueReportResult,
  VenueReviewPayload
} from '@/types/venue'

export function getRecommendedVenues(params: VenueRecommendQuery) {
  return request<VenueRecommendResult>({
    url: '/venues/recommend',
    method: 'GET',
    data: {
      latitude: params.latitude,
      longitude: params.longitude,
      pet_type: params.pet_type,
      category: params.category,
      radius: params.radius ?? 5000,
      sort: params.sort ?? 'recommend',
      page: params.page ?? 1,
      page_size: params.page_size ?? 10
    }
  })
}

export function getVenueDetail(venueId: number) {
  return request<VenueDetail>({
    url: `/venues/${venueId}`,
    method: 'GET'
  })
}

export function addVenueReview(venueId: number, data: VenueReviewPayload) {
  return request<{ id: number }>({
    url: `/venues/${venueId}/reviews`,
    method: 'POST',
    data
  })
}

export function reportVenue(data: VenueReportPayload) {
  return request<VenueReportResult>({
    url: '/venues/report',
    method: 'POST',
    data
  })
}
