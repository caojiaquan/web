import { describe, expect, it } from 'vitest'
import { hasTableContent, parseAgentContent } from '../agentContentParser'

describe('agentContentParser - TABLE support', () => {
  it('should detect TABLE content', () => {
    const content = 'Some text <TABLE>{"data": "test"}</TABLE> more text'
    expect(hasTableContent(content)).toBe(true)
  })

  it('should not detect TABLE when not present', () => {
    const content = 'Some text without table'
    expect(hasTableContent(content)).toBe(false)
  })

  it('should parse TABLE with valid JSON', () => {
    const content = `
前面的内容
<TABLE>
{
  "columns": ["名称", "数值", "状态"],
  "data": [
    {"名称": "项目A", "数值": 100, "状态": "完成"},
    {"名称": "项目B", "数值": 200, "状态": "进行中"}
  ]
}
</TABLE>
后面的内容
    `

    const segments = parseAgentContent(content)
    
    expect(segments).toHaveLength(3)
    expect(segments[0].type).toBe('markdown')
    expect(segments[1].type).toBe('table')
    expect(segments[2].type).toBe('markdown')
    
    expect(segments[1].tableData).toEqual({
      columns: ['名称', '数值', '状态'],
      data: [
        { 名称: '项目A', 数值: 100, 状态: '完成' },
        { 名称: '项目B', 数值: 200, 状态: '进行中' }
      ]
    })
  })

  it('should parse TABLE with array data', () => {
    const content = `
<TABLE>
[
  {"name": "Alice", "age": 25},
  {"name": "Bob", "age": 30}
]
</TABLE>
    `

    const segments = parseAgentContent(content)
    
    expect(segments).toHaveLength(1)
    expect(segments[0].type).toBe('table')
    expect(segments[0].tableData).toEqual([
      { name: 'Alice', age: 25 },
      { name: 'Bob', age: 30 }
    ])
  })

  it('should handle invalid JSON in TABLE', () => {
    const content = `
<TABLE>
这不是有效的JSON
</TABLE>
    `

    const segments = parseAgentContent(content)
    
    expect(segments).toHaveLength(1)
    expect(segments[0].type).toBe('table')
    expect(segments[0].tableData).toEqual({
      rawContent: '这不是有效的JSON'
    })
  })

  it('should parse mixed content with TABLE and Agent', () => {
    const content = `
开始内容
<AgentName>正在分析数据...</AgentName>
<TABLE>
{"title": "分析结果", "data": [{"key": "value"}]}
</TABLE>
结束内容
    `

    const segments = parseAgentContent(content)
    
    expect(segments).toHaveLength(4)
    expect(segments[0].type).toBe('markdown')
    expect(segments[1].type).toBe('agent')
    expect(segments[2].type).toBe('table')
    expect(segments[3].type).toBe('markdown')
    
    expect(segments[1].agentName).toBe('AgentName')
    expect(segments[2].tableData).toEqual({
      title: '分析结果',
      data: [{ key: 'value' }]
    })
  })

  it('should handle case-insensitive TABLE tags', () => {
    const content = '<table>{"test": "data"}</table>'
    
    const segments = parseAgentContent(content)
    
    expect(segments).toHaveLength(1)
    expect(segments[0].type).toBe('table')
    expect(segments[0].tableData).toEqual({ test: 'data' })
  })
})
