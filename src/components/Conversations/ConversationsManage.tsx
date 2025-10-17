import type { ConversationsProps } from '@ant-design/x'
import type { Conversation } from '@/services-provider/chat'
import { chatService } from '@/services-provider/chat'
import {
  DeleteOutlined,
  MessageOutlined,
} from '@ant-design/icons'
import { Conversations } from '@ant-design/x'
import { App, Button } from 'antd'
import dayjs from 'dayjs'
import { useCallback, useEffect, useImperativeHandle, useState } from 'react'
import { useUserStore } from '@/store/user'
import Loading from '../Loading'

interface ConversationsManageProps {
  activeFilepath?: string | null
  onFilepathChange?: (filepath: string | null) => void
}

export interface ConversationsManageRef {
  refreshConversations: () => Promise<void>
}

function ConversationsManage({ ref, activeFilepath, onFilepathChange }: ConversationsManageProps & { ref?: React.Ref<ConversationsManageRef> }) {
  const { message, modal } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationsId, setActiveConversationsId] = useState<string>('')
  const [deleting, setDeleting] = useState<string | null>(null)

  const loadConversations = useCallback(async () => {
    try {
      console.log('开始加载对话列表...')
      setLoading(true)
      const conversationList = await chatService.getConversations()
      console.log('对话列表加载成功，共', conversationList.length, '个对话')
      setConversations(conversationList)
    } catch (error) {
      console.error('加载对话列表失败:', error)
      message.error('加载对话列表失败')
    } finally {
      setLoading(false)
    }
  }, [message])

  // 暴露刷新方法给父组件
  useImperativeHandle(ref, () => ({
    refreshConversations: loadConversations
  }), [loadConversations])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    // 根据 filepath 找到对应的会话 ID
    const activeConv = conversations.find(conv => conv.filepath === activeFilepath)
    setActiveConversationsId(activeConv?.id || '')
  }, [activeFilepath, conversations])

  // 创建会话菜单配置
  const conversationsMenuConfig: ConversationsProps['menu'] = conversation => ({
    items: [
      { 
        key: 'delete', 
        label: '删除会话', 
        icon: <DeleteOutlined />, 
        danger: true,
        disabled: deleting === conversation.key
      },
    ],
    onClick: e => {
      if (e.key === 'delete') {
        const conv = conversations.find(c => c.filepath === conversation.key)
        if (conv) {
          handleDeleteConversation(conv)
        }
      }
    },
  })

  const items = [...conversations]
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.update_time || 0).getTime() - new Date(a.updatedAt || a.update_time || 0).getTime()
    )
    .map(item => {
      const { filepath: key, title: label } = item
      
      return {
        key: key || '',
        label: label || '未命名对话',
        icon: <MessageOutlined />,
        group: getGroup(item),
      }
    })

  async function onActiveChange(value: string) {
    // 根据会话 ID 找到对应的 filepath
    const selectedConv = conversations.find(conv => conv.filepath === value)
    if (selectedConv?.filepath) {
      // 通过 props 回调更新 filepath，避免页面重新加载
      localStorage.setItem('currentFilepath', selectedConv.filepath || '')
      onFilepathChange?.(selectedConv.filepath)
    }
  }

  // 处理删除会话
  const handleDeleteConversation = useCallback(async (conversation: Conversation) => {
    const { filepath, title } = conversation
    
    modal.confirm({
      title: '确认删除',
      content: `确定要删除会话 "${title || '未命名对话'}" 吗？此操作不可撤销。`,
      okText: '确定删除',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        if (!filepath) {
          message.error('无法删除：会话路径为空')
          return
        }
        
        setDeleting(filepath)
        try {
          const userId = useUserStore.getState().userId
          if (!userId) {
            message.error('用户未登录')
            return
          }
          
          await chatService.deleteConversation(filepath, userId)
          message.success('会话删除成功')
          
          // 如果删除的是当前活跃的会话，清除活跃状态
          if (activeFilepath === filepath) {
            onFilepathChange?.(null)
          }
          
          // 重新加载会话列表
          await loadConversations()
        } catch (error) {
          console.error('删除会话失败:', error)
          message.error('删除会话失败')
        } finally {
          setDeleting(null)
        }
      },
    })
  }, [activeFilepath, onFilepathChange, loadConversations, message, modal])

  return (
    <div className="h-full grid grid-rows-[max-content_1fr_max-content]">
      <div className="w-full py-2 px-1">
        <Button
          type="primary"
          onClick={() => {
            // 清除当前 filepath，创建新对话
            onFilepathChange?.(null)
            localStorage.removeItem('currentFilepath')
          }}
          style={{
            width: '100%',
          }}
        >
          开启新对话
        </Button>
      </div>
      <div className="overflow-auto">
        {loading
? (
          <Loading />
        )
: (
          <Conversations
            groupable
            activeKey={activeConversationsId}
            menu={conversationsMenuConfig}
            onActiveChange={onActiveChange}
            items={items as any}
          />
        )}
      </div>
    </div>
  )
}

ConversationsManage.displayName = 'ConversationsManage'

export default ConversationsManage

function getGroup(item: Conversation) {
  const now = dayjs()
  const createAtDate = dayjs(item.updatedAt || item.update_time)
  const createAtTs = createAtDate.valueOf()
  const todayStart = now.startOf('day').valueOf()
  const yesterdayStart = now.subtract(1, 'day').startOf('day').valueOf()

  if (createAtTs >= todayStart) return '今日'

  if (createAtTs >= yesterdayStart) return '昨日'

  if (createAtDate.isSame(now, 'week')) return '本周'

  if (createAtDate.isSame(now, 'month')) return '本月'

  return createAtDate.format('YYYY-MM')
}
