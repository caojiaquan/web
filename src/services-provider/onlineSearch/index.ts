import type { SSEOutput, XReadableStream } from '@/utils/stream'
import { useUserStore } from '@/store/user'
import { StreamBuffer } from '@/utils/streamBuffer'
import { ApiResponse, BaseApiService } from '../base'

export interface OnlineSearchRequest {
  query: string
}

export interface OnlineSearchChatRequest {
  query: string
  search_results: any
}

export interface OnlineSearchStreamCallbacks {
  onStart?: () => void
  onUpdate?: (content: string) => void
  onSuccess?: (content: string) => void
  onError?: (error: Error) => void
}

class OnlineSearchService extends BaseApiService {
  constructor() {
    super('/api/bochai')
  }

  /**
   * 联网搜索，直接返回结果
   */
  async onlineSearch(request: OnlineSearchRequest): Promise<ApiResponse<any>> {
    const response = await this.post<any>(`/api_search?query=${encodeURIComponent(request.query)}`, {})
    return response
  }

  /**
   * 联网搜索流式输出，先搜索再生成回答
   */
  async streamSearch(
    request: OnlineSearchChatRequest,
    callbacks?: OnlineSearchStreamCallbacks,
    abortSignal?: AbortSignal
  ): Promise<XReadableStream<SSEOutput>> {
    try {
      // 构建请求体
      const requestBody = {
        cur_res_id: Math.random().toString(36).substring(2, 15),
        query: request.query,
        search_results: request.search_results,
        meta: {
          stream: true,
          use_web: true,
          user_id: useUserStore.getState().userId,
        },
      }

      const response = await fetch(`${this.baseURL}/api_query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        body: JSON.stringify(requestBody),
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
              callbacks?.onSuccess?.(accumulatedContent)
            },
          })

          try {
            while (true) {
              const { done, value } = await reader.read()

              if (done) {
                console.log('Online search stream ended')
                break
              }

              // 解码数据
              const chunk = decoder.decode(value, { stream: true })
              buffer += chunk
              console.log('Raw online search chunk received:', chunk)

              // 按行分割处理
              const lines = buffer.split('\n')
              buffer = lines.pop() || '' // 保留最后一个不完整的行

              for (const line of lines) {
                const trimmedLine = line.trim()
                if (!trimmedLine) continue

                console.log('Processing online search line:', trimmedLine)

                try {
                  // 尝试解析为 JSON
                  const data = JSON.parse(trimmedLine)
                  console.log('Parsed online search JSON:', data)

                  // 处理不同的数据格式
                  if (data.response) {
                    console.log('Found online search response:', data.response)
                    accumulatedContent = data.response // 更新累积内容
                    streamBuffer.setFullContent(accumulatedContent)
                  } else if (data.content) {
                    console.log('Found online search content:', data.content)
                    accumulatedContent = data.content // 更新累积内容
                    streamBuffer.setFullContent(accumulatedContent)
                  } else if (data.delta) {
                    console.log('Found online search delta:', data.delta)
                    accumulatedContent += data.delta // 追加增量内容
                    streamBuffer.setFullContent(accumulatedContent)
                  } else {
                    console.log('Unknown online search data format:', data)
                  }
                } catch (e) {
                  console.log('Failed to parse online search line as JSON:', trimmedLine, e)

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
              console.log('Processing remaining online search buffer:', buffer)
              try {
                const data = JSON.parse(buffer)
                if (data.response) {
                  accumulatedContent = data.response
                  streamBuffer.setFullContent(accumulatedContent)
                }
              } catch (e) {
                console.log('Failed to parse remaining online search buffer:', e)
                if (buffer.trim()) {
                  accumulatedContent += buffer.trim()
                  streamBuffer.setFullContent(accumulatedContent)
                }
              }
            }

            // 标记流式接收完成
            streamBuffer.markComplete()
          } catch (error) {
            console.error('Online search stream processing error:', error)
            streamBuffer?.destroy()
            callbacks?.onError?.(error as Error)
            controller.error(error)
          } finally {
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
            if (done) break
            if (value) yield value
          }
        } finally {
          reader.releaseLock()
        }
      }

      return wrappedStream
    } catch (error) {
      callbacks?.onError?.(error as Error)
      throw error
    }
  }
}

export const onlineSearchService = new OnlineSearchService()
