/**
 * 笔记相关类型定义
 * 字段与「项目二」后端笔记接口契约对齐，供列表页 / 编辑页 / 接口层共用。
 */

/** 后端原始返回字段（snake_case），仅 API 层使用 */
export interface RawNote {
  id: number
  name: string
  description?: string | null
  content?: string
  author?: string
  update_user?: string
  deleted?: boolean | null
  create_time?: string
  update_time?: string
  /** 后端已统一为标签名数组 */
  tags?: Array<string | { name: string }>
}

/** 前端统一使用的笔记数据结构（camelCase） */
export interface NoteRecord {
  /** 笔记 ID */
  id: number
  /** 笔记标题 */
  name: string
  /** 摘要描述（列表页展示） */
  description: string
  /** Markdown 正文 */
  content: string
  /** 标签名列表 */
  tags: string[]
  /** 创建者 */
  author: string
  /** 最后更新人 */
  updateUser: string
  /** 是否已进入回收站 */
  deleted?: boolean
  /** 创建时间 */
  createTime?: string
  /** 更新时间 */
  updateTime?: string
}

/** 列表查询参数：tags 为标签名数组，由 API 层转成逗号分隔字符串 */
export interface NoteListParams {
  key_word?: string
  tags?: string[]
  page_size?: number
  page_number?: number
}

/** 创建 / 更新笔记的请求体 */
export interface NotePayload {
  name: string
  description?: string
  content?: string
  tags?: string[]
}

/**
 * 编辑页状态（含 Markdown 正文）
 * id 在新建笔记时为空，其余元信息在加载详情后回填。
 */
export interface NoteInfo {
  /** 笔记 ID（新建笔记时尚未生成） */
  id?: number
  /** 笔记标题 */
  name: string
  /** Markdown 正文（bytemd 编辑器内容） */
  value: string
  /** 摘要描述 */
  description?: string
  /** 标签名列表 */
  tags?: string[]
}
