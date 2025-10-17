/* eslint-disable react-hooks/exhaustive-deps */
import type {
  NewChatMessage as ServiceMessage,
  StreamNewChatCallbacks,
} from '@/services-provider/newChat'
import FileRenderer from '@/components/FileRenderer'
import RenderMarkdown from '@/components/RenderMarkdown'
import { RunnerCodeProvider } from '@/components/RunnerCode/context/useRunnerCodeContext'
import { newChatService } from '@/services-provider'
import {
  ArrowLeftOutlined,
  FileTextOutlined,
  SendOutlined,
} from '@ant-design/icons'
import { Input, Typography } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const { TextArea } = Input
const { Text, Paragraph } = Typography

interface Message {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
  isStreaming?: boolean // 标记是否正在接收流式数据
}

function NewChat() {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [abortController, setAbortController] =
    useState<AbortController | null>(null)
  const [_currentStreamingMessageId, setCurrentStreamingMessageId] = useState<string | null>(null)
  const [leftPanelWidth, setLeftPanelWidth] = useState(600)
  const [isDragging, setIsDragging] = useState(false)

  // 聊天容器引用，用于自动滚动
  const chatContainerRef = useRef<HTMLDivElement>(null)

  // 自动滚动到底部
  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight
    }
  }

  // 获取从研发助手传递的参数
  const location = useLocation()
  const filePath = location.state?.filePath as string
  const fileName = location.state?.fileName as string
  const fileId = location.state?.fileId as string

  // 初始AI消息
  const initialMessages: Message[] = [
    {
      id: 'initial-1',
      type: 'assistant',
      content: `您好！我是AI助手，可以帮您分析文件内容。${fileName ? `当前文件：${fileName}` : ''}

请在左侧查看文件内容，您可以向我提问关于文件的任何问题，比如数据分析、内容总结、趋势预测等。`,
      timestamp: new Date(),
    },
  ]

  // 初始化消息
  useEffect(() => {
    if (messages.length === 0) {
      setMessages(initialMessages)
    }
  }, [])

  // 当消息更新时自动滚动到底部
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading) {
      return
    }

    const message = inputValue
    setInputValue('')
    setLoading(true)

    // 创建中断控制器
    const controller = new AbortController()
    setAbortController(controller)

    try {
      // 添加用户消息
      const userMessage: Message = {
        id: Date.now().toString(),
        type: 'user',
        content: message,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, userMessage])

      // 创建一个临时的助手消息用于实时更新
      const streamingMessageId = `streaming_${Date.now()}`
      setCurrentStreamingMessageId(streamingMessageId)
      const initialAssistantMessage: Message = {
        id: streamingMessageId,
        type: 'assistant',
        content: '',
        timestamp: new Date(),
        isStreaming: true,
      }
      setMessages(prev => [...prev, initialAssistantMessage])

      // 定义流式回调
      const callbacks: StreamNewChatCallbacks = {
        onStart: () => {
          console.log('开始接收流式响应')
        },
        onUpdate: (content: string) => {
          // 实时更新消息内容
          setMessages(prev => prev.map(msg =>
            msg.id === streamingMessageId
              ? { ...msg, content, isStreaming: true }
              : msg
          ))
        },
        onSuccess: async (assistantMessage: ServiceMessage, _session) => {
          console.log('流式响应成功完成')

          // 更新最终消息内容，移除流式标记
          setMessages(prev => prev.map(msg =>
            msg.id === streamingMessageId
              ? {
                  ...msg,
                  content: assistantMessage.content,
                  isStreaming: false,
                  id: assistantMessage.id || streamingMessageId
                }
              : msg
          ))

          setCurrentStreamingMessageId(null)
          setLoading(false)
        },
        onError: (error: Error) => {
          console.error('流式响应错误:', error)

          // 移除临时消息
          setMessages(prev => prev.filter(msg => msg.id !== streamingMessageId))

          setCurrentStreamingMessageId(null)
          setLoading(false)
          // 这里可以添加错误提示
        },
      }

      // 发送流式消息到服务端
      await newChatService.sendMessage(
        {
          content: message,
          sessionId: undefined, // 新会话不需要sessionId
          file_path: filePath,
        },
        callbacks,
        controller.signal
      )
    } catch (error) {
      console.error('发送消息失败:', error)
      setCurrentStreamingMessageId(null)
      setLoading(false)
    } finally {
      setAbortController(null)
    }
  }

  // 返回上一页面
  const handleGoBack = () => {
    navigate(-1)
  }

  // 拖拽相关处理函数
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)

    const startX = e.clientX
    const startWidth = leftPanelWidth

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX
      const newWidth = Math.max(300, Math.min(800, startWidth + deltaX)) // 限制宽度在300-800px之间
      setLeftPanelWidth(newWidth)
    }

    const handleMouseUp = () => {
      setIsDragging(false)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  const handleCancel = () => {
    if (abortController) {
      abortController.abort()
      setAbortController(null)
      setLoading(false)
      setCurrentStreamingMessageId(null)
    }
  }

  // 清理效果
  useEffect(() => {
    return () => {
      if (abortController) {
        abortController.abort()
      }
    }
  }, [])

  const renderMessage = (message: Message) => (
    <div
      key={message.id}
      style={{
        maxWidth: '75%',
        padding: '12px 16px',
        marginBottom: '15px',
        borderRadius: '18px',
        position: 'relative',
        lineHeight: 1.5,
        animation: 'fadeIn 0.3s ease-out',
        backgroundColor: message.type === 'user' ? '#2563EB' : '#f1f5f9',
        color: message.type === 'user' ? 'white' : '#1e293b',
        marginLeft: message.type === 'user' ? 'auto' : '0',
        marginRight: message.type === 'user' ? '0' : 'auto',
        borderBottomRightRadius: message.type === 'user' ? '5px' : '18px',
        borderBottomLeftRadius: message.type === 'assistant' ? '5px' : '18px',
      }}
    >
      {message.type === 'user'
        ? (
        <Paragraph
          style={{
            margin: 0,
            color: 'white',
            whiteSpace: 'pre-line',
          }}
        >
          {message.content}
        </Paragraph>
      )
        : (
        <div style={{ color: '#1e293b' }}>
          <RenderMarkdown content={message.content} isCompleted={!message.isStreaming} />
          {/* 如果是正在流式接收的消息，显示光标 */}
          {message.isStreaming && (
            <span
              style={{
                animation: 'blink 1s infinite',
                marginLeft: '2px',
              }}
            >
              |
            </span>
          )}
        </div>
      )}
      <span
        style={{
          display: 'block',
          textAlign: 'right',
          fontSize: '12px',
          color: message.type === 'user' ? 'rgba(255,255,255,0.7)' : '#64748b',
          marginTop: '5px',
        }}
      >
        {message.timestamp.toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </span>
    </div>
  )

  return (
    <RunnerCodeProvider>
      {/* 拖拽时的覆盖层 */}
      {isDragging && <div className="dragging-overlay" />}
      <style>
        {`
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes blink {
            0%, 50% { opacity: 1; }
            51%, 100% { opacity: 0; }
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
          .hide-scrollbar {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          .hide-scrollbar::-webkit-scrollbar {
            display: none;
          }
          .dragging-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            cursor: col-resize;
            z-index: 9999;
            background: rgba(0, 0, 0, 0.01);
          }
        `}
      </style>
      <div
        style={{
          width: '100%',
          height: 'calc(100vh - 64px)',
          backgroundColor: '#f0f2f5',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px',
        }}
      >
        <div
          style={{
            width: '1440px',
            height: '90vh',
            backgroundColor: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
            overflow: 'hidden',
            display: 'flex',
          }}
        >
          {/* 左侧文件内容区域 */}
          <div
            style={{
              width: `${leftPanelWidth}px`,
              height: '100%',
              padding: '16px',
              background: '#F3F4F6',
              position: 'relative',
              minWidth: '300px',
              maxWidth: '800px',
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px'
            }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    background: '#2563EB',
                    borderRadius: '50%',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: 'white',
                    cursor: 'pointer',
                    boxShadow: '0 2px 5px rgba(0, 0, 0, 0.2)',
                    transition: 'all 0.2s',
                  }}
                  onClick={handleGoBack}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'scale(1.05)'
                    e.currentTarget.style.background = '#1d4ed8'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'scale(1)'
                    e.currentTarget.style.background = '#2563EB'
                  }}
                  title="返回上一页"
                >
                  <ArrowLeftOutlined />
                </div>
                <Text
                  strong
                  style={{
                    fontSize: '20px',
                    color: '#1e293b',
                  }}
                >
                  文件内容
                </Text>
              </div>
            </div>

            <div
              style={{
                height: 'calc(100% - 60px)',
                overflow: 'auto',
                borderRadius: '6px',
                border: '1px solid #e2e8f0',
                background: 'white',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
              }}
              className="hide-scrollbar"
            >
              <div style={{ height: '100%', padding: '16px' }}>
                {fileName
                  ? (
                    <FileRenderer
                      fileId={fileId}
                      fileName={fileName}
                      filePath={filePath}
                      onError={(error) => {
                        console.error('文件渲染错误:', error)
                      }}
                    />
                    )
                  : (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                      color: '#999'
                    }}
                    >
                      <FileTextOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
                      <Text type="secondary">暂无文件内容</Text>
                    </div>
                  )}
              </div>
            </div>
          </div>

          {/* 可拖拽的分隔条 */}
          <div
            style={{
                width: '4px',
                height: '100%',
                background: isDragging ? '#2563EB' : '#e2e8f0',
                cursor: 'col-resize',
                position: 'relative',
                transition: isDragging ? 'none' : 'background-color 0.2s ease',
              }}
            onMouseDown={handleMouseDown}
          >
              {/* 拖拽指示器 */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '20px',
                  height: '40px',
                  background: isDragging ? '#2563EB' : '#cbd5e1',
                  borderRadius: '10px',
                  transition: isDragging ? 'none' : 'all 0.2s ease',
                  opacity: 0.8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: '2px',
                    height: '16px',
                    background: 'white',
                    borderRadius: '1px',
                    marginRight: '2px',
                  }}
                />
                <div
                  style={{
                    width: '2px',
                    height: '16px',
                    background: 'white',
                    borderRadius: '1px',
                  }}
                />
              </div>
          </div>

          {/* 右侧AI对话区域 */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              background: 'white',
              padding: '20px',
              borderLeft: '1px solid #e2e8f0',
            }}
          >
            {/* 状态区域 */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                paddingBottom: '15px',
                borderBottom: '1px solid #e2e8f0',
                marginBottom: '15px',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#10b981',
                  marginRight: '8px',
                  animation: 'pulse 1.5s infinite',
                }}
              />
              <Text
                strong
                style={{
                  fontSize: '15px',
                  color: '#1e293b',
                }}
              >
                AI文件分析助手已就绪
              </Text>
            </div>

            {/* 对话容器 */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* 聊天历史 */}
              <div
                ref={chatContainerRef}
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '15px',
                  background: '#f8fafc',
                  borderRadius: '6px',
                  marginBottom: '15px',
                  scrollBehavior: 'smooth',
                }}
              >
                {messages.map(renderMessage)}
              </div>

              {/* 输入区域 */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  paddingTop: '15px',
                  borderTop: '1px solid #e2e8f0',
                }}
              >
                {/* 输入框 */}
                <div
                  style={{
                    display: 'flex',
                    background: 'white',
                    border: '1px solid #cbd5e1',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
                  }}
                >
                  <TextArea
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    placeholder="向AI助手提问文件相关问题..."
                    autoSize={{ minRows: 3, maxRows: 6 }}
                    onPressEnter={e => {
                      if (!e.shiftKey) {
                        e.preventDefault()
                        handleSendMessage()
                      }
                    }}
                    style={{
                      flex: 1,
                      resize: 'none',
                      border: 'none',
                      fontSize: '16px',
                      minHeight: '80px',
                      outline: 'none',
                      padding: '15px',
                    }}
                  />
                  <div
                    style={{
                      position: 'relative',
                      width: '50px',
                      background: loading
                        ? '#ff4d4f'
                        : inputValue.trim()
                          ? '#2563EB'
                          : '#d9d9d9',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      cursor: loading || !inputValue.trim()
                        ? 'not-allowed'
                        : 'pointer',
                      transition: 'all 0.3s',
                    }}
                    onClick={loading
                      ? handleCancel
                      : handleSendMessage}
                    onMouseEnter={e => {
                      if (!loading && inputValue.trim()) {
                        e.currentTarget.style.background = '#1d4ed8'
                      }
                    }}
                    onMouseLeave={e => {
                      if (!loading && inputValue.trim()) {
                        e.currentTarget.style.background = '#2563EB'
                      }
                    }}
                  >
                    {loading
                      ? (
                          <div
                            style={{
                              width: '16px',
                              height: '16px',
                              border: '2px solid white',
                              borderTop: '2px solid transparent',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite',
                            }}
                          />
                        )
                      : (
                          <SendOutlined style={{ color: 'white', fontSize: '20px' }} />
                        )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RunnerCodeProvider>
  )
}

export default NewChat
