import { Card, Empty } from 'antd'

/** 回收站占位：后续接入已删除笔记列表与恢复功能 */
export default function RecycleBin() {
  return (
    <Card title="回收站" bordered={false}>
      <Empty description="回收站建设中，删除的笔记稍后可在这里找回" />
    </Card>
  )
}
