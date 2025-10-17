# 文件API结构迁移说明

## 概述

服务端文件内容获取接口已从Base64格式迁移到标准JSON响应格式，本文档描述了相关的变更和适配。

## API响应结构变更

### 旧格式 (Base64)
```json
{
  "data": "Y29sdW1uMSxjb2x1bW4yLGNvbHVtbjMKMSwyLDMKeGl4aSxsYWxhLGhhaGE=",
  "success": true,
  "message": "success"
}
```

### 新格式 (JSON)
```json
{
  "code": 200,
  "success": true,
  "message": "获取文件内容成功",
  "data": {
    "content": "[{\"test\":\"1\",\"column\":\"2\",\"value\":3.0},{\"test\":\"xixi\",\"column\":\"lala\",\"value\":null}]"
  }
}
```

## 主要变更

### 1. 响应数据格式
- **旧**: 直接返回Base64编码的文件内容
- **新**: 返回包含`content`字段的JSON对象，内容为JSON字符串

### 2. 数据结构
- **旧**: 需要Base64解码后再解析CSV/Excel
- **新**: 直接解析JSON数组数据为表格格式

### 3. 数据类型支持
- **旧**: 支持CSV、Excel、文本文件
- **新**: 主要支持JSON数组格式数据（按CSV表格渲染）

## 代码变更详情

### 1. 接口类型定义 (`interface.ts`)
```typescript
// 新增
export interface FileContentResponse {
  content: string
}
```

### 2. 服务API (`index.ts`)
```typescript
// 旧方法
async readFile(fileId: string): Promise<ApiResponse<string>>

// 新方法  
async readFile(fileId: string): Promise<ApiResponse<FileContentResponse>>
```

### 3. 文件解析器 (`fileParser.ts`)
```typescript
// 新增方法
static parseFileFromJson(
  jsonData: string,
  fileName: string,
  options: ParseOptions = {}
): ParsedTableData | { content: string; fileType: 'text' | 'binary' }

// 新增方法
static parseJsonArray(
  jsonArray: any[],
  options: ParseOptions = {}
): ParsedTableData
```

### 4. 文件渲染器 (`FileRenderer/index.tsx`)
```typescript
// 旧调用
const parseResult = FileParser.parseFileFromBase64(response.data, fileName, {
  maxRows: 1000
})

// 新调用
const parseResult = FileParser.parseFileFromJson(response.data.content, fileName, {
  maxRows: 1000
})
```

## JSON数据解析逻辑

### 1. 数据格式识别
- 检查`content`字段是否为有效JSON字符串
- 解析为JavaScript对象/数组

### 2. 表格数据提取
- **JSON数组**: 自动提取所有对象的键作为表头
- **表格转换**: 将JSON对象数组转换为表格行数据
- **类型处理**: 保持原有的数据类型解析逻辑

### 3. 渲染逻辑
- **表格渲染**: 使用Ant Design Table组件
- **样式保持**: 保持原有的表格样式和交互
- **性能优化**: 支持行数限制和分页

## 示例数据处理

### 输入数据
```json
{
  "content": "[{\"test\":\"1\",\"column\":\"2\",\"value\":3.0},{\"test\":\"xixi\",\"column\":\"lala\",\"value\":null}]"
}
```

### 解析结果
```javascript
{
  headers: ['test', 'column', 'value'],
  rows: [
    { key: 'row_0', test: '1', column: '2', value: '3' },
    { key: 'row_1', test: 'xixi', column: 'lala', value: '' }
  ],
  totalRows: 2,
  totalColumns: 3,
  fileType: 'csv'
}
```

### 渲染效果
| test | column | value |
|------|--------|-------|
| 1    | 2      | 3     |
| xixi | lala   |       |

## 兼容性说明

### 向后兼容
- **Base64方法**: 保留`parseFileFromBase64`方法，标记为`@deprecated`
- **Excel支持**: 继续支持Excel文件解析（通过Base64）
- **文本文件**: 继续支持普通文本文件渲染

### 迁移建议
1. **新开发**: 使用`parseFileFromJson`方法
2. **现有代码**: 逐步迁移到新API格式
3. **测试**: 确保新旧数据格式都能正确渲染

## 性能优化

### 1. 解析效率
- **JSON解析**: 比Base64解码更高效
- **内存使用**: 减少二进制数据的内存占用
- **网络传输**: JSON格式更适合HTTP传输

### 2. 渲染优化
- **数据量限制**: 支持`maxRows`参数限制解析行数
- **分页显示**: 大数据集自动分页
- **类型识别**: 智能识别数字、日期等数据类型

## 错误处理

### 1. JSON解析失败
- 自动回退到文本渲染
- 显示原始内容而非错误信息

### 2. 数据格式异常
- 空数组处理
- 非对象数组处理
- 缺失字段处理

### 3. 网络错误
- 保持原有的错误处理逻辑
- 友好的错误提示信息

## 未来扩展

### 1. 数据格式支持
- 支持更多JSON数据结构
- 支持嵌套对象的扁平化
- 支持数组字段的特殊处理

### 2. 功能增强
- 数据筛选和排序
- 导出功能
- 数据统计和分析

### 3. 性能优化
- 虚拟滚动
- 懒加载
- 数据缓存
