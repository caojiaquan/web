# NewChat Service

NewChat Service 是专为工艺参数分析聊天功能设计的独立服务，与通用的 chatService 分离，便于后续扩展特定的分析功能。

## 功能特性

### 🚀 核心功能

- **流式聊天**：支持实时流式响应
- **工艺分析**：专门针对工艺参数优化的智能分析
- **图表生成**：自动生成分析图表
- **报告生成**：生成详细的分析报告
- **会话管理**：支持多会话的历史记录

### 📡 API 端点

- **基础地址**：`http://10.1.3.12:5173/api/new-chat/`
- **消息流式接口**：`POST /messages/stream`
- **图表生成**：`POST /charts/generate`
- **报告生成**：`POST /reports/generate`
- **会话管理**：`GET/POST /sessions`

## 接口使用

### 发送消息

```typescript
await newChatService.sendMessage({
  content: "分析这组工艺参数的优化方案",
  sessionId: "session-123", // 可选
  analysisType: "process", // 'process' | 'performance' | 'optimization'
  context: {
    fileId: "file-456",
    dataType: "process-parameters",
    parameters: {
      temperature: 180,
      pressure: 2.5
    }
  }
}, callbacks, abortSignal)
```

### 生成图表

```typescript
const chartData = await newChatService.generateChart({
  sessionId: "session-123",
  chartType: "bar", // 'bar' | 'line' | 'scatter' | 'heatmap'
  parameters: {
    analysisType: "process-correlation",
    dataRange: "last-30-days"
  }
})
```

### 生成报告

```typescript
const report = await newChatService.generateReport({
  sessionId: "session-123",
  reportType: "detailed", // 'summary' | 'detailed' | 'comparison'
  parameters: {
    analysisType: "performance-optimization",
    includeCharts: true
  }
})
```

## 数据类型

### NewChatMessage

```typescript
interface NewChatMessage {
  id?: string
  content: string
  role: 'user' | 'assistant'
  timestamp?: string
  sessionId?: string
}
```

### SendNewChatMessageRequest

```typescript
interface SendNewChatMessageRequest {
  content: string
  sessionId?: string
  analysisType?: 'process' | 'performance' | 'optimization'
  context?: {
    fileId?: string
    dataType?: string
    parameters?: Record<string, any>
  }
}
```

## Mock 模式

通过设置 `USE_MOCK_API = true` 启用 Mock 模式，用于本地开发和测试：

- 提供不同分析类型的模拟响应
- 模拟流式输出效果
- 生成示例图表和报告数据

### Mock 响应示例

**工艺参数分析 (analysisType: 'process')**：
- 温度、压力、时间参数的优化建议
- 预期质量提升预测

**性能指标分析 (analysisType: 'performance')**：
- 各指标间的关联性分析
- 性能优化建议

**优化方案 (analysisType: 'optimization')**：
- 多目标优化方案对比
- 效率和质量平衡建议

## 与 ChatService 的区别

| 特性 | ChatService | NewChatService |
|------|-------------|----------------|
| 用途 | 通用聊天 | 工艺参数分析 |
| API端点 | `/api/chat/` | `/api/new-chat/` |
| 分析类型 | 无 | process/performance/optimization |
| 图表生成 | 无 | ✅ |
| 报告生成 | 无 | ✅ |
| 上下文信息 | 基础 | 工艺参数专用 |

## 配置

### 切换真实/Mock API

```typescript
// 在 newChat/index.ts 中修改
const USE_MOCK_API = false // false 使用真实接口，true 使用 Mock 数据
```

### 自定义分析类型

可以通过修改 `analysisType` 来获得不同类型的分析响应：

- `process`: 工艺参数优化分析
- `performance`: 性能指标关联分析  
- `optimization`: 多目标优化建议

## 未来扩展

- 支持更多分析类型
- 集成机器学习模型
- 实时数据对接
- 高级可视化图表
- 批量数据处理
