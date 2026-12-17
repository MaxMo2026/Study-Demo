import { LeftOutlined } from "@ant-design/icons"
import { Input, Select } from "antd"
import { useState } from "react"
import type { NoteInfo } from "../types/note"
import gfm from '@bytemd/plugin-gfm'
import { Editor, Viewer } from '@bytemd/react'

import 'bytemd/dist/index.css'


const NoteEditor: React.FC = () => {
    const [noteInfo, setNoteInfo] = useState<NoteInfo>({} as NoteInfo)

    const [tagList] = useState([
        { value: 1, label: '生活' },
        { value: 2, label: '学习' },
        { value: 3, label: '娱乐' },
    ])

    const plugins = [
        gfm(),
        // Add more plugins here
    ]

    const onTagChange = (value: { value: number, label: string }) => {
        console.log(value)
    }

    return (
        <div className="mx-auto flex h-screen min-h-[560px] max-w-6xl flex-col px-6 py-8">
            {/* 顶部栏：返回 + 标题（无边框大字号，视觉上是文档标题而非表单） */}
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <span className="flex w-8 h-8 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:text-gray-700 hover:bg-gray-100 cursor-pointer">
                    <LeftOutlined />
                </span>
                <Input
                    variant="borderless"
                    className="!text-xl !font-semibold"
                    placeholder="输入笔记标题..."
                    value={noteInfo.name}
                    onChange={(e) => setNoteInfo({ ...noteInfo, name: e.target.value })}
                />
            </div>

            {/* 标签行 */}
            <div className="mt-4 flex items-center gap-3">
                <span className="shrink-0 text-sm text-gray-400">标签</span>
                <Select
                    mode="tags"
                    options={tagList}
                    onChange={onTagChange}
                    placeholder="输入可添加标签.."
                    className="!w-md max-w-full"
                />
            </div>

            {/* 编辑区：左编辑器自适应，右预览卡固定宽（窄屏隐藏），两栏同高、各自内部滚动 */}
            <div className="note-editor-area mt-4 flex min-h-0 flex-1 items-stretch gap-4">
                <div
                    className={[
                        'flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm',
                        // @bytemd/react 外层会多包一层 div，需一并设为 flex 才能把高度传下去
                        '[&>div]:flex [&>div]:min-h-0 [&>div]:min-w-0 [&>div]:flex-1 [&>div]:flex-col',
                        // bytemd 内部布局改造：撑满容器高度，隐藏工具栏与内置预览，只保留编辑区
                        '[&_.bytemd]:flex [&_.bytemd]:!h-auto [&_.bytemd]:min-h-0 [&_.bytemd]:min-w-0 [&_.bytemd]:flex-1 [&_.bytemd]:flex-col [&_.bytemd]:!border-0',
                        '[&_.bytemd-toolbar]:hidden',
                        '[&_.bytemd-body]:!h-auto [&_.bytemd-body]:min-h-0 [&_.bytemd-body]:flex-1',
                        '[&_.bytemd-editor]:!w-full',
                        '[&_.bytemd-status]:shrink-0',
                    ].join(' ')}
                >
                    <Editor
                        mode="tab"
                        value={noteInfo.value}
                        plugins={plugins}
                        onChange={(v) => {
                            setNoteInfo({ ...noteInfo, value: v })
                        }}
                    />
                </div>
                <div className="note-viewer-card hidden w-90 shrink-0 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:block">
                    <Viewer value={noteInfo.value} />
                </div>
            </div>
        </div>
    )
}

export default NoteEditor
