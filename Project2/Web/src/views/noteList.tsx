import { Card, Dropdown, Tag } from "antd"
import { useState } from "react"
import type { NoteItem } from "../types/note"
import { EditOutlined, StarOutlined, DeleteOutlined, MenuOutlined } from "@ant-design/icons"

const dropdownMenus = [
    { key: 1, icon: <EditOutlined />, label: '编辑' },
    { key: 2, icon: <StarOutlined />, label: '收藏' },
    { key: 3, icon: <DeleteOutlined />, label: '删除', danger: true },
]

// 标签配色（与整体蓝紫色调一致），未登记的标签走哈希兜底
const TAG_COLORS: Record<string, string> = {
    前端: 'geekblue',
    技术: 'blue',
    AI: 'magenta',
}
const FALLBACK_COLORS = ['cyan', 'purple', 'volcano', 'gold', 'green']
const tagColor = (tag: string) =>
    TAG_COLORS[tag] ?? FALLBACK_COLORS[tag.charCodeAt(0) % FALLBACK_COLORS.length]

const NoteCard: React.FC<{ data: NoteItem }> = ({ data }) => {
    return (
        <Card
            size="small"
            className="note-card cursor-pointer rounded-2xl shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
        >
            {/* 标题行：左标题 + 右操作菜单 */}
            <div className="flex items-center justify-between gap-2">
                <span className="text-base font-semibold text-gray-900 truncate">
                    {data.name}
                </span>
                <Dropdown menu={{ items: dropdownMenus }} placement="bottom">
                    <span className="flex w-6 h-6 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:text-gray-700 hover:bg-gray-100 cursor-pointer">
                        <MenuOutlined />
                    </span>
                </Dropdown>
            </div>

            {/* 摘要：固定 3 行高度，超出省略，保证卡片等高 */}
            <div className="mt-2 min-h-15 text-sm text-gray-500 line-clamp-3">
                {data.description}
            </div>

            {/* 标签 */}
            <div className="mt-2 flex flex-wrap gap-1.5">
                {data.tags.map(tag => (
                    <Tag key={tag} variant="outlined" className="!m-0" color={tagColor(tag)}>
                        {tag}
                    </Tag>
                ))}
            </div>

            {/* 页脚：作者 / 更新时间 */}
            <div className="mt-3 flex items-center justify-between border-t border-t-dashed border-gray-200 pt-3 text-xs text-gray-400">
                <span className="flex items-center gap-1">✍️ {data.author}</span>
                <span>🕘 {data.updateTime}</span>
            </div>
        </Card>
    )
}


const NoteList: React.FC = () => {

    // 接入 GET /api/notes 后改为 const [notelist, setNotList] = useState(...) 并异步加载
    const [notelist] = useState<Array<NoteItem>>([
        {
            id: '1',
            name: '测试笔记',
            type: '1',
            description: '这是一段描述文字',
            tags: ['前端', 'AI'],
            status: 1,
            author: '张三',
            updateUser: '张三',
            createTime: '2016-11-20 10:50:11',
            updateTime: '2023-11-20 10:50:11',
        }
    ])

    const count = notelist.length

    return (
        <div className="mx-auto max-w-5xl px-6 py-8 text-left">
            {/* 页头 */}
            <div className="mb-5 flex items-baseline gap-2">
                <h1 className="m-0 text-xl font-bold text-gray-900">全部笔记</h1>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-500">
                    {count} 篇
                </span>
            </div>

            {/* 卡片网格：窄屏 1 列，中屏 2 列，宽屏 3 列 */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {notelist.map(item => (
                    <NoteCard data={item} key={item.id} />
                ))}
            </div>
        </div>
    )
}

export default NoteList
