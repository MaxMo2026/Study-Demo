/**
 * 笔记相关类型定义
 * 字段与「项目二」后端笔记实体约定对齐，供列表页 / 编辑页 / 接口层共用。
 */

/** 标签下拉选项（编辑页标签选择器） */
export interface TagOption {
  value: number
  label: string
}

/**
 * 笔记列表项（GET /api/notes 返回的摘要信息）
 * 用于笔记列表卡片展示，不含 Markdown 正文。
 */
export interface NoteItem {
  /** 笔记 ID */
  id: string
  /** 笔记标题 */
  name: string
  /** 笔记类型 */
  type: string
  /** 摘要描述（列表页展示） */
  description: string
  /** 标签名列表 */
  tags: string[]
  /** 状态（如：1 正常 / 0 回收站） */
  status: number
  /** 创建者 */
  author: string
  /** 最后更新人 */
  updateUser: string
  /** 创建时间 */
  createTime: string
  /** 更新时间 */
  updateTime: string
}

/**
 * 笔记详情 / 编辑态（含 Markdown 正文）
 * 编辑页使用：id 在新建笔记时可为空，其余元信息在加载详情后回填。
 */
export interface NoteInfo {
  /** 笔记 ID（新建笔记时尚未生成） */
  id?: string
  /** 笔记标题 */
  name: string
  /** Markdown 正文（bytemd 编辑器内容） */
  value: string
  /** 笔记类型 */
  type?: string
  /** 摘要描述 */
  description?: string
  /** 标签名列表 */
  tags?: string[]
  /** 状态 */
  status?: number
  /** 创建者 */
  author?: string
  /** 最后更新人 */
  updateUser?: string
  /** 创建时间 */
  createTime?: string
  /** 更新时间 */
  updateTime?: string
}
