import type {
  Conversation,
  Message,
  StreamChatCallbacks,
} from '@/services-provider/chat'
import type { ChatUploadResponse } from '@/services-provider/chatUpload'
import { useStreamBuffer } from '@/hooks/useStreamBuffer'
import { chatService } from '@/services-provider/chat'
import { chatDbService } from '@/services-provider/chatDb'
import { chatUploadService } from '@/services-provider/chatUpload'
import { onlineSearchService, type OnlineSearchStreamCallbacks } from '@/services-provider/onlineSearch'
import { useUserStore } from '@/store/user'
import {
  DatabaseOutlined,
  LinkOutlined,
  SendOutlined,
  GlobalOutlined,
} from '@ant-design/icons'
import { Button, Input, message, Modal, Space, Tooltip, Upload } from 'antd'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Loading from '../Loading'
import ConversationsTitle from './ConversationsTitle'

const { TextArea } = Input

// 暂时保留这些类型定义，等后续统一替换为服务端接口

const BubbleList = lazy(() => import(/* vitePrefetch: true */ './BubbleList'))
const RunnerCode = lazy(() => import('../RunnerCode'))

interface ChatProps {
  activeFilepath?: string | null
  onFilepathChange?: (filepath: string | null) => void
  onConversationSaved?: () => void
}

export default function Chat({ activeFilepath, onFilepathChange, onConversationSaved }: ChatProps = {}) {
  const [loading, setLoading] = useState(false)
  const [currentConversation, setCurrentConversation] =
    useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [abortController, setAbortController] =
    useState<AbortController | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [attachmentList, setAttachmentList] = useState<any[]>([])
  const [uploadedFiles, setUploadedFiles] = useState<ChatUploadResponse[]>([]) // 存储已上传文件的路径
  const [isUploading, setIsUploading] = useState(false)
  const [isNetworkSearch, setIsNetworkSearch] = useState(false)
  const [isSearching, setIsSearching] = useState(false)

  // 数据库选择相关状态
  const [showDbModal, setShowDbModal] = useState(false)
  const [dbList, setDbList] = useState<Array<{ name: string, db_id: string }>>([])
  const [selectedDbName, setSelectedDbName] = useState<string | null>(null)
  const [dbLoading, setDbLoading] = useState(false)

  // 用于跟踪是否正在创建新对话，避免重复加载
  const isCreatingNewConversationRef = useRef(false)

  // 获取数据库列表
  const fetchDbList = async () => {
    setDbLoading(true)
    try {
      const response = await chatDbService.getChatDbList()
      if (response.code === 200) {
        setDbList(response.data)
      } else {
        message.error(`获取数据库列表失败: ${response.message}`)
      }
    } catch (error) {
      message.error('获取数据库列表时发生错误')
      console.error('获取数据库列表错误:', error)
    } finally {
      setDbLoading(false)
    }
  }

  // 处理数据库选择按钮点击
  const handleDbSelectClick = () => {
    setShowDbModal(true)
    fetchDbList()
  }

  // 处理数据库选择确认
  const handleDbSelectConfirm = () => {
    setShowDbModal(false)
    // 保持当前的选择状态，无论是否有选中数据库
  }

  // 处理数据库选择取消
  const handleDbSelectCancel = () => {
    setShowDbModal(false)
    // setSelectedDbName(null)
  }

  // 使用流式缓冲Hook，每隔1秒刷新一次显示最新内容
  const streamBuffer = useStreamBuffer({
    displayInterval: 1000, // 1秒间隔刷新
    onComplete: () => {
      console.log('流式显示完成')
    },
  })

  // 初始化时从 URL 参数获取 filepath（保持兼容性）
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const urlFilepath = urlParams.get('filepath')
    if (urlFilepath && !activeFilepath) {
      onFilepathChange?.(urlFilepath)
      // 清除 URL 参数，避免后续的 URL 依赖
      const newUrl = new URL(window.location.href)
      newUrl.searchParams.delete('filepath')
      window.history.replaceState({}, '', newUrl.toString())
    }
  }, [activeFilepath, onFilepathChange])

  useEffect(() => {
    if (activeFilepath) {
      // 如果正在创建新对话，不要重新加载
      if (isCreatingNewConversationRef.current) {
        isCreatingNewConversationRef.current = false
        return
      }
      loadConversation(activeFilepath)
    } else {
      // 如果没有 activeFilepath，清空当前状态（新对话）
      setCurrentConversation(null)
      setMessages([])
      setSelectedDbName(null)
    }
  }, [activeFilepath])

  async function loadConversation(filepath: string) {
    try {
      setLoading(true)
      const conversation = await chatService.getConversation(filepath)
      setCurrentConversation(conversation)
      setMessages(conversation.messages)
    } catch (error) {
      console.error('加载对话失败:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleSendMessage() {
    if (!inputValue.trim() || loading || isSearching) {
      return
    }

    const message = inputValue
    setInputValue('')

    // 清理附件状态
    const currentAttachments = [...uploadedFiles]
    setAttachmentList([])
    setUploadedFiles([])

    try {
      setLoading(true)
      setIsStreaming(true)

      // 开始新的流式会话
      streamBuffer.startNewStream()

      // 创建新的 AbortController
      const controller = new AbortController()
      setAbortController(controller)

      // 先添加用户消息到列表
      const userMessage: Message = {
        id: `temp_${Date.now()}`,
        content: message,
        role: 'user',
        timestamp: new Date().toISOString(),
        conversationId: activeFilepath || '',
      }

      setMessages(prev => [...prev, userMessage])

      // 如果开启了联网搜索，先搜索再流式生成回答
      if (isNetworkSearch) {
        try {
          // 设置搜索状态
          setIsSearching(true)
          
          // 先进行联网搜索获取搜索结果
          const searchResponse = await onlineSearchService.onlineSearch({ query: message })

          // 搜索完成，重置搜索状态，开始流式生成
          setIsSearching(false)
          
          // 定义联网搜索流式回调
          const searchCallbacks: OnlineSearchStreamCallbacks = {
            onStart: () => {
              console.log('开始联网搜索流式响应')
            },
            onUpdate: (content: string) => {
              // 使用缓冲机制，以固定频率显示内容
              streamBuffer.setFullContent(content)
            },
            onSuccess: async (finalContent: string) => {
              console.log('联网搜索流式响应成功完成')

              // 标记流式接收完成
              streamBuffer.markComplete()

              // 创建最终的搜索回答消息
              const searchMessage: Message = {
                id: `search_${Date.now()}`,
                content: finalContent,
                role: 'assistant',
                timestamp: new Date().toISOString(),
                conversationId: activeFilepath || '',
              }

              // 添加助手回复到消息列表
              setMessages(prev => [...prev, searchMessage])

              // 保存历史消息
              try {
                const allMessages = [...messages, userMessage, searchMessage]
                const userId = useUserStore.getState().userId
                const conversationId = currentConversation?.id || `search_${Date.now()}`
                
                const savedConversation = await chatService.saveConversation({
                  user_id: userId || '',
                  conversation_id: conversationId,
                  filepath: messages.length > 0 ? localStorage.getItem('currentFilepath') || '' : '',
                  messages: allMessages,
                })

                // 兼容新建的场景，将返回的 filepath 保存到本地
                localStorage.setItem('currentFilepath', savedConversation.filepath)

                console.log('联网搜索历史消息保存成功')

                // 更新 activeFilepath 状态（当是新对话时）
                if (!activeFilepath && savedConversation.filepath) {
                  console.log('新联网搜索会话保存成功，准备刷新对话列表')
                  // 设置标志，表示正在创建新对话，避免useEffect重新加载
                  isCreatingNewConversationRef.current = true
                  onFilepathChange?.(savedConversation.filepath) // 更新顶层状态
                  onConversationSaved?.() // 通知会话已保存，需要刷新对话列表
                }
              } catch (saveError) {
                console.error('保存联网搜索历史消息失败:', saveError)
              }

              setIsStreaming(false)
              setLoading(false)
            },
            onError: (error: Error) => {
              console.error('联网搜索流式响应错误:', error)
              streamBuffer.reset()
              setIsStreaming(false)
              setLoading(false)
            },
          }

          // 使用流式搜索方法
          await onlineSearchService.streamSearch(
            {
              query: message,
              search_results: searchResponse.data || searchResponse,
            },
            searchCallbacks,
            controller.signal
          )

          return // 不继续执行聊天逻辑
        } catch (searchError) {
          console.error('联网搜索失败:', searchError)
          setIsSearching(false)
          streamBuffer.reset()
          setIsStreaming(false)
          setLoading(false)
          return
        }
      }

      // 定义流式回调
      const callbacks: StreamChatCallbacks = {
        onStart: () => {
          console.log('开始接收流式响应')
        },
        onUpdate: (content: string) => {
          // 使用缓冲机制，以固定频率显示内容
          streamBuffer.setFullContent(content)
        },
        onSuccess: async (
          assistantMessage: Message,
          conversation: Conversation
        ) => {
          console.log('流式响应成功完成')

          // 标记流式接收完成
          streamBuffer.markComplete()

          if (!activeFilepath) {
            setCurrentConversation(conversation)
          }
          // 添加助手回复到消息列表（保持现有消息，只添加新消息）
          setMessages(prev => [...prev, assistantMessage])

          setIsStreaming(false)
          setLoading(false) // 在成功完成后重置loading状态

          // 更新 activeFilepath 状态（当是新对话时）
          if (!activeFilepath && conversation.filepath) {
            console.log('新会话保存成功，准备刷新对话列表')
            // 设置标志，表示正在创建新对话，避免useEffect重新加载
            isCreatingNewConversationRef.current = true
            onFilepathChange?.(conversation.filepath) // 更新顶层状态
            onConversationSaved?.() // 通知会话已保存，需要刷新对话列表
          }
        },
        onError: (error: Error) => {
          console.error('流式响应错误:', error)
          streamBuffer.reset()
          setIsStreaming(false)
          setLoading(false) // 在错误时也重置loading状态
          // 这里可以添加错误提示
        },
      }

      const selectedDb = dbList.find(db => db.name === selectedDbName)
      // 发送流式消息到服务端
      await chatService.sendMessage(
        {
          content: message,
          conversationId: currentConversation?.id || undefined, // 使用 conversation 的 id 作为会话标识
          history: messages,
          attachments: currentAttachments.length > 0 ? currentAttachments : undefined, // 包含上传的文件
          db_name: selectedDb ? selectedDb.db_id : (currentAttachments.length > 0 ? 'autokb' : undefined),
          filepath: messages.length > 0 ? localStorage.getItem('currentFilepath') || '' : '', // 传递文件路径
        },
        callbacks,
        controller.signal
      )
    } catch (error) {
      console.error('发送消息失败:', error)
      streamBuffer.reset()
      setIsStreaming(false)
      setLoading(false) // 在异常情况下重置loading状态
    } finally {
      setAbortController(null) // 只清理AbortController
    }
  }

  function handleCancel() {
    if (abortController) {
      abortController.abort()
      setAbortController(null)
      setLoading(false)
      setIsStreaming(false)
      setIsSearching(false)
      streamBuffer.reset()
    }
  }

  // 处理文件上传
  async function handleFileUpload(fileList: any[]) {
    if (fileList.length === 0) {
      setUploadedFiles([])
      return
    }

    // 开始上传文件时，关闭联网搜索
    if (isNetworkSearch) {
      setIsNetworkSearch(false)
    }

    setIsUploading(true)
    const uploadPromises = fileList.map(async (fileItem) => {
      try {
        const userId = useUserStore.getState().userId
        const response = await chatUploadService.upload(fileItem.originFileObj || fileItem, {
          user_id: userId || '',
          type: fileItem.type,
          domain: 'chat',
          kb_id: 'autokb',
          kb_name: 'autokb',
          description: `聊天上传文件: ${fileItem.name}`,
          function_desc: '聊天附件',
        })
        return response
      } catch (error) {
        console.error(`文件 ${fileItem.name} 上传失败:`, error)
        return null
      }
    })

    try {
      const results = await Promise.all(uploadPromises)
      const successfulUploads = results.filter(item => !!item) as ChatUploadResponse[]
      setUploadedFiles(successfulUploads)
      console.log('文件上传完成:', successfulUploads)
    } catch (error) {
      console.error('文件上传失败:', error)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div
      key={currentConversation?.id}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        background: 'white',
      }}
    >
      {/* 标题区域 */}
      <div
        style={{
          flexShrink: 0,
          borderBottom: '1px solid #f0f0f0',
          padding: '12px 16px',
          background: 'white',
        }}
      >
        <ConversationsTitle conversation={currentConversation} />
      </div>

      {/* 对话内容区域 */}
      <div
        style={{
          flex: 1,
          overflow: 'hidden',
          background: '#fafafa',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <BubbleList
            messages={messages}
            conversationsId={currentConversation?.id || ''}
            streamingMessage={streamBuffer.displayedText}
            isStreaming={isStreaming}
          />
        </div>
      </div>

      {/* 输入区域 */}
      <div
        style={{
          flexShrink: 0,
          padding: '15px 20px 20px 20px',
          borderTop: '1px solid #e2e8f0',
          background: 'white',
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
            position: 'relative',
          }}
        >
          <TextArea
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="给扩维智能问答发消息"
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
              padding: '15px 120px 15px 15px', // 右侧留出空间给按钮
            }}
          />

          {/* 右下角按钮区域 */}
          <div
            style={{
              position: 'absolute',
              right: '8px',
              bottom: '8px',
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
            }}
          >
            {/* 数据库选择按钮 */}
            <Tooltip title="选择数据库">
              <Button
                type="text"
                shape="circle"
                size="large"
                icon={<DatabaseOutlined />}
                onClick={handleDbSelectClick}
                style={{
                  color: selectedDbName ? '#1890ff' : '#666',
                  border: 'none',
                  width: '36px',
                  height: '36px',
                }}
              />
            </Tooltip>

            {/* 文件上传按钮 */}
            {<Tooltip title={isNetworkSearch ? '联网搜索开启时无法上传文件' : '上传文件'}>
              <Upload
                multiple
                beforeUpload={() => false} // 阻止自动上传，手动控制
                fileList={attachmentList}
                onChange={({ fileList }) => {
                  setAttachmentList(fileList)
                  handleFileUpload(fileList)
                }}
                showUploadList={false}
                accept="application/pdf,text/*,.md,.txt,.docx,.doc,.xlsx,.xls,.csv,.pptx,.ppt,.rtf,.odt,.ods,.odp,.json,.xml,.yaml,.yml"
                disabled={isUploading || isNetworkSearch} // 上传中或联网搜索开启时禁用
              >
                <Button
                  type="text"
                  shape="circle"
                  size="large"
                  icon={<LinkOutlined />}
                  loading={isUploading}
                  disabled={isNetworkSearch} // 联网搜索开启时禁用
                  style={{
                    color: isNetworkSearch ? '#d9d9d9' : (uploadedFiles.length > 0 ? '#1890ff' : '#666'),
                    border: 'none',
                    width: '36px',
                    height: '36px',
                  }}
                />
              </Upload>
            </Tooltip>}

            {/* 联网搜索开关 */}
            <Tooltip title={uploadedFiles.length > 0 ? "有文件上传时无法使用联网搜索" : "联网搜索"}>
              <Button
                type="text"
                shape="circle"
                icon={<GlobalOutlined />}
                onClick={() => {
                  const newNetworkSearchState = !isNetworkSearch
                  setIsNetworkSearch(newNetworkSearchState)
                  // 开启联网搜索时，清除已上传的文件
                  if (newNetworkSearchState) {
                    setAttachmentList([])
                    setUploadedFiles([])
                  }
                }}
                disabled={uploadedFiles.length > 0} // 有文件上传时禁用
                style={{
                  color: uploadedFiles.length > 0 ? '#d9d9d9' : (isNetworkSearch ? '#1890ff' : '#666'),
                  border: 'none',
                }}
              />
            </Tooltip>

            {/* 发送按钮 */}
            <div
              style={{
                width: '36px',
                height: '36px',
                background: loading || isSearching
                  ? '#ff4d4f'
                  : inputValue.trim()
                    ? '#2563EB'
                    : '#d9d9d9',
                borderRadius: '50%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                cursor: loading || isSearching || !inputValue.trim() ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s',
              }}
              onClick={loading || isSearching ? handleCancel : handleSendMessage}
              onMouseEnter={e => {
                if (!loading && !isSearching && inputValue.trim()) {
                  e.currentTarget.style.background = '#1d4ed8'
                }
              }}
              onMouseLeave={e => {
                if (!loading && !isSearching && inputValue.trim()) {
                  e.currentTarget.style.background = '#2563EB'
                }
              }}
            >
              {loading || isSearching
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
                    <SendOutlined style={{ color: 'white', fontSize: '16px' }} />
                  )}
            </div>
          </div>
        </div>

        {/* 附件列表显示 */}
        {attachmentList.length > 0 && (
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
            {isUploading ? '正在上传' : '已选择'}
            {' '}
            {attachmentList.length}
            {' '}
            个文件
            {uploadedFiles.length > 0 && ` (${uploadedFiles.length} 个已上传)`}
            ：
            {attachmentList.map((file: any) => (
              <span key={file.uid || file.name} style={{ marginLeft: '8px' }}>
                {file.name}
                {isUploading && <span style={{ color: '#1890ff' }}> (上传中...)</span>}
              </span>
            ))}
          </div>
        )}

        {/* 联网搜索状态显示 */}
        {isNetworkSearch && !isSearching && (
          <div style={{ marginTop: '4px', fontSize: '12px', color: '#1890ff' }}>
            🌐 联网搜索已开启
          </div>
        )}

        {/* 联网搜索进行中提示 */}
        {isSearching && (
          <div style={{ marginTop: '4px', fontSize: '12px', color: '#ff7a00', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div
              style={{
                width: '12px',
                height: '12px',
                border: '2px solid #ff7a00',
                borderTop: '2px solid transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }}
            />
            🔍 联网搜索中...
          </div>
        )}

        {/* 选中数据库状态显示 */}
        {selectedDbName && (
          <div style={{ marginTop: '4px', fontSize: '12px', color: '#52c41a' }}>
            🗄️ 已选择数据库:
{' '}
{selectedDbName}
          </div>
        )}
      </div>

      <Suspense fallback={<Loading />}>
        <RunnerCode />
      </Suspense>

      {/* 数据库选择弹窗 */}
      <Modal
        title="选择数据库"
        open={showDbModal}
        onOk={handleDbSelectConfirm}
        onCancel={handleDbSelectCancel}
        confirmLoading={dbLoading}
        width={500}
        okText="确认选择"
        cancelText="取消"
      >
        {dbLoading
? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ marginBottom: '16px' }}>正在加载数据库列表...</div>
          </div>
        )
: (
          <div style={{ padding: '20px 0' }}>
            <div style={{ marginBottom: '16px', color: '#666' }}>
              请选择要使用的数据库：
            </div>
            <Space direction="vertical" style={{ width: '100%' }}>
              {dbList.map((db) => (
                <div
                  key={db.db_id}
                  onClick={() => {
                    // 如果当前已选中，则取消选中；否则选中
                    setSelectedDbName(selectedDbName === db.name ? null : db.name)
                  }}
                  style={{
                    padding: '12px 16px',
                    border: '1px solid #d9d9d9',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    backgroundColor: selectedDbName === db.name ? '#e6f4ff' : '#fff',
                    borderColor: selectedDbName === db.name ? '#1677ff' : '#d9d9d9',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                  onMouseEnter={(e) => {
                    if (selectedDbName !== db.name) {
                      e.currentTarget.style.backgroundColor = '#f5f5f5'
                      e.currentTarget.style.borderColor = '#b7b7b7'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedDbName !== db.name) {
                      e.currentTarget.style.backgroundColor = '#fff'
                      e.currentTarget.style.borderColor = '#d9d9d9'
                    }
                  }}
                >
                  <div
                    style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      border: '2px solid',
                      borderColor: selectedDbName === db.name ? '#1677ff' : '#d9d9d9',
                      backgroundColor: selectedDbName === db.name ? '#1677ff' : 'transparent',
                      marginRight: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {selectedDbName === db.name && (
                      <div
                        style={{
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          backgroundColor: '#fff',
                        }}
                      />
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <span style={{ fontWeight: '500', color: selectedDbName === db.name ? '#1677ff' : '#000' }}>
                      {db.name}
                    </span>
                  </div>
                </div>
              ))}
            </Space>

            {dbList.length === 0 && !dbLoading && (
              <div style={{ textAlign: 'center', color: '#999', padding: '20px' }}>
                暂无可用数据库
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
