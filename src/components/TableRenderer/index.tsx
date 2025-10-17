import { Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'

interface TableRendererProps {
  tableData: any
}

/**
 * 表格渲染组件
 * 支持多种表格数据格式的展示
 */
export default function TableRenderer({ tableData }: TableRendererProps) {
  // 如果是原始内容（解析失败的情况）
  if (tableData?.rawContent) {
    return (
      <div
        style={{
          padding: '16px',
          background: '#f5f5f5',
          borderRadius: '6px',
          fontFamily: 'monospace',
          whiteSpace: 'pre-wrap',
        }}
      >
        {tableData.rawContent}
      </div>
    )
  }

  // 处理数组格式的表格数据
  if (Array.isArray(tableData)) {
    if (tableData.length === 0) {
      return <div>空表格数据</div>
    }

    // 从第一行数据推断列结构
    const firstRow = tableData[0]
    const columns: ColumnsType<any> = Object.keys(firstRow).map(key => ({
      title: key,
      dataIndex: key,
      key,
      render: (value: any) => {
        const content = typeof value === 'object' ? JSON.stringify(value) : String(value)
        return (
          <div style={{ 
            whiteSpace: 'pre-wrap', 
            wordBreak: 'break-word'
          }}>
            {content}
          </div>
        )
      },
    }))

    // 为每行数据添加key
    const dataWithKeys = tableData.map((row, index) => ({
      ...row,
      key: index,
    }))

    return (
      <div style={{ width: '100%', marginTop: '8px' }}>
        <Table
          columns={columns}
          dataSource={dataWithKeys}
          pagination={false}
          size="small"
          bordered
          scroll={{ x: true }}
          style={{ width: '100%' }}
        />
      </div>
    )
  }

  // 处理对象格式的表格数据
  if (typeof tableData === 'object' && tableData !== null) {
    // 如果对象有特定的表格结构（columns + data）
    if (tableData.columns && tableData.data) {
      const columns: ColumnsType<any> = tableData.columns.map((col: any, index: number) => {
        if (typeof col === 'string') {
          return {
            title: col,
            dataIndex: col,
            key: col,
            render: (value: any) => (
              <div style={{ 
                whiteSpace: 'pre-wrap', 
                wordBreak: 'break-word'
              }}>
                {String(value || '')}
              </div>
            ),
          }
        }
        return {
          title: col.title || col.name || `列${index + 1}`,
          dataIndex: col.dataIndex || col.key || col.name,
          key: col.key || col.name || index,
          render: col.render || ((value: any) => (
            <div style={{ 
              whiteSpace: 'pre-wrap', 
              wordBreak: 'break-word'
            }}>
              {String(value || '')}
            </div>
          )),
          ...col,
        }
      })

      const dataWithKeys = Array.isArray(tableData.data)
        ? tableData.data.map((row: any, index: number) => ({
            ...row,
            key: row.key || index,
          }))
        : []

      return (
        <div style={{ width: '100%', marginTop: '8px' }}>
          <Table
            columns={columns}
            dataSource={dataWithKeys}
            pagination={false}
            size="small"
            bordered
            scroll={{ x: true }}
            style={{ width: '100%' }}
          />
        </div>
      )
    }

    // 将对象转换为键值对表格
    const kvData = Object.entries(tableData).map(([key, value], index) => ({
      key: index,
      property: key,
      value: typeof value === 'object' ? JSON.stringify(value) : String(value),
    }))

    const kvColumns: ColumnsType<any> = [
      {
        title: '属性',
        dataIndex: 'property',
        key: 'property',
        width: '30%',
        render: (value: any) => (
          <div style={{ 
            whiteSpace: 'pre-wrap', 
            wordBreak: 'break-word',
            fontWeight: '500'
          }}>
            {value}
          </div>
        ),
      },
      {
        title: '值',
        dataIndex: 'value',
        key: 'value',
        render: (value: any) => (
          <div style={{ 
            whiteSpace: 'pre-wrap', 
            wordBreak: 'break-word'
          }}>
            {value}
          </div>
        ),
      },
    ]

    return (
      <div style={{ width: '100%', marginTop: '8px' }}>
        <Table
          columns={kvColumns}
          dataSource={kvData}
          pagination={false}
          size="small"
          bordered
          scroll={{ x: true }}
          style={{ width: '100%' }}
        />
      </div>
    )
  }

  // 其他情况，显示原始数据
  return (
    <div
      style={{
        padding: '16px',
        background: '#f5f5f5',
        borderRadius: '6px',
        fontFamily: 'monospace',
      }}
    >
      {JSON.stringify(tableData, null, 2)}
    </div>
  )
}
