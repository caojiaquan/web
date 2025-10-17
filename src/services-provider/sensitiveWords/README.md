# 敏感词管理 API 服务

这个服务提供了完整的敏感词管理功能，包括增删改查、批量操作、导入导出等功能。

## 数据结构

### SensitiveWord（敏感词实体）
```typescript
interface SensitiveWord {
  id: string
  content: string                    // 敏感词内容
  desensitizeRule: 'asterisk' | 'space'  // 脱敏规则：星号或空格
  category: 'political' | 'pornography' | 'violence' | 'custom'  // 敏感词类别
  enabled: boolean                   // 是否启用
  remark: string                     // 备注
  createdAt: string                  // 创建时间
  updatedAt: string                  // 更新时间
}
```

## API 接口

### 基础CRUD操作

```typescript
import { sensitiveWordsService } from '@/services-provider'

// 获取敏感词列表（分页）
const response = await sensitiveWordsService.getSensitiveWords({
  page: 1,
  pageSize: 10,
  category: 'political',  // 可选：按类别筛选
  enabled: true,          // 可选：按状态筛选
  keyword: '关键词'       // 可选：关键词搜索
})

// 获取所有敏感词（不分页）
const allWords = await sensitiveWordsService.getAllSensitiveWords()

// 获取单个敏感词详情
const word = await sensitiveWordsService.getSensitiveWordById('word-id')

// 创建敏感词
const newWord = await sensitiveWordsService.createSensitiveWord({
  content: '敏感词内容',
  desensitizeRule: 'asterisk',
  category: 'custom',
  enabled: true,
  remark: '备注信息'
})

// 更新敏感词
const updatedWord = await sensitiveWordsService.updateSensitiveWord('word-id', {
  content: '更新后的内容',
  enabled: false
})

// 删除敏感词
await sensitiveWordsService.deleteSensitiveWord('word-id')
```

### 状态管理

```typescript
// 切换敏感词启用/禁用状态
await sensitiveWordsService.toggleSensitiveWordStatus('word-id', true)
```

### 批量操作

```typescript
// 批量启用/禁用/删除
const result = await sensitiveWordsService.batchOperation({
  ids: ['id1', 'id2', 'id3'],
  action: 'enable'  // 'enable' | 'disable' | 'delete'
})

console.log(result.data.successCount)  // 成功操作的数量
console.log(result.data.failureCount)  // 失败操作的数量
```

### 工具功能

```typescript
// 检查敏感词是否存在
const checkResult = await sensitiveWordsService.checkSensitiveWordExists('某个词')
if (checkResult.data.exists) {
  console.log('敏感词已存在:', checkResult.data.word)
}

// 获取统计信息
const stats = await sensitiveWordsService.getSensitiveWordsStats()
console.log('总数:', stats.data.total)
console.log('启用数:', stats.data.enabled)
console.log('分类统计:', stats.data.categories)

// 导出敏感词
await sensitiveWordsService.exportSensitiveWords('json')  // 'json' | 'csv' | 'xlsx'

// 导入敏感词
const file = document.getElementById('fileInput').files[0]
const importResult = await sensitiveWordsService.importSensitiveWords(file, {
  skipDuplicates: true,
  overwrite: false
})
console.log('导入成功:', importResult.data.imported)
console.log('跳过重复:', importResult.data.skipped)
```

## 错误处理

所有API调用都返回标准的响应格式：

```typescript
interface ApiResponse<T> {
  success: boolean
  data: T
  message: string
  code?: number
}
```

使用示例：

```typescript
try {
  const response = await sensitiveWordsService.createSensitiveWord(data)
  if (response.success) {
    // 操作成功
    console.log('创建成功:', response.data)
  } else {
    // 业务错误
    console.error('创建失败:', response.message)
  }
} catch (error) {
  // 网络错误或其他异常
  console.error('请求失败:', error)
}
```

## 前端页面集成

敏感词管理页面 (`/pages/SensitiveWords/index.tsx`) 已经完全集成了API服务，提供：

- ✅ 分页表格展示
- ✅ 新增/编辑弹窗
- ✅ 删除确认
- ✅ 状态切换
- ✅ 加载状态
- ✅ 错误处理
- ✅ 自动刷新

## 服务端要求

服务端需要实现以下API端点：

- `GET /api/sensitive-words` - 获取敏感词列表（分页）
- `GET /api/sensitive-words/all` - 获取所有敏感词
- `GET /api/sensitive-words/:id` - 获取单个敏感词
- `POST /api/sensitive-words` - 创建敏感词
- `PUT /api/sensitive-words/:id` - 更新敏感词
- `DELETE /api/sensitive-words/:id` - 删除敏感词
- `PATCH /api/sensitive-words/:id/status` - 切换状态
- `POST /api/sensitive-words/batch` - 批量操作
- `GET /api/sensitive-words/check` - 检查是否存在
- `GET /api/sensitive-words/stats` - 获取统计
- `GET /api/sensitive-words/export` - 导出
- `POST /api/sensitive-words/import` - 导入 