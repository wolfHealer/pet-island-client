import { request } from './request'
import type {
  AlbumCommentCreateResult,
  AlbumCommentListResult,
  AlbumLikeResult,
  AlbumListResult,
  AlbumMediaConfirmPayload,
  AlbumMediaConfirmResult,
  AlbumMediaType,
  AlbumUploadToken,
  AlbumUploadTokenPayload
} from '@/types/album'

export function getAlbumUploadToken(partyId: number, data: AlbumUploadTokenPayload) {
  return request<AlbumUploadToken>({
    url: `/parties/${partyId}/album/upload-token`,
    method: 'POST',
    data
  })
}

export function confirmAlbumMedia(partyId: number, data: AlbumMediaConfirmPayload) {
  return request<AlbumMediaConfirmResult>({
    url: `/parties/${partyId}/album/media/confirm`,
    method: 'POST',
    data
  })
}

export function getPartyAlbum(
  partyId: number,
  params?: {
    page?: number
    page_size?: number
    media_type?: AlbumMediaType
    uploader_id?: number
  }
) {
  return request<AlbumListResult>({
    url: `/parties/${partyId}/album`,
    method: 'GET',
    data: {
      page: params?.page ?? 1,
      page_size: params?.page_size ?? 20,
      media_type: params?.media_type,
      uploader_id: params?.uploader_id
    }
  })
}

export function likeAlbumMedia(partyId: number, mediaId: number) {
  return request<AlbumLikeResult>({
    url: `/parties/${partyId}/album/media/${mediaId}/like`,
    method: 'POST'
  })
}

export function unlikeAlbumMedia(partyId: number, mediaId: number) {
  return request<AlbumLikeResult>({
    url: `/parties/${partyId}/album/media/${mediaId}/like`,
    method: 'DELETE'
  })
}

export function deleteAlbumMedia(partyId: number, mediaId: number) {
  return request<null>({
    url: `/parties/${partyId}/album/media/${mediaId}`,
    method: 'DELETE'
  })
}

export function addAlbumComment(partyId: number, mediaId: number, content: string) {
  return request<AlbumCommentCreateResult>({
    url: `/parties/${partyId}/album/media/${mediaId}/comments`,
    method: 'POST',
    data: { content }
  })
}

export function getAlbumComments(partyId: number, mediaId: number) {
  return request<AlbumCommentListResult>({
    url: `/parties/${partyId}/album/media/${mediaId}/comments`,
    method: 'GET'
  })
}

export function deleteAlbumComment(partyId: number, mediaId: number, commentId: number) {
  return request<null>({
    url: `/parties/${partyId}/album/media/${mediaId}/comments/${commentId}`,
    method: 'DELETE'
  })
}
