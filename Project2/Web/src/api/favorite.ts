import request from './request'
import { normalizeNote } from './note'
import type { NoteRecord, RawNote } from '../types/note'

/** 常规操作接口的统一响应结构 */
interface ApiResult {
  code: number
  message?: string
}

/** 收藏列表接口的响应结构 */
interface FavoriteListResponse {
  message?: string
  data: RawNote[]
}

/** 查询当前登录用户收藏的笔记，按收藏时间倒序 */
export async function listFavorites(
  page_size = 100,
  page_number = 1,
): Promise<NoteRecord[]> {
  const { data } = await request.get<FavoriteListResponse>('/favorite/list', {
    params: { page_size, page_number },
  })
  return (data.data ?? []).map(normalizeNote)
}

/** 收藏笔记（后端幂等：重复收藏也返回成功） */
export async function addFavorite(id: number): Promise<ApiResult> {
  const { data } = await request.post<ApiResult>(`/favorite/add/${id}`)
  return data
}

/** 取消收藏（后端幂等：未收藏也返回成功） */
export async function removeFavorite(id: number): Promise<ApiResult> {
  const { data } = await request.delete<ApiResult>(`/favorite/remove/${id}`)
  return data
}
