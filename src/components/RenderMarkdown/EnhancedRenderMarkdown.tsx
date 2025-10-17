import type { AgentContentSegment } from '@/utils/agentContentParser'
import { hasAgentContent, parseAgentContent } from '@/utils/agentContentParser'
import { Spin, Tag, Typography } from 'antd'
import TableRenderer from '../TableRenderer'
import RenderMarkdown from './RenderMarkdown'

const { Text } = Typography

export interface EnhancedRenderMarkdownProps {
  content: string
  isCompleted?: boolean
}

/**
 * 增强的Markdown渲染组件
 * 支持解析和渲染<AgentName>content</AgentName>和<TABLE>content</TABLE>格式的内容
 */
export default function EnhancedRenderMarkdown({ content, isCompleted = false }: EnhancedRenderMarkdownProps) {
  // 如果不包含Agent格式，直接使用原有的RenderMarkdown组件
  if (!hasAgentContent(content)) {
    return <RenderMarkdown content={content} />
  }

  // 解析内容，传递完成状态
  const segments = parseAgentContent(content, isCompleted)

  // 渲染内容段
  const renderSegment = (segment: AgentContentSegment, index: number) => {
    if (segment.type === 'agent') {
      return (
        <div
          key={index}
          style={{
            margin: '12px 0',
            padding: '12px 16px',
            background: 'linear-gradient(135deg, #f6f9fc 0%, #e9f4ff 100%)',
            border: '1px solid #d1e7ff',
            borderRadius: '8px',
            borderLeft: '4px solid #1890ff'
          }}
        >
          <div style={{
            color: '#1e293b',
            lineHeight: '1.6',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 0'
          }}
          >
            <Spin size="small" />
            <Text type="secondary" italic>
              正在思考中...
            </Text>
          </div>
        </div>
      )
    } else if (segment.type === 'table') {
      return (
        <div
          key={index}
          style={{
            margin: '12px 0',
            padding: '16px',
            background: '#fafafa',
            border: '1px solid #d9d9d9',
            borderRadius: '8px',
          }}
        >
          <div style={{ marginBottom: '8px' }}>
            <Tag color="green">表格数据</Tag>
          </div>
          <TableRenderer tableData={segment.tableData} />
        </div>
      )
    } else {
      // 普通的markdown内容
      return (
        <div key={index} style={{ margin: '8px 0' }}>
          <RenderMarkdown content={segment.content} />
        </div>
      )
    }
  }

  return (
    <div>
      {segments.map(renderSegment)}
    </div>
  )
}
