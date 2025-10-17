import type { ConversationsManageRef } from '@/components/Conversations/ConversationsManage'
import Chat from '@/components/Chat'
import ConversationsManage from '@/components/Conversations/ConversationsManage'
import { useThemeStore } from '@/store/theme'
import { useCallback, useEffect, useRef, useState } from 'react'
import { RunnerCodeProvider } from '../../components/RunnerCode'
import { useMessagesStore } from '../../store/messages'

function ChatPage() {
  const [showSidebar, setShowSidebar] = useState(false)
  const activeConversationsId = useMessagesStore(
    state => state.activeConversationsId
  )
  const toggleTheme = useThemeStore(state => state.toggleTheme)

  // 在顶层管理 filepath 状态，避免页面重绘
  const [activeFilepath, setActiveFilepath] = useState<string | null>(null)
  const conversationsRef = useRef<ConversationsManageRef>(null)
  const handleFilepathChange = useCallback((filepath: string | null) => {
    setActiveFilepath(filepath)
  }, [])

  const handleConversationSaved = useCallback(async () => {
    console.log('收到会话保存通知，开始刷新对话列表')
    // 当会话保存后，刷新对话列表
    try {
      await conversationsRef.current?.refreshConversations()
      console.log('对话列表刷新完成')
    } catch (error) {
      console.error('刷新对话列表失败:', error)
    }
  }, [])

  useEffect(() => {
    if (activeConversationsId) {
      setShowSidebar(false)
    }
  }, [activeConversationsId])

  useEffect(() => {
    const handleThemeChange = (e: MediaQueryListEvent | MediaQueryList) => {
      const theme = e.matches ? 'default' : 'dark'
      toggleTheme(theme)
    }

    const themeMedia = window.matchMedia('(prefers-color-scheme: light)')
    handleThemeChange(themeMedia)

    themeMedia.addEventListener('change', handleThemeChange)

    return () => {
      themeMedia.removeEventListener('change', handleThemeChange)
    }
  }, [toggleTheme])

  return (
    <RunnerCodeProvider>
      <style>
        {`
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.4; }
            100% { opacity: 1; }
          }
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}
      </style>
      <div className="w-full h-full bg-white dark:bg-black">
        <div className="grid h-full w-full grid-cols-[0px_1fr] md:grid-cols-[var(--conversationWidth)_1fr]">
          {/* 左侧对话列表区域 */}
          <div className="md:(border-r-solid border-black/10 dark:border-white/40) border-r-1px  overflow-hidden h-0  md:(block h-full)">
            <div
              className={`h-[calc(var(--mainHeight)-50px)] md:h-[var(--mainHeight)] w-50vw md:w-full ${showSidebar ? 'absolute z-20 top-[var(--headerHeight)] left-0' : ''}`}
            >
              {
                /* 遮罩， 只在移动端显示 */
                showSidebar && (
                  <div
                    className="mask fixed top-[var(--headerHeight)] left-0 right-0 bottom-0 bg-black/50 dark:bg-white/10 z-10"
                    onClick={() => setShowSidebar(false)}
                  />
                )
              }
              <div className="h-full relative z-20 bg-[var(--ant-layout-color-bg-body)] md:bg-unset">
                <ConversationsManage
                  ref={conversationsRef}
                  activeFilepath={activeFilepath}
                  onFilepathChange={handleFilepathChange}
                />
              </div>
            </div>
          </div>

          {/* 右侧对话区域 - 卡片样式 */}
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#f0f2f5',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '20px',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '1000px',
                height: 'calc(var(--mainHeight) - 40px)',
                backgroundColor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
                  <Chat
                    activeFilepath={activeFilepath}
                    onFilepathChange={handleFilepathChange}
                    onConversationSaved={handleConversationSaved}
                  />
            </div>
          </div>
        </div>
      </div>
    </RunnerCodeProvider>
  )
}

export default ChatPage
