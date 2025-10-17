import type { SSEOutput, XReadableStream } from '@/utils/stream'
import type { ChatUploadResponse } from '../chatUpload'
import { useUserStore } from '@/store/user'
import { StreamBuffer } from '@/utils/streamBuffer'
import { BaseApiService } from '../base'

// 配置是否使用 Mock 模式（开发时可以设置为 true）
const USE_MOCK_API = false // 改为 false 即可使用真实 API

export interface Message {
  id?: string
  content: string
  role: 'user' | 'assistant'
  timestamp?: string
  conversationId?: string
}

export interface Conversation {
  id?: string
  title?: string
  messages: Message[]
  createdAt?: string
  updatedAt?: string
  timestamp?: string
  create_time?: string
  file_type?: string
  filepath?: string
  message_count?: number
  update_time?: string
}

export interface SendMessageRequest {
  content: string
  history: Message[]
  conversationId?: string
  model?: string
  temperature?: number
  attachments?: ChatUploadResponse[] // 文件路径数组
  db_name?: string
  filepath?: string
}

export interface SendMessageResponse {
  message: Message
  conversation: Conversation
}

export interface StreamChatCallbacks {
  onStart?: () => void
  onUpdate?: (content: string) => void
  onSuccess?: (message: Message, conversation: Conversation) => void
  onError?: (error: Error) => void
}

export interface SaveConversationRequest {
  user_id: string
  conversation_id: string
  filepath?: string // 添加 filepath 字段，用于文件路径驱动的会话
  messages: Message[]
}

class ChatService extends BaseApiService {
  constructor() {
    super('/api/chat/')
  }

  /**
   * 保存当前对话
   */
  async saveConversation(request: SaveConversationRequest): Promise<any> {
    if (USE_MOCK_API) {
      return this.saveConversationMock(request)
    }
    const response = await this.post<{ data: any }>('history/save', request)
    return response.data
  }

  private async saveConversationMock(request: SaveConversationRequest): Promise<any> {
    return {
      data: request.conversation_id,
    }
  }

  /**
   * 发送消息（流式响应）
   */
  async sendMessage(
    data: SendMessageRequest,
    callbacks?: StreamChatCallbacks,
    abortSignal?: AbortSignal,
  ): Promise<XReadableStream<SSEOutput>> {
    if (USE_MOCK_API) {
      return this.sendMessageMock(data, callbacks, abortSignal)
    }

    // 真实的流式 API 调用
    return this.sendMessageReal(data, callbacks, abortSignal)
  }

  /**
   * 真实的流式 API 调用
   */
  private async sendMessageReal(
    data: SendMessageRequest,
    callbacks?: StreamChatCallbacks,
    abortSignal?: AbortSignal,
  ): Promise<XReadableStream<SSEOutput>> {
    try {
      const request = {
        cur_res_id: Math.random().toString(36).substring(2, 15),
        history: data.history,
        query: data.content,
        meta: {
          db_name: data.db_name || null,
          distanceThreshold: 0,
          enable_reranker: false,
          enable_retrieval: true,
          history_round: 3,
          maxQueryCount: 20,
          selectedKB: 5,
          show_assistant: true,
          stream: true,
          topK: 10,
          summary_title: true,
          use_graph: false,
          use_web: false,
          user_id: useUserStore.getState().userId,
        },
      }
      const response = await fetch(`${this.baseURL}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        body: JSON.stringify(request),
        signal: abortSignal,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      if (!response.body) {
        throw new Error('Response body is null')
      }

      // 使用StreamBuffer处理原始流，实现匀速输出
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let accumulatedContent = '' // 累积的响应内容
      let streamBuffer: StreamBuffer | null = null

      const wrappedStream = new ReadableStream<SSEOutput>({
        start: async (controller) => {
          callbacks?.onStart?.()

          // 创建流式缓冲器
          streamBuffer = new StreamBuffer({
            displayInterval: 50, // 50ms 间隔
            charsPerStep: 1, // 每次显示1个字符
            onUpdate: (content: string) => {
              // 通过callbacks通知上层更新内容
              callbacks?.onUpdate?.(content)

              // 构造 SSE 格式的输出
              const sseOutput: SSEOutput = {
                event: 'delta',
                data: JSON.stringify({ response: content }),
              }
              controller.enqueue(sseOutput)
            },
            onComplete: async () => {
              // 流式显示完成
              controller.close()

              const conversationId = data.conversationId || `chat_${Date.now()}`
              // 创建包含实际内容的完成消息，需要判断是否是新对话
              const savedConversation = await this.saveConversation({
                user_id: useUserStore.getState().userId || '',
                conversation_id: conversationId,
                messages: data.history.concat({
                  role: 'user',
                  content: data.content,
                }, {
                  role: 'assistant',
                  content: accumulatedContent,
                }),
                filepath: data.filepath,
              })

              // 兼容新建的场景，将返回的 filepath 保存到本地
              localStorage.setItem('currentFilepath', savedConversation.filepath)

              const finalMessage: Message = {
                id: `msg_${Date.now()}`,
                content: accumulatedContent || '响应已完成',
                role: 'assistant',
                timestamp: new Date().toISOString(),
                conversationId,
              }

              const conversation: Conversation = {
                id: conversationId,
                title: data.content,
                messages: data.history.concat(finalMessage),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                filepath: `/conversations/${conversationId}`, // 为新对话生成 filepath
              }

              callbacks?.onSuccess?.(finalMessage, conversation)
            },
          })

          try {
            while (true) {
              const { done, value } = await reader.read()

              if (done) {
                console.log('Stream ended')
                break
              }

              // 解码数据
              const chunk = decoder.decode(value, { stream: true })
              buffer += chunk
              console.log('Raw chunk received:', chunk)
              console.log('Current buffer:', buffer)

              // 按行分割处理
              const lines = buffer.split('\n')
              buffer = lines.pop() || '' // 保留最后一个不完整的行

              for (const line of lines) {
                const trimmedLine = line.trim()
                if (!trimmedLine)
                  continue

                console.log('Processing line:', trimmedLine)

                try {
                  // 尝试解析为 JSON
                  const data = JSON.parse(trimmedLine)
                  console.log('Parsed JSON:', data)

                  // 处理不同的数据格式
                  if (data.response) {
                    console.log('Found response:', data.response)
                    accumulatedContent = data.response // 更新累积内容
                    streamBuffer.setFullContent(accumulatedContent)
                  }
                  else if (data.content) {
                    console.log('Found content:', data.content)
                    accumulatedContent = data.content // 更新累积内容
                    streamBuffer.setFullContent(accumulatedContent)
                  }
                  else if (data.delta) {
                    console.log('Found delta:', data.delta)
                    accumulatedContent += data.delta // 追加增量内容
                    streamBuffer.setFullContent(accumulatedContent)
                  }
                  else {
                    console.log('Unknown data format:', data)
                  }
                }
                catch (e) {
                  console.log('Failed to parse line as JSON:', trimmedLine, e)

                  // 可能是纯文本流
                  if (trimmedLine) {
                    accumulatedContent += trimmedLine // 累积纯文本内容
                    streamBuffer.setFullContent(accumulatedContent)
                  }
                }
              }
            }

            // 处理剩余的 buffer
            if (buffer.trim()) {
              console.log('Processing remaining buffer:', buffer)
              try {
                const data = JSON.parse(buffer)
                if (data.response) {
                  accumulatedContent = data.response
                  streamBuffer.setFullContent(accumulatedContent)
                }
              }
              catch (e) {
                console.log('Failed to parse remaining buffer:', e)
                if (buffer.trim()) {
                  accumulatedContent += buffer.trim()
                  streamBuffer.setFullContent(accumulatedContent)
                }
              }
            }

            // 标记流式接收完成
            streamBuffer.markComplete()
          }
          catch (error) {
            console.error('Stream processing error:', error)
            streamBuffer?.destroy()
            callbacks?.onError?.(error as Error)
            controller.error(error)
          }
          finally {
            reader.releaseLock()
          }
        },
      }) as XReadableStream<SSEOutput>

      // 添加异步迭代器支持
      wrappedStream[Symbol.asyncIterator] = async function* () {
        const reader = this.getReader()
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done)
              break
            if (value)
              yield value
          }
        }
        finally {
          reader.releaseLock()
        }
      }

      return wrappedStream
    }
    catch (error) {
      callbacks?.onError?.(error as Error)
      throw error
    }
  }

  /**
   * Mock 流式响应 - 用于本地测试
   * 使用 StreamBuffer 实现真正的匀速输出
   */
  private async sendMessageMock(
    data: SendMessageRequest,
    callbacks?: StreamChatCallbacks,
    abortSignal?: AbortSignal,
  ): Promise<XReadableStream<SSEOutput>> {
    const messageId = `msg_${Date.now()}`
    const conversationId = data.conversationId || `conv_${Date.now()}`

    // 根据用户输入生成智能回复
    const mockResponse = this.generateMockResponse(data.content)
    const fullContent = mockResponse.join('')

    // 创建流式缓冲器，实现固定频率输出
    let streamBuffer: StreamBuffer | null = null

    // 创建一个模拟的流式响应
    const stream = new ReadableStream<SSEOutput>({
      start: async (controller) => {
        callbacks?.onStart?.()

        // 创建流式缓冲器
        streamBuffer = new StreamBuffer({
          displayInterval: 50, // 50ms 间隔
          charsPerStep: 1, // 每次显示1个字符
          onUpdate: (content: string) => {
            // 检查中断信号
            if (abortSignal?.aborted) {
              controller.error(new Error('Request aborted'))
              return
            }

            // 构造 SSE 格式的数据
            const sseData: SSEOutput = {
              event: 'delta',
              data: JSON.stringify({
                id: messageId,
                content,
                role: 'assistant',
                conversationId,
                delta: content.slice(-1), // 最后一个字符作为delta
              }),
            }

            controller.enqueue(sseData)
            callbacks?.onUpdate?.(content)
          },
          onComplete: async () => {
            // 流式显示完成，发送结束信号
            const finalMessage: Message = {
              id: messageId,
              content: fullContent,
              role: 'assistant',
              timestamp: new Date().toISOString(),
              conversationId,
            }

            const userMessage: Message = {
              id: `msg_user_${Date.now()}`,
              content: data.content,
              role: 'user',
              timestamp: new Date().toISOString(),
              conversationId,
            }

            let title = ''
            if (!data.conversationId) {
              // 新对话，生成标题
              title = data.content
            } else {
              // 现有对话，尝试获取现有标题
              try {
                const existingConversation = await this.getConversation(data.conversationId)
                title = existingConversation.title || ''
              } catch {
                // 如果获取失败，保持空标题
                title = ''
              }
            }

            const conversation: Conversation = {
              id: conversationId,
              title,
              messages: data.conversationId ? [] : [userMessage, finalMessage],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              filepath: `/conversations/${conversationId}`, // 为新对话生成 filepath
            }

            const endData: SSEOutput = {
              event: 'done',
              data: JSON.stringify({
                message: finalMessage,
                conversation,
              }),
            }

            controller.enqueue(endData)
            callbacks?.onSuccess?.(finalMessage, conversation)
            controller.close()
          },
        })

        // 模拟接收完整内容（可以是分批接收）
        streamBuffer.setFullContent(fullContent)

        // 模拟接收完成
        setTimeout(() => {
          streamBuffer?.markComplete()
        }, 200) // 200ms 后标记接收完成
      },
    }) as XReadableStream<SSEOutput>

    // 添加异步迭代器支持
    stream[Symbol.asyncIterator] = async function* () {
      const reader = this.getReader()
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done)
            break
          if (value)
            yield value
        }
      }
      finally {
        reader.releaseLock()
      }
    }

    return stream
  }

  /**
   * 根据用户输入生成智能的 Mock 回复
   */
  private generateMockResponse(userInput: string): string[] {
    const input = userInput.toLowerCase()

    if (input.includes('你好') || input.includes('hello') || input.includes('hi')) {
      return [
        '你好！',
        '我是AI助手，',
        '很高兴见到您！',
        '\n\n',
        '请问有什么',
        '我可以帮助您的吗？',
      ]
    }

    if (input.includes('编程') || input.includes('代码') || input.includes('开发')) {
      return [
        '关于编程，',
        '我可以帮助您：',
        '\n\n',
        '• 解答编程问题',
        '\n• 代码调试',
        '\n• 技术选型建议',
        '\n• 最佳实践指导',
        '\n\n',
        '请详细描述',
        '您遇到的问题。',
      ]
    }

    if (input.includes('react') || input.includes('前端')) {
      return [
        '关于React开发，',
        '我可以协助您：',
        '\n\n',
        '🔧 组件设计',
        '\n📊 状态管理',
        '\n⚡ 性能优化',
        '\n🎨 UI组件库',
        '\n\n',
        '有什么具体问题',
        '需要解决吗？',
      ]
    }

    if (input.includes('流式') || input.includes('stream')) {
      return [
        '流式处理是个',
        '很棒的功能！',
        '\n\n',
        '它可以：',
        '\n• 实时显示响应',
        '\n• 提升用户体验',
        '\n• 减少等待时间',
        '\n\n',
        '就像您现在看到的',
        '这个打字效果一样！',
        '✨',
      ]
    }

    if (input.includes('如何') || input.includes('怎么')) {
      return [
        '这是一个很好的问题！',
        '\n\n',
        '让我为您详细解答：',
        '\n\n',
        '📝 首先，',
        '我们需要分析',
        '具体的场景',
        '\n\n',
        '🔍 然后，',
        '找到最佳的解决方案',
        '\n\n',
        '您能提供更多',
        '具体信息吗？',
      ]
    }

    // 默认回复
    return [
      '感谢您的提问！',
      '\n\n',
      '我正在思考',
      '如何更好地',
      '回答您的问题...',
      '\n\n',
      '💭 ',
      '根据您的描述，',
      '\n\n',
      '我建议我们可以',
      '从以下几个方面',
      '来讨论：',
      '\n\n',
      '• 问题分析',
      '\n• 解决方案',
      '\n• 实施建议',
      '\n\n',
      '请告诉我更多',
      '相关信息！',
    ]
  }

  /**
   * 获取对话列表
   */
  async getConversations(): Promise<Conversation[]> {
    if (USE_MOCK_API) {
      return this.getConversationsMock()
    }
    const userId = useUserStore.getState().userId
    const response = await this.get<Conversation[]>(`history/list/${userId}`)
    return response.data
  }

  private async getConversationsMock(): Promise<Conversation[]> {
    // 模拟延迟
    await new Promise(resolve => setTimeout(resolve, 200))

    return [
      {
        id: 'conv_1',
        title: 'AI助手使用指南',
        messages: [{
          role: 'user',
          content: '你好，我想了解一下AI助手的功能',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        }, {
          role: 'assistant',
          content: '你好！我是AI助手，很高兴为您服务。我可以帮助您回答问题、提供建议、协助解决问题等。请问有什么我可以帮助您的吗？',
          timestamp: new Date(Date.now() - 3599000).toISOString(),
        }],
        createdAt: new Date(Date.now() - 86400000).toISOString(), // 1天前
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
        filepath: '/conversations/conv_1',
      },
      {
        id: 'conv_2',
        title: '编程问题咨询',
        messages: [{
          role: 'user',
          content: '你好，我想了解一下编程问题',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        }, {
          role: 'assistant',
          content: '你好！我是AI助手，很高兴为您服务。我可以帮助您回答问题、提供建议、协助解决问题等。请问有什么我可以帮助您的吗？',
          timestamp: new Date(Date.now() - 3599000).toISOString(),
        }],
        createdAt: new Date(Date.now() - 172800000).toISOString(), // 2天前
        updatedAt: new Date(Date.now() - 172800000).toISOString(),
        filepath: '/conversations/conv_2',
      },
      {
        id: 'conv_3',
        title: '生活小贴士',
        messages: [{
          role: 'user',
          content: '你好，我想了解一下生活小贴士',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        }, {
          role: 'assistant',
          content: '你好！我是AI助手，很高兴为您服务。我可以帮助您回答问题、提供建议、协助解决问题等。请问有什么我可以帮助您的吗？',
          timestamp: new Date(Date.now() - 3599000).toISOString(),
        }],
        createdAt: new Date(Date.now() - 259200000).toISOString(), // 3天前
        updatedAt: new Date(Date.now() - 259200000).toISOString(),
        filepath: '/conversations/conv_3',
      },
    ]
  }

  /**
   * 获取单个对话详情
   */
  async getConversation(filepath: string): Promise<Conversation> {
    if (USE_MOCK_API) {
      return this.getConversationMock(filepath)
    }
    const response = await this.post<Conversation>(`history/content/by-filepath`, filepath)
    return response.data
  }

  private async getConversationMock(filepath: string): Promise<Conversation> {
    // 模拟延迟
    await new Promise(resolve => setTimeout(resolve, 150))

    const conversation = await this.getConversationsMock()
    return conversation.find((conversation: any) => conversation.filepath === filepath) || {
      id: filepath.replace(/\W/g, '_'), // 从 filepath 生成 ID
      title: '新对话',
      messages: [],
      timestamp: new Date().toISOString(),
      file_type: 'text',
      filepath, // 确保返回 filepath
    }
  }

  /**
   * 创建新对话 - Mock 版本
   */
  async createConversation(title: string): Promise<Conversation> {
    return this.createConversationMock(title)
  }

  private async createConversationMock(title: string): Promise<Conversation> {
    // 模拟延迟
    await new Promise(resolve => setTimeout(resolve, 100))

    return {
      id: `conv_${Date.now()}`,
      title,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  }

  /**
   * 更新对话标题
   */
  async updateConversationTitle(conversationId: string, title: string): Promise<Conversation> {
    if (USE_MOCK_API) {
      return this.updateConversationTitleMock(conversationId, title)
    }
    const response = await this.put<Conversation>(`/conversations/${conversationId}`, { title })
    return response.data
  }

  private async updateConversationTitleMock(conversationId: string, title: string): Promise<Conversation> {
    // 模拟延迟
    await new Promise(resolve => setTimeout(resolve, 100))

    return {
      id: conversationId,
      title,
      messages: [],
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    }
  }

  /**
   * 删除对话
   */
  async deleteConversation(file_path: string, user_id: string): Promise<void> {
    if (USE_MOCK_API) {
      return this.deleteConversationMock(file_path)
    }
    await this.delete(`history/delete?filepath=${file_path}&user_id=${user_id}`)
  }

  private async deleteConversationMock(conversationId: string): Promise<void> {
    // 模拟延迟
    await new Promise(resolve => setTimeout(resolve, 100))
    console.log(`Mock: 删除对话 ${conversationId}`)
  }

  /**
   * 清空对话消息
   */
  async clearConversation(conversationId: string): Promise<void> {
    await this.delete(`/conversations/${conversationId}/messages`)
  }

  /**
   * 获取对话消息历史
   */
  async getMessages(conversationId: string, page = 1, pageSize = 20): Promise<Message[]> {
    const response = await this.get<Message[]>(`/conversations/${conversationId}/messages`, {
      page,
      pageSize,
    })
    return response.data
  }

  /**
   * 删除单条消息
   */
  async deleteMessage(messageId: string): Promise<void> {
    await this.delete(`/messages/${messageId}`)
  }

  /**
   * 重新生成回答
   */
  async regenerateResponse(messageId: string): Promise<Message> {
    const response = await this.post<Message>(`/messages/${messageId}/regenerate`)
    return response.data
  }
}

export const chatService = new ChatService()
