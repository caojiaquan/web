# 文件服务适配说明

## 概述

文件服务现在支持将服务端返回的字符串路径数组自动转换为前端所需的 `FileItem` 对象数组。

## 服务端接口

### 获取文件列表
- **URL**: `GET /api/files`
- **返回格式**: 
```json
{
  "success": true,
  "data": [
    "/uploads/documents/project_requirements.txt",
    "/uploads/documents/meeting_notes.md",
    "/uploads/logs/system.log"
  ],
  "pagination": {
    "total": 3,
    "page": 1,
    "pageSize": 100,
    "totalPages": 1
  }
}
```

## 前端适配

### 自动转换
前端会自动将路径字符串转换为 `FileItem` 对象：

```typescript
// 服务端返回的路径
"/uploads/documents/project_requirements.txt"

// 转换后的 FileItem 对象
{
  id: "base64EncodedPath0",
  name: "project_requirements.txt",
  size: 25000, // 估算大小
  type: "text/plain",
  url: "/uploads/documents/project_requirements.txt",
  uploadedAt: "2024-01-15T10:30:00.000Z",
  updatedAt: "2024-01-15T10:30:00.000Z",
  status: "completed"
}
```

### 支持的文件类型

| 扩展名 | MIME 类型 | 估算大小范围 |
|--------|-----------|-------------|
| .txt   | text/plain | 1KB - 50KB |
| .md    | text/markdown | 2KB - 20KB |
| .log   | text/plain | 5KB - 100KB |
| .json  | application/json | 500B - 10KB |
| .csv   | text/csv | 10KB - 200KB |

### 特性

1. **智能ID生成**: 基于文件路径的 base64 编码 + 索引
2. **类型推断**: 根据文件扩展名自动推断 MIME 类型
3. **大小估算**: 为不同文件类型提供合理的大小估算
4. **时间戳**: 生成过去30天内的随机上传时间
5. **状态管理**: 所有文件默认状态为 "completed"

## 使用方式

```typescript
import { filesService } from '@/services-provider'

// 获取文件列表（自动适配）
const response = await filesService.getFileList()
if (response.success) {
  console.log(response.data) // FileItem[] 数组
}
```

## 配置

通过修改 `USE_MOCK_API` 常量可以切换模式：
- `true`: 使用 mock 数据（包含路径字符串的示例）
- `false`: 调用真实的服务端接口

```typescript
const USE_MOCK_API = false // 使用真实接口
```
