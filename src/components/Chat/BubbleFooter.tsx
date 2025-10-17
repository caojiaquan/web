import type { Message } from '@/services-provider/chat'
import { CopyOutlined, DeleteOutlined, SyncOutlined } from '@ant-design/icons'
import { Button, Flex } from 'antd'
import { useMemo } from 'react'

interface BubbleFooterProps {
  message: Message
  onClick?: (buttonName: string, message: Message) => void
}

export default function BubbleFooter({ message, onClick }: BubbleFooterProps) {
  const copyButton = useMemo(
    () => (
      <Button
        type="text"
        shape="circle"
        size="small"
        icon={<CopyOutlined />}
        onClick={() => {
          onClick?.('copy', message)
        }}
      />
    ),
    [onClick, message]
  )

  const refreshButton = useMemo(
    () => (
      <Button
        type="text"
        shape="circle"
        size="small"
        icon={<SyncOutlined />}
        disabled={false} // 暂时禁用状态检查
        onClick={() => {
          onClick?.('refresh', message)
        }}
      />
    ),
    [onClick, message]
  )

  const deleteButton = useMemo(
    () => (
      <Button
        type="text"
        shape="circle"
        size="small"
        icon={<DeleteOutlined />}
        danger
        onClick={() => {
          onClick?.('delete', message)
        }}
      />
    ),
    [onClick, message]
  )

  const finallyButtons: React.ReactNode[] = [copyButton]

  if (message.role === 'assistant') {
    finallyButtons.push(refreshButton)
  }

  // 暂时只显示复制按钮，刷新和删除功能需要服务端支持
  // finallyButtons.push(deleteButton)

  return <Flex>{...finallyButtons}</Flex>
}
