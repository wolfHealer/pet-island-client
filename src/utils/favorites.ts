/** 本地收藏（后端暂无收藏列表接口，仅有 POST favorite） */
import { getStorage, setStorage } from '@/utils/storage'
import type { Article } from '@/types'

const FAVORITES_KEY = 'article_favorites'

export type FavoriteItem = Pick<Article, 'id' | 'title' | 'cover' | 'category'> & {
  favorited_at: string
}

export function getFavoriteList(): FavoriteItem[] {
  return getStorage<FavoriteItem[]>(FAVORITES_KEY, []) || []
}

export function isFavorited(articleId: number): boolean {
  return getFavoriteList().some((item) => item.id === articleId)
}

export function addFavorite(article: Pick<Article, 'id' | 'title' | 'cover' | 'category'>) {
  const list = getFavoriteList().filter((item) => item.id !== article.id)
  list.unshift({
    id: article.id,
    title: article.title,
    cover: article.cover ?? null,
    category: article.category ?? null,
    favorited_at: new Date().toISOString()
  })
  setStorage(FAVORITES_KEY, list)
}

export function removeFavorite(articleId: number) {
  setStorage(
    FAVORITES_KEY,
    getFavoriteList().filter((item) => item.id !== articleId)
  )
}
