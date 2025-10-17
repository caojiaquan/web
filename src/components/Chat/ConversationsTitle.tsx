import type { Conversation } from '@/services-provider/chat'
import { chatService } from '@/services-provider/chat'
import { CheckOutlined, EditOutlined } from '@ant-design/icons'
import { App, Button, Input } from 'antd'
import React from 'react'

interface ConversationsTitleProps {
  conversation?: Conversation | null
}

const ConversationsTitle: React.FunctionComponent<ConversationsTitleProps> = ({
  conversation,
}) => {
  const [isEditing, setIsEditing] = React.useState(false)
  const [title, setTitle] = React.useState(conversation?.title || '新对话')
  const { message } = App.useApp()

  // 当 conversation 更新时，同步更新 title
  React.useEffect(() => {
    setTitle(conversation?.title || '新对话')
  }, [conversation?.title])

  // 显示标题，即使没有对话也显示默认标题
  const displayTitle = conversation?.title || '新对话'

  async function handleRename() {
    if (!conversation || !conversation.id || !title.length) {
      message.error('标题不能为空')
      return
    }

    try {
      await chatService.updateConversationTitle(conversation.id, title)
      message.success('重命名成功')
      setIsEditing(false)
      // 刷新页面以更新标题
      window.location.reload()
    } catch (error) {
      console.error('重命名失败:', error)
      message.error('重命名失败')
    }
  }

  return (
    <div className="h-[var(--titleHeight)]">
      <div className="h-[var(--titleHeight)] bg-[var(--ant-layout-color-bg-body)] border-b-solid border-black/10 border-1px dark:(border-white/40) px-3 flex justify-between items-center">
        {isEditing && conversation
? (
          <div className="flex items-center gap-2">
            <Input
              autoFocus
              value={title}
              onBlur={handleRename}
              onChange={e => setTitle(e.target.value)}
              onPressEnter={handleRename}
            />
            <Button
              type="text"
              icon={<CheckOutlined />}
              onClick={handleRename}
            />
          </div>
        )
: (
          <div className="flex items-center gap-2">
            {displayTitle}
            {/* 只有存在真实对话时才显示编辑按钮 */}
            {conversation && (
              <Button
                type="text"
                icon={<EditOutlined />}
                onClick={() => setIsEditing(true)}
                style={{ display: 'none' }} // 暂时隐藏编辑功能
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default ConversationsTitle
