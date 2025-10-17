import type { ParsedTableData } from '@/utils/fileParser'
import { filesService } from '@/services-provider'
import FileParser from '@/utils/fileParser'
import { FileExcelOutlined, FileTextOutlined, WarningOutlined } from '@ant-design/icons'
import { Alert, Spin, Table, Tag, Typography } from 'antd'
import { useEffect, useState } from 'react'

const { Text, Title } = Typography

interface FileRendererProps {
  fileId: string
  fileName: string
  filePath?: string
  onError?: (error: string) => void
}

function FileRenderer({ fileId, fileName, filePath: _filePath, onError }: FileRendererProps) {
  const [loading, setLoading] = useState(false)
  const [parsedData, setParsedData] = useState<ParsedTableData | null>(null)
  const [textContent, setTextContent] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [parseIssues, setParseIssues] = useState<string[]>([])
  const [fileType, setFileType] = useState<'csv' | 'excel' | 'text' | 'binary'>('text')
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
  })

  // 获取文件内容
  const fetchFileContent = async () => {
    setLoading(true)
    setError(null)
    setParseIssues([])

    try {
      const response = await filesService.readFile(fileId)

      if (response.success && response.data) {
        const detectedType = FileParser.detectFileType(fileName)
        setFileType(detectedType)

        // 使用新的parseFileFromJson方法，处理JSON格式的数据
        const parseResult = FileParser.parseFileFromJson(response.data.content, fileName, {
          maxRows: 1000 // 限制最大解析行数以提高性能
        })

        if ('headers' in parseResult) {
          // 表格数据（JSON数组格式）
          setParsedData(parseResult)
          setTextContent('')

          // 更新文件类型为实际解析出的类型
          setFileType(parseResult.fileType as 'csv' | 'excel' | 'text' | 'binary')

          // 验证解析结果
          const validation = FileParser.validateParsedData(parseResult)
          if (!validation.valid) {
            setParseIssues(validation.issues)
          }
        } else {
          // 文本或二进制内容
          setTextContent(parseResult.content)
          setParsedData(null)
          setFileType(parseResult.fileType as 'csv' | 'excel' | 'text' | 'binary')
        }
      } else {
        throw new Error(response.message || '获取文件内容失败')
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : '读取文件失败'
      setError(errorMsg)
      onError?.(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFileContent()
  }, [fileId, fileName]) // eslint-disable-line react-hooks/exhaustive-deps

  // 重置分页状态当文件内容改变时
  useEffect(() => {
    setPagination({
      current: 1,
      pageSize: 10,
    })
  }, [fileId])

  // 生成表格列配置
  const generateColumns = (headers: string[]) => {
    return headers.map(header => ({
      title: header,
      dataIndex: header,
      key: header,
      width: Math.max(120, header.length * 8 + 40),
      ellipsis: true,
      render: (value: any) => {
        if (typeof value === 'number') {
          return (
            <span>
              {value.toLocaleString()}
{' '}
{/* 添加千分位分隔符 */}
            </span>
          )
        }
        if (value instanceof Date || (typeof value === 'string' && new Date(value).toString() !== 'Invalid Date')) {
          return (
            <span style={{ color: '#722ed1' }}>
              {String(value)}
            </span>
          )
        }
        return <span title={String(value)}>{value}</span>
      }
    }))
  }

  // 获取文件类型图标
  const getFileIcon = () => {
    const extension = fileName.split('.').pop()?.toLowerCase()
    if (['csv', 'xlsx', 'xls'].includes(extension || '')) {
      return <FileExcelOutlined style={{ color: '#107C41' }} />
    }
    return <FileTextOutlined />
  }

  // 渲染内容
  const renderContent = () => {
    if (loading) {
      return (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '200px'
        }}
        >
          <Spin size="large" tip="正在加载文件内容..." />
        </div>
      )
    }

    if (error) {
      return (
        <Alert
          message="文件读取失败"
          description={error}
          type="error"
          showIcon
          style={{ margin: '20px 0' }}
        />
      )
    }

    if (!parsedData && !textContent) {
      return (
        <div style={{
          textAlign: 'center',
          color: '#999',
          padding: '40px 0'
        }}
        >
          暂无文件内容
        </div>
      )
    }

    // 显示解析警告（如果有）
    const renderWarnings = () => {
      if (parseIssues.length === 0) return null

      return (
        <Alert
          message="数据解析警告"
          description={(
            <ul style={{ margin: 0, paddingLeft: '20px' }}>
              {parseIssues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}
          type="warning"
          icon={<WarningOutlined />}
          showIcon
          style={{ marginBottom: '16px' }}
          closable
        />
      )
    }

    // 如果是表格数据，显示表格
    if (parsedData) {
      return (
        <div>
          {renderWarnings()}
          <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Tag color="green">
              文件内容
            </Tag>
            <Text type="secondary">
              {parsedData.totalRows}
{' '}
行 ×
{parsedData.totalColumns}
{' '}
列
            </Text>
          </div>
          <Table
            columns={generateColumns(parsedData.headers)}
            dataSource={parsedData.rows}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) =>
                `第 ${range[0]}-${range[1]} 条，共 ${total} 条数据`,
              pageSizeOptions: ['10', '20', '50', '100'],
              onChange: (page, pageSize) => {
                setPagination({
                  current: page,
                  pageSize: pageSize || pagination.pageSize,
                })
              },
              onShowSizeChange: (_, size) => {
                setPagination({
                  current: 1, // 切换每页条数时重置到第一页
                  pageSize: size,
                })
              }
            }}
            scroll={{
              x: Math.max(800, parsedData.headers.length * 140),
              y: 400
            }}
            size="small"
            bordered
            style={{
              background: 'white',
              borderRadius: '6px'
            }}
            rowClassName={(_, index) =>
              index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
          />
        </div>
      )
    }

    // 其他文件内容显示
    return (
      <div>
        <div style={{ marginBottom: '16px' }}>
          <Tag color={fileType === 'binary' ? 'red' : 'blue'}>
            {fileType === 'binary' ? '二进制文件' : '文本文件'}
          </Tag>
        </div>
        <div style={{
          background: fileType === 'binary' ? '#fff2f0' : '#f5f5f5',
          padding: '16px',
          borderRadius: '6px',
          fontFamily: fileType === 'binary' ? 'inherit' : 'Monaco, Consolas, monospace',
          fontSize: fileType === 'binary' ? '14px' : '12px',
          lineHeight: '1.5',
          maxHeight: '400px',
          overflow: 'auto',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          border: `1px solid ${fileType === 'binary' ? '#ffccc7' : '#e8e8e8'}`,
          color: fileType === 'binary' ? '#cf1322' : 'inherit'
        }}
        >
          {textContent}
        </div>
      </div>
    )
  }

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <style>
        {`
          .table-row-light {
            background-color: #fafafa;
          }
          .table-row-dark {
            background-color: #ffffff;
          }
          .table-row-light:hover,
          .table-row-dark:hover {
            background-color: #e6f4ff !important;
          }
          .ant-table-tbody > tr > td {
            padding: 8px 12px;
          }
          .ant-table-thead > tr > th {
            background-color: #f0f2f5;
            font-weight: 600;
          }
        `}
      </style>

      {/* 文件信息头部 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '16px',
        padding: '12px',
        background: '#fafafa',
        borderRadius: '6px',
        border: '1px solid #e8e8e8'
      }}
      >
        {getFileIcon()}
        <div>
          <Title level={5} style={{ margin: 0 }}>
            {fileName}
          </Title>
          {/* {filePath && (
            <Text type="secondary" style={{ fontSize: '12px' }}>
              {filePath}
            </Text>
          )} */}
        </div>
      </div>

      {/* 文件内容 */}
      <div style={{
        height: 'calc(100% - 80px)',
        overflow: 'auto'
      }}
      >
        {renderContent()}
      </div>
    </div>
  )
}

export default FileRenderer
