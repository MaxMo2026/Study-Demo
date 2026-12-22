import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { App, Button, Input, Select } from 'antd'
import { LeftOutlined, SaveOutlined } from '@ant-design/icons'
import gfm from '@bytemd/plugin-gfm'
import { Editor, Viewer } from '@bytemd/react'

import 'bytemd/dist/index.css'

import { createNote, getNoteDetail, pickErrorMessage, updateNote } from '../api/note'
import type { NoteInfo } from '../types/note'

const plugins = [
    gfm(),
    // Add more plugins here
]

const NoteEditor: React.FC = () => {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const { message } = App.useApp()

    // URL 中的 id 是编辑态；没有 id 则进入新建态
    const rawId = searchParams.get('id')
    const noteId = rawId && Number.isInteger(Number(rawId)) ? Number(rawId) : undefined
    const isEditing = typeof noteId === 'number'

    const [noteInfo, setNoteInfo] = useState<NoteInfo>({
        name: '',
        value: '',
        description: '',
        tags: [],
    })
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)

    const loadNote = useCallback(async () => {
        if (!noteId) {
            setNoteInfo({ name: '', value: '', description: '', tags: [] })
            return
        }
        setLoading(true)
        try {
            const row = await getNoteDetail(noteId)
            setNoteInfo({
                id: row.id,
                name: row.name,
                value: row.content,
                description: row.description,
                tags: row.tags,
            })
        } catch (error) {
            message.error(pickErrorMessage(error, '笔记详情加载失败'))
            navigate('/noteList', { replace: true })
        } finally {
            setLoading(false)
        }
    }, [message, navigate, noteId])

    useEffect(() => {
        void loadNote()
    }, [loadNote])

    const onTagChange = (value: string[]) => {
        setNoteInfo((prev) => ({ ...prev, tags: value }))
    }

    const saveNote = async () => {
        const name = noteInfo.name.trim()
        if (name.length < 4) {
            message.warning('标题至少 4 个字符')
            return
        }

        const payload = {
            name,
            description: noteInfo.description?.trim() || undefined,
            content: noteInfo.value,
            tags: (noteInfo.tags ?? []).map((tag) => tag.trim()).filter(Boolean),
        }

        setSaving(true)
        try {
            if (isEditing && noteId) {
                await updateNote(noteId, payload)
                message.success('保存成功')
            } else {
                await createNote(payload)
                message.success('创建成功')
            }
            navigate('/noteList')
        } catch (error) {
            message.error(pickErrorMessage(error, '保存失败，请稍后重试'))
        } finally {
            setSaving(false)
        }
    }

    const backToList = () => {
        navigate('/noteList')
    }

    return (
        <div className="mx-auto flex h-screen min-h-[560px] max-w-6xl flex-col px-6 py-8">
            {/* 顶部栏：返回 + 标题 + 保存 */}
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <span
                    className="flex w-8 h-8 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                    onClick={backToList}
                >
                    <LeftOutlined />
                </span>
                <Input
                    variant="borderless"
                    className="!text-xl !font-semibold"
                    placeholder="输入笔记标题..."
                    value={noteInfo.name}
                    disabled={loading}
                    onChange={(e) => setNoteInfo({ ...noteInfo, name: e.target.value })}
                />
                <Button
                    type="primary"
                    icon={<SaveOutlined />}
                    loading={saving}
                    disabled={loading}
                    onClick={() => void saveNote()}
                >
                    {isEditing ? '保存' : '创建'}
                </Button>
            </div>

            {/* 标签行 */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="shrink-0 text-sm text-gray-400">标签</span>
                <Select
                    mode="tags"
                    allowClear
                    tokenSeparators={[',', '，']}
                    placeholder="输入可添加标签.."
                    className="!w-md max-w-full"
                    value={noteInfo.tags}
                    disabled={loading}
                    onChange={onTagChange}
                    options={[]}
                />
            </div>

            {/* 摘要行：可选字段，列表页会展示 */}
            <div className="mt-3 flex items-start gap-3">
                <span className="shrink-0 pt-1 text-sm text-gray-400">摘要</span>
                <Input.TextArea
                    autoSize={{ minRows: 1, maxRows: 3 }}
                    placeholder="填写摘要（可选）..."
                    className="!w-md max-w-full"
                    value={noteInfo.description}
                    disabled={loading}
                    onChange={(e) => setNoteInfo({ ...noteInfo, description: e.target.value })}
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
                            setNoteInfo((prev) => ({ ...prev, value: v }))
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
