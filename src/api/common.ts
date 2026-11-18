import { request } from './request'
import type {
  Article,
  Doctor,
  Hospital,
  NotificationItem,
  PageQuery,
  PageResult,
  Post
} from '@/types'

/** GET /articles */
export function getArticles(params?: PageQuery) {
  return request<PageResult<Article>>({
    url: '/articles',
    method: 'GET',
    data: {
      page: params?.page ?? 1,
      size: params?.size ?? 20
    },
    needAuth: false
  })
}

/** GET /articles/{id} */
export function getArticleDetail(id: number) {
  return request<Article>({
    url: `/articles/${id}`,
    method: 'GET',
    needAuth: false
  })
}

/** POST /articles/{id}/favorite */
export function favoriteArticle(id: number) {
  return request<null>({
    url: `/articles/${id}/favorite`,
    method: 'POST'
  })
}

/** GET /hospitals */
export function getHospitals(params?: PageQuery & { keyword?: string; city?: string }) {
  return request<PageResult<Hospital>>({
    url: '/hospitals',
    method: 'GET',
    data: {
      page: params?.page ?? 1,
      size: params?.size ?? 20,
      keyword: params?.keyword,
      city: params?.city
    },
    needAuth: false
  })
}

/** GET /hospitals/{id} */
export function getHospitalDetail(id: number) {
  return request<Hospital>({
    url: `/hospitals/${id}`,
    method: 'GET',
    needAuth: false
  })
}

/** GET /doctors */
export function getDoctors(params?: PageQuery) {
  return request<PageResult<Doctor>>({
    url: '/doctors',
    method: 'GET',
    data: {
      page: params?.page ?? 1,
      size: params?.size ?? 20
    },
    needAuth: false
  })
}

/** GET /posts?category */
export function getPosts(params?: PageQuery & { category?: string }) {
  return request<PageResult<Post>>({
    url: '/posts',
    method: 'GET',
    data: {
      page: params?.page ?? 1,
      size: params?.size ?? 20,
      category: params?.category
    },
    needAuth: false
  })
}

/** GET /posts/{id} */
export function getPostDetail(id: number) {
  return request<Post>({
    url: `/posts/${id}`,
    method: 'GET',
    needAuth: false
  })
}

/** POST /posts —— title 会写入 content 第一行；category 目前不入库 */
export function createPost(data: {
  title: string
  content: string
  category?: string
  images?: string[]
}) {
  return request<{ id: number }>({
    url: '/posts',
    method: 'POST',
    data
  })
}

/** POST /posts/{id}/comments */
export function createComment(postId: number, content: string) {
  return request<{ id: number }>({
    url: `/posts/${postId}/comments`,
    method: 'POST',
    data: { content }
  })
}

/** POST /posts/{id}/like */
export function likePost(postId: number) {
  return request<null>({
    url: `/posts/${postId}/like`,
    method: 'POST'
  })
}

/** DELETE /posts/{id}/like */
export function unlikePost(postId: number) {
  return request<null>({
    url: `/posts/${postId}/like`,
    method: 'DELETE'
  })
}

/** GET /notifications */
export function getNotifications(params?: PageQuery) {
  return request<PageResult<NotificationItem>>({
    url: '/notifications',
    method: 'GET',
    data: {
      page: params?.page ?? 1,
      size: params?.size ?? 20
    }
  })
}

/** PUT /notifications/{id}/read */
export function markNotificationRead(id: number) {
  return request<null>({
    url: `/notifications/${id}/read`,
    method: 'PUT'
  })
}
