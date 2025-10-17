import type { SSEOutput, XReadableStream } from '@/utils/stream'
import { BaseApiService } from '../base'

// 配置是否使用 Mock 模式（开发时可以设置为 true）
const USE_MOCK_API = false // 改为 false 即可使用真实 API

export interface NewChatMessage {
  id?: string
  content: string
  role: 'user' | 'assistant'
  timestamp?: string
  sessionId?: string
}

export interface NewChatSession {
  id?: string
  title?: string
  createdAt?: string
  updatedAt?: string
}

export interface SendNewChatMessageRequest {
  content: string
  file_path?: string
  sessionId?: string
  // 可以添加NewChat特有的参数
  analysisType?: 'process' | 'performance' | 'optimization'
  context?: {
    fileId?: string
    dataType?: string
    parameters?: Record<string, any>
  }
}

export interface SaveNewChatSessionRequest {
  session: NewChatSession
}

export interface StreamNewChatCallbacks {
  onStart?: () => void
  onUpdate?: (content: string) => void
  onSuccess?: (
    message: NewChatMessage,
    session?: NewChatSession
  ) => Promise<void> | void
  onError?: (error: Error) => void
}

class NewChatService extends BaseApiService {
  constructor() {
    // 使用代理路径，避免跨域问题
    super('/api/new-chat')
  }

  /**
   * 获取会话列表 - 暂时简化实现
   */
  async getSessions(): Promise<{ data: NewChatSession[] }> {
    // Mock 数据
    return {
      data: [
        {
          id: 'session-1',
          title: '工艺参数优化分析',
          createdAt: '2024-01-01T10:00:00Z',
          updatedAt: '2024-01-01T10:30:00Z',
        },
      ],
    }
  }

  /**
   * 保存会话 - 暂时简化实现
   */
  async saveSession(request: SaveNewChatSessionRequest): Promise<any> {
    return { data: request.session }
  }

  /**
   * 发送消息（流式响应）
   */
  async sendMessage(
    data: SendNewChatMessageRequest,
    callbacks?: StreamNewChatCallbacks,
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
    data: SendNewChatMessageRequest,
    callbacks?: StreamNewChatCallbacks,
    abortSignal?: AbortSignal,
  ): Promise<XReadableStream<SSEOutput>> {
    try {
      // 构建请求体，使用简单的 {query: 'xxx'} 格式
      // const requestBody = {
      //   query: data.content,
      // }

      // const response = await fetch(`${this.baseURL}/query`, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Accept': 'text/event-stream',
      //     'Cache-Control': 'no-cache',
      //   },
      //   body: JSON.stringify(requestBody),
      //   signal: abortSignal,
      // })

      // 如果报错 loc body 格式不对，改 form 方式提交内容
      const response = await fetch(`${this.baseURL}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        body: `query=${encodeURIComponent(data.content)}&file_path=${encodeURIComponent(data.file_path || '')}`,
        signal: abortSignal,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      if (!response.body) {
        throw new Error('Response body is null')
      }

      // 直接处理原始流，实时更新
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let accumulatedContent = '' // 累积的响应内容

      const wrappedStream = new ReadableStream<SSEOutput>({
        start: async (controller) => {
          callbacks?.onStart?.()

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

              // 直接处理整个buffer，不按行分割以避免丢失换行符
              if (buffer) {
                console.log('Processing buffer:', buffer)

                try {
                  // 尝试解析为 JSON
                  const data = JSON.parse(buffer)
                  console.log('Parsed JSON:', data)

                  // 处理不同的数据格式
                  if (data.response) {
                    console.log('Found response:', data.response)
                    accumulatedContent = data.response // 更新累积内容
                    callbacks?.onUpdate?.(accumulatedContent)
                  }
                  else if (data.content) {
                    console.log('Found content:', data.content)
                    accumulatedContent = data.content // 更新累积内容
                    callbacks?.onUpdate?.(accumulatedContent)
                  }
                  else if (data.delta) {
                    console.log('Found delta:', data.delta)
                    accumulatedContent += data.delta // 追加增量内容
                    callbacks?.onUpdate?.(accumulatedContent)
                  }
                  else {
                    console.log('Unknown data format:', data)
                  }

                  // 成功解析后清空buffer
                  buffer = ''
                }
                catch (e) {
                  console.log('Failed to parse buffer as JSON:', buffer, e)

                  // 如果不是完整的JSON，可能还在接收中，保持buffer等待更多数据
                  // 但如果buffer太大，可能需要按行处理
                  // if (buffer.length > 10000) {
                  //   console.log('Buffer too large, processing as text')
                  //   accumulatedContent += buffer
                  //   callbacks?.onUpdate?.(accumulatedContent)
                  //   buffer = ''
                  // }
                  accumulatedContent += buffer
                  callbacks?.onUpdate?.(accumulatedContent)
                  buffer = ''
                }
              }
            }

            // 处理剩余的 buffer
            if (buffer) {
              console.log('Processing remaining buffer:', buffer)
              try {
                const data = JSON.parse(buffer)
                if (data.response) {
                  accumulatedContent = data.response
                  callbacks?.onUpdate?.(accumulatedContent)
                }
                else if (data.content) {
                  accumulatedContent = data.content
                  callbacks?.onUpdate?.(accumulatedContent)
                }
              }
              catch (e) {
                console.log('Failed to parse remaining buffer:', e)
                // 如果不是JSON，作为纯文本处理，保留原始内容包括换行符
                accumulatedContent += buffer
                callbacks?.onUpdate?.(accumulatedContent)
              }
            }

            // 创建包含实际内容的完成消息
            const sessionId = data.sessionId || `session_${Date.now()}`
            const finalMessage: NewChatMessage = {
              id: `msg_${Date.now()}`,
              content: accumulatedContent || '响应已完成',
              role: 'assistant',
              timestamp: new Date().toISOString(),
              sessionId,
            }

            const session: NewChatSession = {
              id: sessionId,
              title: `${data.content.slice(0, 20)}...`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }

            callbacks?.onSuccess?.(finalMessage, session)
            controller.close()
          }
          catch (error) {
            console.error('Stream processing error:', error)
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
   * Mock 模式的流式响应 - 直接参照 chatService 实现
   */
  private async sendMessageMock(
    data: SendNewChatMessageRequest,
    callbacks?: StreamNewChatCallbacks,
    abortSignal?: AbortSignal,
  ): Promise<XReadableStream<SSEOutput>> {
    const messageId = `msg_${Date.now()}`
    const sessionId = data.sessionId || `session_${Date.now()}`

    // Mock 不同类型的响应内容（支持丰富的 Markdown 格式）
    const getResponseContent = () => {
      const randomType = Math.floor(Math.random() * 4)

      switch (randomType) {
        case 0:
          return `# 📊 工艺参数优化分析报告
<AgengName>标题000</AgengName>
## 分析概述
基于您提供的数据，我对工艺参数进行了全面分析。以下是详细的优化建议：

### 🎯 关键发现
要想让**性能A < 5**，成分配比应满足以下条件：

| 成分 | 推荐范围 | 当前值 | 优化方向 |
|------|----------|--------|----------|
| 成分a | 8.5-10.0 | 7.2 | ⬆️ 增加 |
| 成分b | ≥0.45 | 0.32 | ⬆️ 增加 |
| 成分c | 3.0-4.0 | 4.5 | ⬇️ 减少 |
| 成分d | 2.0-2.5 | 2.1 | ✅ 维持 |
<AgengName>标题111</AgengName>
### 💡 优化建议
\`\`\`python
# 推荐的工艺参数设置
optimal_params = {
    "component_a": 9.2,
    "component_b": 0.48,
    "component_c": 3.5,
    "component_d": 2.2
}
\`\`\`

> **参考样本**: 样本2(性能A=4.5)和样本5(性能A=3.7)均符合优化条件`

        case 1:
          return `# 📈 性能指标关联性研究
<AgengName>标题001</AgengName>
## 🔍 深度关联分析

通过机器学习算法分析，发现各性能指标间存在以下**显著关联**：

### 相关性矩阵
\`\`\`
强度 ←→ 密度     相关系数: 0.85 (强正相关)
韧性 ←→ 温度     相关系数: 0.72 (正相关)  
硬度 ←→ 压力     相关系数: 0.68 (正相关)
表面质量 ←→ 时间  相关系数: 0.45 (中等相关)
\`\`\`

### 🎯 最优工艺窗口
- **温度控制**: 190°C ± 5°C (韧性最佳平衡点)
- **压力范围**: 2.5-3.0 MPa (确保硬度要求)
- **时间控制**: 15-20分钟 (表面质量最优)
<AgengName>标题111</AgengName>
### 🚀 多目标优化策略
1. **主要目标**: 强度 > 500 MPa
2. **约束条件**: 韧性 > 15 J/cm²
3. **优化算法**: 遗传算法 + 模拟退火

> ⚠️ **注意**: 温度和压力之间存在交互效应，需要同时优化`

        case 2:
          return `# 🎯 多目标优化解决方案
<AgengName>标题002</AgengName>
## 💼 业务场景分析
根据您的工艺要求，我为您设计了两套完整的优化方案：

---

## 🚀 方案A: 效率优先型

### 📋 工艺参数
| 参数 | 设定值 | 理论依据 | 预期效果 |
|------|--------|----------|----------|
| 🌡️ 温度 | **185°C** | 热力学最优点 | 反应速率 +15% |
| 🔧 压力 | **2.8 MPa** | 传质强化 | 传质效率 +12% |
| ⏱️ 时间 | **18 分钟** | 动力学分析 | 生产效率 +22% |

### 📊 成本效益分析
\`\`\`
能耗降低: 15%
产能提升: 22%
投资回报: 6个月
\`\`\`

---

## 🏆 方案B: 质量优先型

### 📋 工艺参数  
| 参数 | 设定值 | 理论依据 | 预期效果 |
|------|--------|----------|----------|
| 🌡️ 温度 | **195°C** | 质量稳定性 | 产品质量 +18% |
| 🔧 压力 | **2.6 MPa** | 均匀性优化 | 一致性 +25% |
| ⏱️ 时间 | **22 分钟** | 充分反应 | 合格率 +20% |
<AgengName>标题111</AgengName>
### 🎖️ 质量指标
- **强度提升**: +18%
- **缺陷率降低**: -35%
- **客户满意度**: +15%

## 🤔 选择建议
> **推荐**: 根据当前市场需求，建议采用**方案A**，在保证质量的前提下maximizing效率`

        default:
          return `# 🤖 工艺参数分析助手
<AgengName>标题003</AgengName>
## 👋 欢迎使用智能分析系统！

我已经成功加载您的工艺数据文件，包含以下信息：

### 📊 数据概览
- **成分变量**: 成分a, 成分b, 成分c, 成分d  
- **性能指标**: 性能a, 性能b
- **样本数量**: 1,247个有效数据点
- **数据完整性**: 98.5%
<AgengName>标题111</AgengName>
### 🔍 可以询问的问题类型：

#### 🎯 优化类问题
- \`"要想让性能A<5，成分配比应如何调整？"\`
- \`"如何优化工艺参数提高产品质量？"\`

#### 📈 关联分析  
- \`"成分b与性能的关系是什么？"\`
- \`"哪些因素对产品强度影响最大？"\`

#### 📋 预测分析
- \`"给定成分配比，预测产品性能如何？"\`
- \`"这个工艺参数组合的成功率是多少？"\`

### 💡 智能功能
- **实时分析**: 基于机器学习模型  
- **可视化图表**: 自动生成分析图表
- **优化建议**: AI驱动的参数推荐
- **风险评估**: 工艺稳定性分析

---
> 💬 **请输入您的问题，我将为您提供专业的工艺分析建议！**`
      }
    }

    const fullContent = getResponseContent()

    // 创建一个模拟的流式响应，直接实时更新

    // 创建一个模拟的流式响应
    const stream = new ReadableStream<SSEOutput>({
      start: async (controller) => {
        callbacks?.onStart?.()

        // 模拟逐字输出
        let currentIndex = 0
        const outputInterval = setInterval(() => {
          // 检查中断信号
          if (abortSignal?.aborted) {
            clearInterval(outputInterval)
            controller.error(new Error('Request aborted'))
            return
          }

          // 每次输出更多字符
          const charsPerStep = Math.min(5, fullContent.length - currentIndex)
          currentIndex += charsPerStep
          const currentContent = fullContent.slice(0, currentIndex)

          // 构造 SSE 格式的数据
          const sseData: SSEOutput = {
            event: 'delta',
            data: JSON.stringify({
              id: messageId,
              content: currentContent,
              role: 'assistant',
              sessionId,
              delta: fullContent.slice(currentIndex - charsPerStep, currentIndex),
            }),
          }

          controller.enqueue(sseData)
          callbacks?.onUpdate?.(currentContent)

          // 如果输出完成
          if (currentIndex >= fullContent.length) {
            clearInterval(outputInterval)

            // 流式显示完成，发送结束信号
            const finalMessage: NewChatMessage = {
              id: messageId,
              content: fullContent,
              role: 'assistant',
              timestamp: new Date().toISOString(),
              sessionId,
            }

            const session: NewChatSession = {
              id: sessionId,
              title: `${data.content.slice(0, 20)}...`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }

            const endData: SSEOutput = {
              event: 'done',
              data: JSON.stringify({
                message: finalMessage,
                session,
              }),
            }

            controller.enqueue(endData)
            callbacks?.onSuccess?.(finalMessage, session)
            controller.close()
          }
        }, 100) // 100ms 间隔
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
   * 生成图表数据 - 暂时简化实现
   */
  async generateChart(_data: {
    sessionId: string
    chartType: 'bar' | 'line' | 'scatter' | 'heatmap'
    parameters?: Record<string, any>
  }): Promise<{ data: any }> {
    // Mock 图表数据
    return {
      data: {
        title: '工艺参数关联分析图',
        type: 'bar',
        series: [
          { name: '质量指标', data: [85, 92, 78, 88] },
          { name: '效率指标', data: [78, 85, 92, 82] },
        ],
      },
    }
  }

  /**
   * 生成分析报告 - 暂时简化实现
   */
  async generateReport(_data: {
    sessionId: string
    reportType: 'summary' | 'detailed' | 'comparison'
    parameters?: Record<string, any>
  }): Promise<{ data: any }> {
    // Mock 报告数据
    return {
      data: {
        title: '工艺参数分析报告',
        summary: '基于历史数据分析，发现关键工艺参数的最优组合...',
        sections: [
          {
            title: '数据概览',
            content: '本次分析共处理 1,000+ 个数据点...',
          },
          {
            title: '关键发现',
            content: '温度和压力之间存在强相关性...',
          },
        ],
      },
    }
  }
}

// 导出服务实例
export const newChatService = new NewChatService()
