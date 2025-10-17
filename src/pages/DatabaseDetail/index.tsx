import type { Database, DbFileItem, PreviewFile } from '@/services-provider/database'
import { databaseService } from '@/services-provider'
import {
  ArrowLeftOutlined,
  DatabaseOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  FileExcelOutlined,
  FileImageOutlined,
  FileOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FileWordOutlined,
  FileZipOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import {
  Button,
  Card,
  message,
  Modal,
  Spin,
  Upload,
} from 'antd'
import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

const DatabaseDetailPage: React.FC = () => {
  const navigate = useNavigate()
  const { dbId } = useParams<{ dbId: string }>()
  const [databaseDetail, setDatabaseDetail] = useState<Database | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [hoveredFileId, setHoveredFileId] = useState<string | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploadedFilePaths, setUploadedFilePaths] = useState<string[]>([])
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewData, setPreviewData] = useState<PreviewFile | null>(null)
  const [currentPreviewFile, setCurrentPreviewFile] = useState<DbFileItem | null>(null)

  // 获取数据库详情
  const fetchDatabaseDetail = async () => {
    if (!dbId) return

    setLoading(true)
    try {
      const response = await databaseService.getDatabaseDetail(dbId)
      setDatabaseDetail(response)
    } catch (error) {
      message.error('获取数据库详情失败')
      console.error('获取数据库详情错误:', error)
    } finally {
      setLoading(false)
    }
  }

  // 页面加载时获取数据库详情
  useEffect(() => {
    fetchDatabaseDetail()
  }, [dbId]) // eslint-disable-line react-hooks/exhaustive-deps

  // 处理文件选择（不立即上传）
  const handleFileSelect = (files: File[]) => {
    setSelectedFiles(files)
  }

  // 处理文件上传到服务器
  const handleUploadFiles = async () => {
    if (selectedFiles.length === 0) return

    setUploading(true)
    try {
      const filePaths: string[] = []

      // 遍历所有文件，逐个上传
      for (const file of selectedFiles) {
        const uploadResponse = await databaseService.upload(file)
        filePaths.push(uploadResponse.file_path)
      }

      setUploadedFilePaths(filePaths)
      message.success(`成功上传 ${selectedFiles.length} 个文件`)
    } catch (error) {
      message.error('文件上传失败')
      console.error('文件上传错误:', error)
    } finally {
      setUploading(false)
    }
  }

  // 确认保存文件到数据库
  const handleConfirmSave = async () => {
    if (!dbId || uploadedFilePaths.length === 0) return

    setSaving(true)
    try {
      // 调用 addFile 接口保存所有文件到数据库
      await databaseService.addFile(dbId, uploadedFilePaths)

      setShowUploadModal(false)
      message.success(`成功保存 ${uploadedFilePaths.length} 个文件到数据库`)
      // 清理状态
      setSelectedFiles([])
      setUploadedFilePaths([])
      // 重新获取数据库详情
      fetchDatabaseDetail()
    } catch (error) {
      message.error('保存文件失败')
      console.error('保存文件错误:', error)
    } finally {
      setSaving(false)
    }
  }

  // 取消上传
  const handleCancelUpload = () => {
    setShowUploadModal(false)
    setSelectedFiles([])
    setUploadedFilePaths([])
  }

  // 处理文件删除
  const handleFileDelete = async (fileId: string, filename: string) => {
    if (!dbId) return

    Modal.confirm({
      title: '确定要删除此文件吗？',
      content: `文件名：${filename}`,
      okText: '确定',
      cancelText: '取消',
      onOk: async () => {
        try {
          await databaseService.deleteFile(dbId, fileId)
          message.success('文件删除成功')
          // 重新获取数据库详情
          fetchDatabaseDetail()
        } catch (error) {
          message.error('文件删除失败')
          console.error('文件删除错误:', error)
        }
      },
    })
  }

  // 处理文件预览
  const handleFilePreview = async (file: DbFileItem) => {
    if (!dbId || !file.file_id) return

    setCurrentPreviewFile(file)
    setShowPreviewModal(true)
    setPreviewLoading(true)
    setPreviewData(null)

    try {
      const response = await databaseService.previewFile(dbId, file.file_id)
      setPreviewData(response)
    } catch (error) {
      message.error('获取文件预览失败')
      console.error('文件预览错误:', error)
      setShowPreviewModal(false)
    } finally {
      setPreviewLoading(false)
    }
  }

  // 处理文件下载
  const handleFileDownload = async (_file: DbFileItem) => {
    if (!_file.file_id) {
      message.error('文件ID不存在，无法下载')
      return
    }

    try {
      message.loading({ content: '正在下载文件...', key: 'download', duration: 0 })
      await databaseService.downloadFile(_file.file_id, _file.filename)
      message.success({ content: '文件下载成功', key: 'download', duration: 2 })
    } catch (error) {
      console.error('文件下载错误:', error)
      message.error({ content: '文件下载失败', key: 'download', duration: 3 })
    }
  }

  // 关闭预览弹窗
  const handleClosePreview = () => {
    setShowPreviewModal(false)
    setPreviewData(null)
    setCurrentPreviewFile(null)
  }

  // 格式化时间
  const formatDate = (timestamp?: number) => {
    if (!timestamp) return '未知时间'
    return new Date(timestamp * 1000).toLocaleDateString()
  }

  // 根据文件类型获取对应图标
  const getFileIcon = (fileName: string, fileType?: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase()
    const iconStyle = { fontSize: '32px', color: '#1890ff' }

    // Excel 文件
    if (['csv', 'xlsx', 'xls'].includes(extension || '')) {
      return <FileExcelOutlined style={{ ...iconStyle, color: '#107C41' }} />
    }
    // 图片文件
    if (
      fileType?.startsWith('image/') ||
      ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'].includes(extension || '')
    ) {
      return <FileImageOutlined style={iconStyle} />
    }
    // PDF 文件
    if (extension === 'pdf') {
      return <FilePdfOutlined style={{ ...iconStyle, color: '#ff4d4f' }} />
    }
    // Word 文件
    if (['doc', 'docx'].includes(extension || '')) {
      return <FileWordOutlined style={{ ...iconStyle, color: '#1890ff' }} />
    }
    // 文本文件
    if (['txt', 'md', 'log'].includes(extension || '')) {
      return <FileTextOutlined style={{ ...iconStyle, color: '#52c41a' }} />
    }
    // 压缩文件
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension || '')) {
      return <FileZipOutlined style={{ ...iconStyle, color: '#faad14' }} />
    }
    return <FileOutlined style={iconStyle} />
  }

  // 渲染文件卡片
  const renderFileCard = (file: DbFileItem, index: number) => {
    const fileNumber = `NO.${String(index + 1).padStart(3, '0')}`
    const isHovered = hoveredFileId === file.file_id

    return (
      <Card
        key={file.file_id}
        style={{
          height: '180px',
          borderRadius: '12px',
          boxShadow: isHovered
            ? '0 8px 25px rgba(42, 92, 170, 0.2)'
            : '0 4px 12px rgba(0, 0, 0, 0.05)',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
          position: 'relative',
        }}
        onMouseEnter={() => setHoveredFileId(file.file_id || null)}
        onMouseLeave={() => setHoveredFileId(null)}
        bodyStyle={{
          padding: '16px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* 文件编号 */}
        <div
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            fontSize: '10px',
            fontWeight: '600',
            color: '#2A5CAA',
            background: 'rgba(42, 92, 170, 0.1)',
            padding: '2px 6px',
            borderRadius: '8px',
          }}
        >
          {fileNumber}
        </div>

        {/* 删除按钮 */}
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 59, 48, 0.9)',
            color: 'white',
            display: isHovered ? 'flex' : 'none',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '12px',
            zIndex: 10,
          }}
          onClick={(e) => {
            e.stopPropagation()
            handleFileDelete(file.file_id || '', file.filename)
          }}
        >
          <DeleteOutlined />
        </div>

        {/* 文件图标 */}
        <div style={{ marginBottom: '12px' }}>
          {getFileIcon(file.filename, file.type)}
        </div>

        {/* 文件名 */}
        <div
          style={{
            fontSize: '14px',
            fontWeight: '500',
            textAlign: 'center',
            color: '#1a202c',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
            marginBottom: '8px',
          }}
        >
          {file.filename}
        </div>

        {/* 创建时间 */}
        <div
          style={{
            fontSize: '12px',
            color: '#999',
            textAlign: 'center',
          }}
        >
          {formatDate(file.created_at)}
        </div>

        {/* 悬浮时显示的操作按钮 */}
        <div
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: isHovered ? 'flex' : 'none',
            gap: '8px',
            zIndex: 10,
          }}
        >
          {/* 预览按钮 */}
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              background: 'rgba(24, 144, 255, 0.9)',
              color: 'white',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
            }}
            onClick={(e) => {
              e.stopPropagation()
              handleFilePreview(file)
            }}
            title="预览文件"
          >
            <EyeOutlined style={{ fontSize: '14px' }} />
          </div>

          {/* 下载按钮 */}
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              background: 'rgba(82, 196, 26, 0.9)',
              color: 'white',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
            }}
            onClick={(e) => {
              e.stopPropagation()
              handleFileDownload(file)
            }}
            title="下载文件"
          >
            <DownloadOutlined style={{ fontSize: '14px' }} />
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div
      style={{
        backgroundColor: '#e5e7eb',
        fontFamily: '\'Segoe UI\', \'Microsoft YaHei\', sans-serif',
        minWidth: '1440px',
        height: 'var(--mainHeight)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px 0',
      }}
    >
      <div
        style={{
          width: '1440px',
          height: 'calc(100% - 40px)',
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
          display: 'flex',
        }}
      >
        {/* 左侧导航栏 */}
        <div
          style={{
            width: '300px',
            background: 'linear-gradient(160deg, #1d4a8d, #2A5CAA)',
            padding: '28px 20px',
            height: '100%',
            overflow: 'auto',
          }}
        >
          {/* Logo区域 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '45px',
              paddingLeft: '12px',
            }}
          >
            <DatabaseOutlined style={{ color: 'white', fontSize: '32px' }} />
            <div
              style={{
                color: 'white',
                fontWeight: '600',
                fontSize: '24px',
                marginLeft: '14px',
                letterSpacing: '0.5px',
              }}
            >
              数据库详情
            </div>
          </div>

          {/* 返回按钮 */}
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              height: '70px',
              display: 'flex',
              alignItems: 'center',
              padding: '0 24px',
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              color: 'white',
            }}
            onClick={() => navigate('/database')}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'
              e.currentTarget.style.transform = 'translateX(5px)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'
              e.currentTarget.style.transform = 'translateX(0)'
            }}
          >
            <div style={{ fontSize: '28px', marginRight: '16px' }}>
              <ArrowLeftOutlined />
            </div>
            <div style={{ fontSize: '18px', fontWeight: '500' }}>
              返回
            </div>
          </div>
        </div>

        {/* 右侧内容区 */}
        <div
          style={{
            flex: 1,
            padding: '36px 40px',
            height: '100%',
            backgroundColor: '#F5F5F5',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {loading
            ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Spin size="large" />
              </div>
            )
            : (
            <>
              {/* 头部区域 */}
              <div style={{ marginBottom: '28px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}
                >
                  <h1
                    style={{
                      color: '#2A5CAA',
                      fontSize: '24px',
                      fontWeight: '600',
                      letterSpacing: '0.5px',
                      margin: 0,
                    }}
                  >
                    {databaseDetail?.kb_name_zh}
                  </h1>
                  <Button
                    type="primary"
                    icon={<UploadOutlined />}
                    onClick={() => setShowUploadModal(true)}
                    disabled={uploading || saving}
                    loading={uploading || saving}
                    style={{
                      background: '#2A5CAA',
                      borderRadius: '6px',
                      padding: '6px 12px',
                      border: 'none',
                    }}
                  >
                    {uploading ? '正在上传中...' : saving ? '正在保存中...' : '上传文件'}
                  </Button>
                </div>
                <p style={{ color: '#718096', fontSize: '16px', margin: '8px 0 0 0' }}>
                  {databaseDetail?.description}
                </p>
                <p style={{ color: '#718096', fontSize: '16px', margin: 0 }}>
                  当前共有
{' '}
{databaseDetail?.files?.length || 0}
{' '}
个文件，创建时间：
{formatDate(databaseDetail?.created_at)}
                </p>
              </div>

              {/* 文件网格 */}
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '12px 6px 40px 0',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                    gap: '20px',
                  }}
                >
                  {databaseDetail?.files?.map((file, index) => renderFileCard(file, index))}
                </div>

                {(!databaseDetail?.files || databaseDetail.files.length === 0) && (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '80px',
                      color: '#999',
                    }}
                  >
                    <FileOutlined
                      style={{ fontSize: '64px', marginBottom: '16px' }}
                    />
                    <div style={{ fontSize: '16px' }}>暂无文件</div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* 文件上传弹窗 */}
        <Modal
          title="上传文件"
          open={showUploadModal}
          onCancel={() => setShowUploadModal(false)}
          footer={null}
          width={500}
          style={{
            borderRadius: '12px',
          }}
        >
          <Upload.Dragger
            name="file"
            multiple
            disabled={uploading}
            beforeUpload={() => false} // 阻止自动上传
            onChange={({ fileList }) => {
              // 当文件列表变化时，只保存选中的文件，不立即上传
              const files = fileList
                .filter(file => file.originFileObj)
                .map(file => file.originFileObj!)

              handleFileSelect(files)
            }}
            fileList={[]} // 清空文件列表，避免重复触发
            style={{
              border: '2px dashed #ccc',
              borderRadius: '8px',
              padding: '30px',
              textAlign: 'center',
              marginBottom: '20px',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <UploadOutlined
                style={{
                  fontSize: '48px',
                  color: '#2A5CAA',
                  marginBottom: '10px',
                }}
              />
              <p style={{ margin: 0, color: '#666' }}>
                {uploading ? '正在上传文件...' : '点击选择文件或拖放文件到此处'}
              </p>
              <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#999' }}>
                支持所有格式文件
              </p>
            </div>
          </Upload.Dragger>

          {/* 显示选中的文件 */}
          {selectedFiles.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{ marginBottom: '10px', fontWeight: '500', color: '#333' }}>
                已选择
{' '}
{selectedFiles.length}
{' '}
个文件：
              </div>
              <div style={{ maxHeight: '120px', overflowY: 'auto', border: '1px solid #e8e8e8', borderRadius: '4px', padding: '8px' }}>
                {selectedFiles.map(file => (
                  <div key={`${file.name}-${file.size}-${file.lastModified}`} style={{ padding: '4px 0', fontSize: '14px', color: '#666' }}>
                    {file.name}
                    {' '}
                    (
                    {(file.size / 1024 / 1024).toFixed(2)}
                    {' '}
                    MB)
                  </div>
                ))}
              </div>

              {/* 上传按钮 */}
              {uploadedFilePaths.length === 0 && (
                <Button
                  type="primary"
                  loading={uploading}
                  disabled={uploading}
                  onClick={handleUploadFiles}
                  style={{ marginTop: '10px', background: '#2A5CAA', border: 'none' }}
                >
                  {uploading ? '正在上传中...' : '上传文件到服务器'}
                </Button>
              )}

              {/* 上传完成提示 */}
              {uploadedFilePaths.length > 0 && (
                <div style={{ marginTop: '10px', color: '#52c41a', fontSize: '14px' }}>
                  ✅ 文件已上传到服务器，点击确定保存到数据库
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <Button 
              onClick={handleCancelUpload}
              disabled={uploading || saving}
            >
              取消
            </Button>
            {uploadedFilePaths.length > 0 && (
              <Button
                type="primary"
                loading={saving}
                disabled={saving}
                onClick={handleConfirmSave}
                style={{ background: '#2A5CAA', border: 'none' }}
              >
                {saving ? '正在保存中...' : '确定保存到数据库'}
              </Button>
            )}
          </div>
        </Modal>

        {/* 文件预览弹窗 */}
        <Modal
          title={(
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <EyeOutlined style={{ color: '#1890ff' }} />
              <span>
                文件预览 -
                {currentPreviewFile?.filename}
              </span>
            </div>
          )}
          open={showPreviewModal}
          onCancel={handleClosePreview}
          footer={[
            <Button key="close" onClick={handleClosePreview}>
              关闭
            </Button>,
          ]}
          width={800}
          style={{
            top: 20,
          }}
          bodyStyle={{
            maxHeight: '70vh',
            overflow: 'hidden',
            padding: '16px',
          }}
        >
          {previewLoading
            ? (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  height: '200px',
                }}
              >
                <Spin size="large" />
              </div>
            )
            : previewData
              ? (
            <div
              style={{
                height: '60vh',
                overflow: 'auto',
                border: '1px solid #e8e8e8',
                borderRadius: '4px',
                padding: '16px',
                backgroundColor: '#fafafa',
              }}
            >
              {previewData.lines.length > 0
                ? (
                  <div style={{ fontFamily: 'monospace', lineHeight: '1.6' }}>
                    {previewData.lines.map((line, index) => (
                    <div
                      key={line.id || index}
                      style={{
                        padding: '8px 12px',
                        marginBottom: '8px',
                        backgroundColor: 'white',
                        border: '1px solid #e8e8e8',
                        borderRadius: '4px',
                        borderLeft: '4px solid #1890ff',
                        wordWrap: 'break-word',
                        wordBreak: 'break-all',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '12px',
                          color: '#999',
                          marginBottom: '4px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span>
                          块 #
                          {line.id}
                        </span>
                        <span>
                          Hash:
                          {line.hash.substring(0, 8)}
                          ...
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '14px',
                          color: '#333',
                          overflow: 'auto',
                        }}
                      >
                        {line.text}
                      </div>
                    </div>
                    ))}
                  </div>
                )
                : (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '40px',
                    color: '#999',
                  }}
                >
                  <FileOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
                  <div>暂无预览内容</div>
                </div>
              )}
            </div>
              )
              : (
            <div
              style={{
                textAlign: 'center',
                padding: '40px',
                color: '#999',
              }}
            >
              <FileOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
              <div>无法加载预览内容</div>
            </div>
              )}
        </Modal>
      </div>
    </div>
  )
}

export default DatabaseDetailPage
