import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Button, Card, Dropdown, Empty, Input, Select, Spin, Tag } from 'antd'
import {
    DeleteOutlined,
    EditOutlined,
    MenuOutlined,
    PlusOutlined,
    ReloadOutlined,
    StarFilled,
    StarOutlined,
} from '@ant-design/icons'

import { addFavorite, listFavorites, removeFavorite } from '../api/favorite'
import { deleteNote, listNotes, pickErrorMessage } from '../api/note'
import type { NoteRecord } from '../types/note'

// 标签配色（与整体蓝紫色调一致），未登记的标签走哈希兜底
const TAG_COLORS: Record<string, string> = {
    前端: 'geekblue',
    技术: 'blue',
    AI: 'magenta',
}
const FALLBACK_COLORS = ['cyan', 'purple', 'volcano', 'gold', 'green']
const tagColor = (tag: string) =>
    TAG_COLORS[tag] ?? FALLBACK_COLORS[tag.charCodeAt(0) % FALLBACK_COLORS.length]

const formatTime = (value?: string) => value?.replace('T', ' ').slice(0, 19) || '-'

interface NoteCardProps {
    data: NoteRecord
    isFavorite: boolean
    onEdit: (note: NoteRecord) => void
    onDelete: (note: NoteRecord) => void
    onToggleFavorite: (note: NoteRecord) => void
}

const NoteCard: React.FC<NoteCardProps> = ({ data, isFavorite, onEdit, onDelete, onToggleFavorite }) => {
    const dropdownMenus = [
        { key: 'edit', icon: <EditOutlined />, label: '编辑' },
        {
            key: 'favorite',
            icon: isFavorite ? <StarFilled /> : <StarOutlined />,
            label: isFavorite ? '取消收藏' : '收藏',
        },
        { key: 'delete', icon: <DeleteOutlined />, label: '删除', danger: true },
    ]

    return (
        <Card
            size="small"
            className="note-card cursor-pointer rounded-2xl shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
            onClick={() => onEdit(data)}
        >
            {/* 标题行：左标题 + 右操作菜单 */}
            <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                    <span className="text-base font-semibold text-gray-900 truncate">
                        {data.name}
                    </span>
                    {isFavorite && (
                        <StarFilled className="shrink-0 text-sm text-amber-500" />
                    )}
                </span>
                <Dropdown
                    menu={{
                        items: dropdownMenus,
                        onClick: ({ domEvent, key }) => {
                            // 阻止冒泡，避免触发卡片本身的进入编辑逻辑
                            domEvent.stopPropagation()
                            if (key === 'edit') onEdit(data)
                            if (key === 'favorite') onToggleFavorite(data)
                            if (key === 'delete') onDelete(data)
                        },
                    }}
                    placement="bottom"
                >
                    <span
                        className="flex w-6 h-6 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <MenuOutlined />
                    </span>
                </Dropdown>
            </div>

            {/* 摘要：固定 3 行高度，超出省略，保证卡片等高 */}
            <div className="mt-2 min-h-15 text-sm text-gray-500 line-clamp-3">
                {data.description || '暂无摘要'}
            </div>

            {/* 标签 */}
            <div className="mt-2 flex flex-wrap gap-1.5">
                {data.tags.length > 0 ? (
                    data.tags.map(tag => (
                        <Tag key={tag} variant="outlined" className="!m-0" color={tagColor(tag)}>
                            {tag}
                        </Tag>
                    ))
                ) : (
                    <span className="text-xs text-gray-300">暂无标签</span>
                )}
            </div>

            {/* 页脚：作者 / 更新时间 */}
            <div className="mt-3 flex items-center justify-between border-t border-t-dashed border-gray-200 pt-3 text-xs text-gray-400">
                <span className="flex items-center gap-1">✍️ {data.author || '未知'}</span>
                <span>🕘 {formatTime(data.updateTime || data.createTime)}</span>
            </div>
        </Card>
    )
}

const NoteList: React.FC = () => {
    const navigate = useNavigate()
    const { message, modal } = App.useApp()
    const [loading, setLoading] = useState(false)
    const [notelist, setNotelist] = useState<NoteRecord[]>([])
    const [favoriteIds, setFavoriteIds] = useState<number[]>([])
    const [keyword, setKeyword] = useState('')
    const [appliedKeyword, setAppliedKeyword] = useState('')
    const [filterTags, setFilterTags] = useState<string[]>([])

    const loadNotes = useCallback(async () => {
        setLoading(true)
        try {
            // 一次刷新同时拿笔记列表和收藏集合，用于卡片上的收藏状态显示
            const [rows, favoriteRows] = await Promise.all([
                listNotes({
                    key_word: appliedKeyword.trim() || undefined,
                    tags: filterTags.length > 0 ? filterTags : undefined,
                    page_size: 10,
                    page_number: 1,
                }),
                listFavorites(),
            ])
            setNotelist(rows)
            setFavoriteIds(favoriteRows.map(item => item.id))
        } catch (error) {
            message.error(pickErrorMessage(error, '笔记列表加载失败，请稍后重试'))
        } finally {
            setLoading(false)
        }
    }, [appliedKeyword, filterTags, message])

    useEffect(() => {
        void loadNotes()
    }, [loadNotes])

    const enterEditor = (note?: NoteRecord) => {
        navigate(note ? `/noteEditor?id=${note.id}` : '/noteEditor')
    }

    const toggleFavorite = async (note: NoteRecord) => {
        const isFavorite = favoriteIds.includes(note.id)
        try {
            if (isFavorite) {
                await removeFavorite(note.id)
                setFavoriteIds(prev => prev.filter(id => id !== note.id))
                message.success('已取消收藏')
            } else {
                await addFavorite(note.id)
                setFavoriteIds(prev => [...prev, note.id])
                message.success('收藏成功')
            }
        } catch (error) {
            message.error(pickErrorMessage(error, isFavorite ? '取消收藏失败，请稍后重试' : '收藏失败，请稍后重试'))
        }
    }

    const confirmDelete = (note: NoteRecord) => {
        modal.confirm({
            title: '确认删除这篇笔记吗？',
            content: `《${note.name}》会进入回收站，后续可找回。`,
            okText: '删除',
            okType: 'danger',
            cancelText: '取消',
            onOk: async () => {
                try {
                    await deleteNote(note.id)
                    message.success('删除成功')
                    await loadNotes()
                } catch (error) {
                    message.error(pickErrorMessage(error, '删除失败，请稍后重试'))
                }
            },
        })
    }

    const count = notelist.length

    return (
        <div className="mx-auto max-w-5xl px-6 py-8 text-left">
            {/* 页头：标题 + 新建按钮 */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                    <h1 className="m-0 text-xl font-bold text-gray-900">全部笔记</h1>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-500">
                        {count} 篇
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Button icon={<ReloadOutlined />} onClick={() => void loadNotes()}>
                        刷新
                    </Button>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => enterEditor()}>
                        新建笔记
                    </Button>
                </div>
            </div>

            {/* 基础筛选：关键词 + 标签 */}
            <div className="mb-5 flex flex-wrap gap-3">
                <Input.Search
                    allowClear
                    placeholder="按标题搜索笔记"
                    className="max-w-xs min-w-50"
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    onSearch={() => setAppliedKeyword(keyword.trim())}
                />
                <Select
                    mode="tags"
                    allowClear
                    placeholder="按标签筛选，可输入多个"
                    className="max-w-xs min-w-50"
                    value={filterTags}
                    onChange={setFilterTags}
                    tokenSeparators={[',', '，']}
                    options={[]}
                />
            </div>

            {/* 卡片网格：窄屏 1 列，中屏 2 列，宽屏 3 列 */}
            {loading ? (
                <div className="flex min-h-40 items-center justify-center">
                    <Spin />
                </div>
            ) : count === 0 ? (
                <Empty description="还没有笔记，点击右上角新建第一篇吧" />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {notelist.map(item => (
                        <NoteCard
                            data={item}
                            key={item.id}
                            isFavorite={favoriteIds.includes(item.id)}
                            onEdit={enterEditor}
                            onDelete={confirmDelete}
                            onToggleFavorite={toggleFavorite}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

export default NoteList
