# 增强的Markdown渲染组件

## 概述

增强的Markdown渲染组件支持解析和渲染包含Agent格式的内容，同时保持对普通Markdown内容的完全兼容。

## Agent格式支持

### 格式说明

Agent格式使用XML风格的标签来包装特定代理的内容：

```
<AgentName>content</AgentName>
```

- `AgentName`: 代理的名称（只能包含字母、数字、下划线）
- `content`: 代理生成的内容，可以包含Markdown格式

### 示例

#### 单个Agent

```
<DataAnalyst>
根据数据分析，我发现了以下趋势：

1. 用户活跃度在周末显著提升
2. 移动端访问量占总访问量的70%

## 建议

建议在周末加大营销投入。
</DataAnalyst>
```

#### 多个Agent

```
我需要分析这个数据文件。

<DataAnalyst>
我已经分析了数据，发现以下关键信息：
- 总用户数：10,000
- 活跃用户率：65%
</DataAnalyst>

基于分析结果，我需要生成相应的代码。

<CodeGenerator>
```python
def analyze_users(data):
    total_users = len(data)
    active_users = len([u for u in data if u.is_active])
    return total_users, active_users
```
</CodeGenerator>

分析完成！
```

## 渲染效果

### Agent内容渲染特性

- **视觉区分**: Agent内容会以特殊的卡片形式显示，有蓝色左边框和渐变背景
- **Agent标识**: 每个Agent内容都有一个带机器人图标的标签显示Agent名称
- **Markdown支持**: Agent内容内部仍然支持完整的Markdown格式
- **响应式设计**: 卡片布局在不同屏幕尺寸下都有良好的显示效果

### 普通Markdown内容

对于不包含Agent格式的内容，组件会自动回退到原有的Markdown渲染逻辑，确保完全兼容。

## 使用方法

```tsx
import RenderMarkdown from '@/components/RenderMarkdown'

function MyComponent() {
  const content = `
    这是普通的Markdown内容。

    <DataAnalyst>
    这是数据分析师的内容，支持**粗体**和*斜体*等格式。
    </DataAnalyst>

    继续是普通内容。
  `

  return <RenderMarkdown content={content} />
}
```

## 技术实现

### 解析逻辑

1. **检测**: 首先检测内容是否包含Agent格式
2. **解析**: 使用正则表达式解析Agent标签和内容
3. **分段**: 将内容分割为Agent段落和普通Markdown段落
4. **渲染**: 分别渲染不同类型的内容段落

### 正则表达式

```javascript
const agentRegex = /<(\w+)>([\s\S]*?)<\/\1>/g
```

这个正则表达式能够：
- 匹配成对的开始和结束标签
- 捕获Agent名称和内容
- 支持多行内容
- 支持嵌套的HTML/Markdown标签

## 性能考虑

- **惰性加载**: 组件使用React.lazy进行代码分割
- **条件渲染**: 只有包含Agent格式的内容才会进行复杂解析
- **内存优化**: 解析结果不会缓存，避免内存泄漏

## 扩展性

组件设计具有良好的扩展性：

1. **新Agent类型**: 只需要使用新的Agent名称即可，无需修改代码
2. **样式定制**: 可以通过修改CSS样式来定制Agent卡片的外观
3. **功能增强**: 可以在Agent卡片中添加更多交互功能，如展开/折叠、复制等

## 兼容性

- ✅ 完全向后兼容原有的Markdown渲染
- ✅ 支持所有现有的Markdown语法
- ✅ 支持代码高亮和其他扩展功能
- ✅ 响应式设计，支持移动端显示
