/**
 * Agent内容解析工具
 * 用于解析包含<AgentName>content</AgentName>格式的文本
 */

export interface AgentContentSegment {
  type: 'agent' | 'markdown' | 'table'
  agentName?: string
  content: string
  tableData?: any // 解析后的表格数据
}

/**
 * 解析表格内容为JSON对象
 * @param tableContent TABLE标签内的内容
 * @returns 解析后的表格数据
 */
function parseTableContent(tableContent: string): any {
  try {
    // 尝试直接解析为JSON
    return JSON.parse(tableContent.trim())
  } catch (e) {
    // 如果不是有效的JSON，返回原始内容
    console.warn('TABLE内容不是有效的JSON格式:', e)
    return { rawContent: tableContent.trim() }
  }
}

/**
 * 解析包含Agent格式的内容
 * @param content 原始内容
 * @param isCompleted 是否已完成输出，完成后会清空所有agent块
 * @returns 解析后的内容段落数组
 */
export function parseAgentContent(content: string, isCompleted = false): AgentContentSegment[] {
  if (!content) {
    return []
  }

  let segments: AgentContentSegment[] = []
  let hasAgentTags = false

  // 使用正则表达式匹配<TagName>content</TagName>格式
  // 支持多行内容和嵌套标签，匹配Agent和TABLE标签
  const tagRegex = /<(\w+)>([\s\S]*?)<\/\1>/g

  let lastIndex = 0
  let match

  // eslint-disable-next-line no-cond-assign
  while ((match = tagRegex.exec(content)) !== null) {
    const [fullMatch, tagName, tagContent] = match
    const matchStart = match.index
    const matchEnd = matchStart + fullMatch.length

    // 添加标签前的普通内容
    if (matchStart > lastIndex) {
      const markdownContent = content.slice(lastIndex, matchStart).trim()
      if (markdownContent) {
        segments.push({
          type: 'markdown',
          content: markdownContent
        })
      }
    }

    // 根据标签类型添加不同的内容
    if (tagName.toUpperCase() === 'TABLE') {
      // 处理TABLE标签
      const tableData = parseTableContent(tagContent)
      segments.push({
        type: 'table',
        content: tagContent,
        tableData
      })
    } else {
      // 其他标签（Agent标签等）- 直接忽略内容，只标记存在
      if (!isCompleted) {
        hasAgentTags = true
      }
      // 如果已完成，完全忽略这些标签
    }

    lastIndex = matchEnd
  }

  // 添加最后剩余的普通内容
  if (lastIndex < content.length) {
    const markdownContent = content.slice(lastIndex).trim()
    if (markdownContent) {
      segments.push({
        type: 'markdown',
        content: markdownContent
      })
    }
  }

  // 如果没有找到任何内容，返回整个内容作为markdown
  if (segments.length === 0 && !hasAgentTags) {
    segments.push({
      type: 'markdown',
      content
    })
  }

  // 如果未完成且有Agent标签，在最后添加一个统一的"正在思考中"提示
  if (!isCompleted && hasAgentTags) {
    segments.push({
      type: 'agent',
      agentName: 'AI',
      content: '正在思考中...'
    })
  }

  return segments
}

/**
 * 检查内容是否包含特殊标签格式（Agent或TABLE）
 * @param content 要检查的内容
 * @returns 是否包含特殊标签格式
 */
export function hasAgentContent(content: string): boolean {
  if (!content) return false

  const tagRegex = /<(\w+)>[\s\S]*?<\/\1>/
  return tagRegex.test(content)
}

/**
 * 检查内容是否包含TABLE标签
 * @param content 要检查的内容
 * @returns 是否包含TABLE标签
 */
export function hasTableContent(content: string): boolean {
  if (!content) return false

  const tableRegex = /<TABLE>[\s\S]*?<\/TABLE>/i
  return tableRegex.test(content)
}
