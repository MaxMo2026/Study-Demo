import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App, Button, Card, Empty, Space, Spin, Tag } from 'antd'
import { EditOutlined, ReloadOutlined, StarFilled } from '@ant-design/icons'

import { listFavorites, removeFavorite } from '../api/favorite'
import { pickErrorMessage } from '../api/note'
import type { NoteRecord } from '../types/note'

const formatTime = (value?: string) => value?.replace('T', ' ').slice(0, 19) || '-'

const Favorite: React.FC = () => {
    const navigate = useNavigate()
    const { message } = App.useApp()
    const [loading, setLoading] = useState(false)
    const [favorites, setFavorites] = useState<NoteRecord[]>([])
    const [removingId, setRemovingId] = useState<number | null>(null)

    const loadFavorites = useCallback(async () => {
        setLoading(true)
        try {
            const rows = await listFavorites()
            setFavorites(rows)
        } catch (error) {
            message.error(pickErrorMessage(error, '收藏列表加载失败，请稍后重试'))
        } finally {
            setLoading(false)
        }
    }, [message])

    useEffect(() => {
        void loadFavorites()
    }, [loadFavorites])

    const cancelFavorite = async (note: NoteRecord) => {
        setRemovingId(note.id)
        try {
            await removeFavorite(note.id)
            setFavorites(prev => prev.filter(item => item.id !== note.id))
            message.success('已取消收藏')
        } catch (error) {
            message.error(pickErrorMessage(error, '取消收藏失败，请稍后重试'))
        } finally {
            setRemovingId(null)
        }
    }

    const count = favorites.length

    return (
        <div className="mx-auto max-w-5xl px-6 py-8 text-left">
            {/* 页头：标题 + 刷新 */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                    <h1 className="m-0 text-xl font-bold text-gray-900">我的收藏</h1>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-600">
                        {count} 篇
                    </span>
                </div>
                <Button icon={<ReloadOutlined />} onClick={() => void loadFavorites()}>
                    刷新
                </Button>
            </div>

            {loading ? (
                <div className="flex min-h-40 items-center justify-center">
                    <Spin />
                </div>
            ) : count === 0 ? (
                <Empty description="还没有收藏笔记，在笔记卡片菜单里可以收藏" />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {favorites.map(item => (
                        <Card
                            key={item.id}
                            size="small"
                            className="rounded-2xl shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                            title={
                                <span className="flex items-center gap-2 truncate">
                                    <StarFilled className="shrink-0 text-sm text-amber-500" />
                                    <span className="truncate">{item.name}</span>
                                </span>
                            }
                            extra={
                                <Space size={0}>
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<EditOutlined />}
                                        onClick={() => navigate(`/noteEditor?id=${item.id}`)}
                                    />
                                    <Button
                                        type="text"
                                        size="small"
                                        danger
                                        loading={removingId === item.id}
                                        onClick={() => void cancelFavorite(item)}
                                    >
                                        取消收藏
                                    </Button>
                                </Space>
                            }
                        >
                            <div className="min-h-15 text-sm text-gray-500 line-clamp-3">
                                {item.description || '暂无摘要'}
                            </div>

                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {item.tags.length > 0 ? (
                                    item.tags.map(tag => (
                                        <Tag key={tag} variant="outlined" className="!m-0">
                                            {tag}
                                        </Tag>
                                    ))
                                ) : (
                                    <span className="text-xs text-gray-300">暂无标签</span>
                                )}
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-t-dashed border-gray-200 pt-3 text-xs text-gray-400">
                                <span className="flex items-center gap-1">
                                    ✍️ {item.author || '未知'}
                                </span>
                                <span>🕘 {formatTime(item.updateTime || item.createTime)}</span>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}

export default Favorite
