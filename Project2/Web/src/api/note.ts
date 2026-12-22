import request from './request'
import type { NoteListParams, NotePayload, NoteRecord, RawNote } from '../types/note'

/** 常规操作接口的统一响应结构 */
interface ApiResult {
  code: number
  message?: string
}

/** 把后端返回的 snake_case 字段转换为前端统一使用的 camelCase 结构 */
export function normalizeNote(raw: RawNote): NoteRecord {
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description ?? '',
    content: raw.content ?? '',
    tags: (raw.tags ?? []).map((tag) => (typeof tag === 'string' ? tag : tag.name)),
    author: raw.author ?? '',
    updateUser: raw.update_user ?? '',
    deleted: raw.deleted ?? false,
    createTime: raw.create_time,
    updateTime: raw.update_time,
  }
}

/** FastAPI 校验错误形如 { detail: [{ msg, loc, ... }] }，取第一条 msg 展示 */
export function pickErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string }
    return first?.msg ?? fallback
  }
  return fallback
}

/** 查询笔记列表；未删除笔记由后端过滤 */
export async function listNotes(params: NoteListParams = {}): Promise<NoteRecord[]> {
  const query = {
    key_word: params.key_word?.trim() || undefined,
    tags: params.tags?.filter(Boolean).join(',') || undefined,
    page_size: params.page_size,
    page_number: params.page_number,
  }
  const { data } = await request.get<RawNote[]>('/note/noteList', { params: query })
  return data.map(normalizeNote)
}

/** 查询笔记详情 */
export async function getNoteDetail(id: number): Promise<NoteRecord> {
  const { data } = await request.get<RawNote>(`/note/noteDetail/${id}`)
  return normalizeNote(data)
}

/** 创建笔记，需要登录态 */
export async function createNote(payload: NotePayload): Promise<NoteRecord> {
  const { data } = await request.post<RawNote>('/note/create', payload)
  return normalizeNote(data)
}

/** 更新笔记，需要登录态 */
export async function updateNote(id: number, payload: NotePayload): Promise<ApiResult> {
  const { data } = await request.put<ApiResult>(`/note/updateNote/${id}`, payload)
  return data
}

/** 删除笔记：软删除，笔记进入回收站 */
export async function deleteNote(id: number): Promise<ApiResult> {
  const { data } = await request.delete<ApiResult>(`/note/deleteNote/${id}`)
  return data
}
