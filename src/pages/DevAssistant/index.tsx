import type {
  FileItem,
  FileUploadProgress,
} from '@/services-provider/files/interface'
import { databaseService, filesService } from '@/services-provider'
import { useUserStore } from '@/store/user'
import { arrayToTree } from '@/utils'
import {
  CloseOutlined,
  DatabaseOutlined,
  DeleteOutlined,
  DownOutlined,
  FileExcelOutlined,
  FileImageOutlined,
  FileOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FileWordOutlined,
  FileZipOutlined,
  FolderOutlined,
  PictureOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import {
  Button,
  message,
  Modal,
  Pagination,
  Spin,
  Tree,
  Upload,
} from 'antd'
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

// 树形选择器的选项类型已使用any[]替代

interface DevAssistantPageProps {}

const DevAssistantPage: React.FC<DevAssistantPageProps> = () => {
  const navigate = useNavigate()
  const { userId } = useUserStore()
  const [fileList, setFileList] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('工艺数据库')
  const [currentDepartment, setCurrentDepartment] = useState<number[]>([])
  const [currentDepartmentName, setCurrentDepartmentName] = useState('')
  const [dropdownVisible, setDropdownVisible] = useState(false)
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([])
  const [departmentTree, setDepartmentTree] = useState<any[]>([])

  // 处理数据库选择点击
  const handleCategoryClick = (category: string) => {
    setSelectedCategory(category)
    // 关闭下拉
    setDropdownVisible(false)
  }
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [isManagingFiles, setIsManagingFiles] = useState(false)
  const [hoveredCardId, setHoveredCardId] = useState<number | null>(null)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 8,
    total: 0,
  })


  // 根据部门ID获取部门名称
  const getDeptNameById = (deptId: number, treeData: any[]): string => {
    for (const node of treeData) {
      if (node.key === deptId) {
        return node.title
      }
      if (node.children) {
        const result = getDeptNameById(deptId, node.children)
        if (result) return result
      }
    }
    return ''
  }

  // 获取当前选中部门的显示文本
  const getSelectedDeptText = () => {
    if (!currentDepartment.length) return '请选择部门'
    const deptId = currentDepartment[currentDepartment.length - 1]
    return getDeptNameById(deptId, departmentTree) || '未知部门'
  }

  // 处理树节点展开/收起
  const handleTreeExpand = (expandedKeysValue: React.Key[]) => {
    setExpandedKeys(expandedKeysValue)
  }

  // 处理部门选择
  const handleDeptTreeChange = (selectedKeys: React.Key[]) => {
    if (selectedKeys && selectedKeys.length > 0) {
      const deptId = Number(selectedKeys[0])
      setCurrentDepartment([deptId])
      setCurrentDepartmentName(getDeptNameById(deptId, departmentTree))
    } else {
      setCurrentDepartment([])
      setCurrentDepartmentName('')
    }
    // 选择后关闭下拉
    setDropdownVisible(false)
  }

  // 获取第一个树形结构的第一个叶子节点
  const getFirstTreePath = (treeData: any[]): number[] => {
    if (treeData.length === 0) return []

    let current = treeData[0]
    
    // 找到第一个叶子节点
    while (current.children && current.children.length > 0) {
      current = current.children[0]
    }

    return [current.key]
  }

  // 获取文件列表
  const fetchFileList = async (page = 1, pageSize = 10, deptId?: number) => {
    // 如果没有传入 deptId 且当前部门为空，则不执行请求
    // 使用级联路径的最后一个元素（叶子节点）作为部门ID
    const targetDeptId = deptId || (currentDepartment.length > 0 ? currentDepartment[currentDepartment.length - 1] : undefined)
    if (!targetDeptId) {
      return
    }

    setLoading(true)
    try {
      const response = await filesService.getFileList({
        page,
        pageSize,
        sortBy: 'uploadedAt',
        sortOrder: 'desc',
        dept_id: targetDeptId,
      })

      if (response.success) {
        setFileList(response.data)
        setPagination({
          current: page,
          pageSize,
          total: response.pagination.total,
        })
      } else {
        message.error(`获取文件列表失败: ${response.message}`)
      }
    } catch (error) {
      message.error('获取文件列表时发生错误')
      console.error('获取文件列表错误:', error)
    } finally {
      setLoading(false)
    }
  }

  // 获取部门列表
  const fetchDepartments = async () => {
    try {
      const response = await databaseService.getDepartmentList()

      // 创建部门映射表
      const deptMap = new Map()
      response.data.forEach(dept => {
        deptMap.set(dept.dept_id, dept)
      })

      // 转换为树形结构
      const tree = arrayToTree(response.data, {
        idKey: 'dept_id',
        parentIdKey: 'parent_id',
        rootParentId: 0,
      })

      // 转换为树形选择器需要的格式
      const treeData = convertToTreeData(tree)
      setDepartmentTree(treeData)

      // 设置初始值为第一个树形结构的第一个叶子节点
      const firstPath = getFirstTreePath(treeData)
      if (firstPath.length > 0) {
        setCurrentDepartment(firstPath)
        setCurrentDepartmentName(getDeptNameById(firstPath[0], treeData))
        // 设置部门后立即获取对应的文件列表
        fetchFileList(1, pagination.pageSize, firstPath[0])
      }
    } catch (error) {
      message.error('获取部门列表时发生错误')
      console.error('获取部门列表错误:', error)
    }
  }

  // 转换为树形选择器选项格式
  const convertToTreeData = (tree: any[]): any[] => {
    return tree.map(node => ({
      key: node.dept_id,
      title: node.dept_name,
      value: node.dept_id,
      children: node.children && node.children.length > 0 ? convertToTreeData(node.children) : undefined,
    }))
  }

  // 部门变化时重新请求文件列表，重置到第一页
  useEffect(() => {
    if (currentDepartment.length > 0) {
      fetchFileList(1, pagination.pageSize, currentDepartment[currentDepartment.length - 1])
    } else {
      // 清除部门选择时，清空文件列表
      setFileList([])
      setPagination({
        current: 1,
        pageSize: 8,
        total: 0,
      })
    }
  }, [currentDepartment])

  // 页面加载时只获取部门列表，文件列表在部门设置后自动获取
  useEffect(() => {
    fetchDepartments()
  }, [])

  // 点击外部区域关闭下拉
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      const dropdownElement = document.querySelector('[data-dev-dropdown-container]')
      if (dropdownVisible && dropdownElement && !dropdownElement.contains(target)) {
        setDropdownVisible(false)
      }
    }

    if (dropdownVisible) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownVisible])

  const handleFileUpload = async (file: File) => {
    // 检查是否选择了部门
    if (currentDepartment.length === 0) {
      message.error('请先选择部门')
      return
    }

    setUploading(true)
    try {
      const onProgress = (progress: FileUploadProgress) => {
        console.log('上传进度:', progress)
      }

      const response = await filesService.uploadFile(
        {
          file,
          description: `上传于 ${new Date().toLocaleString()}`,
          category: 'development',
          dept_id: currentDepartment[currentDepartment.length - 1],
          user_id: `${userId}`,
          type: file.type,
        },
        onProgress
      )

      // 直接显示服务端返回的消息
      message.success(response.message || '文件上传成功')
      // 关闭上传对话框
      setShowUploadDialog(false)
      // 重新获取文件列表
      if (currentDepartment.length > 0) {
        fetchFileList(pagination.current, pagination.pageSize, currentDepartment[currentDepartment.length - 1])
      }
    } catch (error) {
      message.error('文件上传时发生错误')
      console.error('文件上传错误:', error)
    } finally {
      setUploading(false)
    }
  }

  // 根据文件类型获取对应图标
  const getFileIcon = (fileName: string, fileType?: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase()
    const iconStyle = { fontSize: '48px', color: '#1890ff' }

    // Excel 文件 (csv, xlsx)
    if (['csv', 'xlsx', 'xls'].includes(extension || '')) {
      return <FileExcelOutlined style={{ ...iconStyle, color: '#107C41' }} />
    }
    if (
      fileType?.startsWith('image/') ||
      ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'].includes(
        extension || ''
      )
    ) {
      return <FileImageOutlined style={iconStyle} />
    }
    if (extension === 'pdf') {
      return <FilePdfOutlined style={{ ...iconStyle, color: '#ff4d4f' }} />
    }
    if (['doc', 'docx'].includes(extension || '')) {
      return <FileWordOutlined style={{ ...iconStyle, color: '#1890ff' }} />
    }
    if (['txt', 'md', 'log'].includes(extension || '')) {
      return <FileTextOutlined style={{ ...iconStyle, color: '#52c41a' }} />
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension || '')) {
      return <FileZipOutlined style={{ ...iconStyle, color: '#faad14' }} />
    }
    return <FileOutlined style={iconStyle} />
  }

  // 处理操作按钮点击，跳转到新聊天页面
  const handleActionClick = (file: FileItem, action: string) => {
    navigate('/new-chat', {
      state: {
        fileId: file.id,
        filePath: file.file_path,
        fileName: file.filename,
        action, // 传递操作类型：'analysis', 'visualization', 'edit'
      },
    })
  }

  // 渲染文件卡片
  const renderFileCard = (file: FileItem, index: number) => {
    const fileNumber = `NO.${String(index + 1).padStart(3, '0')}`
    const isHovered = hoveredCardId === file.id

    return (
      <div
        key={file.id}
        style={{
          background: 'white',
          borderRadius: '16px',
          height: '220px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: isHovered
            ? '0 8px 25px rgba(42, 92, 170, 0.2)'
            : '0 4px 12px rgba(0, 0, 0, 0.05)',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          position: 'relative',
          paddingBottom: '40px',
          transform: isHovered ? 'translateY(-8px)' : 'translateY(0)',
        }}
        onMouseEnter={() => setHoveredCardId(file.id)}
        onMouseLeave={() => setHoveredCardId(null)}
        onClick={() => {
          handleActionClick(file, 'edit')
        }}
      >
        {/* 文件编号 */}
        <div
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            fontSize: '12px',
            fontWeight: '600',
            color: '#2A5CAA',
            background: 'rgba(42, 92, 170, 0.1)',
            padding: '2px 8px',
            borderRadius: '10px',
          }}
        >
          {fileNumber}
        </div>

        {/* 删除按钮（文件管理模式） */}
        {isManagingFiles && (
          <div
            style={{
              position: 'absolute',
              top: '16px',
              left: '16px',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 59, 48, 0.9)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 10,
            }}
            onClick={(e) => {
              e.stopPropagation()
              Modal.confirm({
                title: '确定要删除此文件吗？',
                content: `文件名：${file.filename}`,
                okText: '确定',
                cancelText: '取消',
                onOk: async () => {
                  // 这里应该调用删除文件的API
                  const response = await filesService.deleteFile({ id: file.id })
                  if (response.success) {
                    message.success('文件删除成功')
                    if (currentDepartment.length > 0) {
                      fetchFileList(pagination.current, pagination.pageSize, currentDepartment[currentDepartment.length - 1])
                    }
                  }
                  else {
                    message.error('文件删除失败')
                  }
                },
              })
            }}
          >
            <DeleteOutlined />
          </div>
        )}

        {/* 文件图标 */}
        <div
          style={{
            width: '70px',
            height: '70px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '18px',
            borderRadius: '14px',
            background: 'rgba(42, 92, 170, 0.08)',
          }}
        >
          {getFileIcon(file.filename, file.type)}
        </div>

        {/* 文件名 */}
        <div
          style={{
            fontSize: '16px',
            fontWeight: '500',
            maxWidth: '180px',
            textAlign: 'center',
            color: '#1a202c',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {file.filename}
        </div>

        {/* 文件信息 */}
        {/* <div
          style={{
            position: 'absolute',
            bottom: '0',
            left: '0',
            width: '100%',
            padding: '8px',
            fontSize: '10px',
            color: '#666',
            textAlign: 'center',
            backgroundColor: '#f5f5f5',
            borderRadius: '0 0 16px 16px',
          }}
        >
          最后更新时间:
          {' '}
          {new Date(file?.updated_at || '').toLocaleDateString()}
          {' '}
          上传用户: 张三
        </div> */}
      </div>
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
              AI研发助手
            </div>
          </div>

          {/* 数据库选择 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[
              { key: '实验数据库', icon: <DatabaseOutlined />, text: '实验数据库' },
              { key: '实验助手', icon: <PictureOutlined />, text: '实验助手' },
            ].map(item => (
              <div
                key={item.key}
                style={{
                  background: selectedCategory === item.key
                    ? 'rgba(255, 255, 255, 0.3)'
                    : 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: '12px',
                  height: '70px',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 24px',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                  color: 'white',
                  transform: selectedCategory === item.key ? 'translateX(5px)' : 'translateX(0)',
                }}
                onClick={() => handleCategoryClick(item.key)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'
                  e.currentTarget.style.transform = 'translateX(5px)'
                }}
                onMouseLeave={(e) => {
                  if (selectedCategory !== item.key) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'
                    e.currentTarget.style.transform = 'translateX(0)'
                  }
                }}
              >
                <div style={{ fontSize: '28px', marginRight: '16px' }}>
                  {item.icon}
                </div>
                <div style={{ fontSize: '18px', fontWeight: '500' }}>
                  {item.text}
                </div>
              </div>
            ))}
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
          {selectedCategory === '实验助手' ? (
            // 图纸数据库开发中提示
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                color: '#718096',
              }}
            >
              <div
                style={{
                  fontSize: '48px',
                  marginBottom: '16px',
                  opacity: 0.6,
                }}
              >
                🚧
              </div>
              <h2
                style={{
                  fontSize: '24px',
                  fontWeight: '500',
                  margin: '0 0 8px 0',
                  color: '#2A5CAA',
                }}
              >
                功能开发中，敬请期待
              </h2>
              <p
                style={{
                  fontSize: '16px',
                  margin: 0,
                  opacity: 0.8,
                }}
              >
                图纸数据库功能正在紧锣密鼓地开发中
              </p>
            </div>
          ) : (
            // 工艺数据库内容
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
                {selectedCategory}
                文件
              </h1>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <span style={{ marginRight: '12px', color: '#718096' }}>
                  当前部门：
                  <span style={{ fontWeight: '500', color: '#2A5CAA' }}>
                    {currentDepartmentName}
                  </span>
                </span>
                <div style={{ position: 'relative' }} data-dev-dropdown-container>
                  {/* 选择器输入框 */}
                  <div
                    onClick={() => setDropdownVisible(!dropdownVisible)}
                    onMouseEnter={(e) => {
                      if (!dropdownVisible) {
                        e.currentTarget.style.borderColor = '#40a9ff'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!dropdownVisible) {
                        e.currentTarget.style.borderColor = '#d9d9d9'
                      }
                    }}
                    style={{
                      width: '200px',
                      height: '32px',
                      border: '1px solid #d9d9d9',
                      borderRadius: '6px',
                      backgroundColor: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0 11px',
                      fontSize: '14px',
                      color: currentDepartment.length ? '#333' : '#999',
                      transition: 'all 0.2s ease',
                      boxShadow: dropdownVisible ? '0 0 0 2px rgba(42, 92, 170, 0.2)' : 'none',
                      borderColor: dropdownVisible ? '#2A5CAA' : '#d9d9d9',
                    }}
                  >
                    <span style={{ 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis', 
                      whiteSpace: 'nowrap',
                      flex: 1,
                    }}>
                      {getSelectedDeptText()}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {/* 清除图标 - 仅在有选中部门时显示 */}
                      {currentDepartment.length > 0 && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation()
                            setCurrentDepartment([])
                            setCurrentDepartmentName('')
                            setDropdownVisible(false)
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = '#ff4d4f'
                            e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.06)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = 'rgba(0,0,0,0.25)'
                            e.currentTarget.style.backgroundColor = 'transparent'
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '16px',
                            height: '16px',
                            fontSize: '10px',
                            color: 'rgba(0,0,0,0.25)',
                            cursor: 'pointer',
                            borderRadius: '50%',
                            transition: 'all 0.2s ease',
                            marginRight: '2px',
                          }}
                        >
                          <CloseOutlined />
                        </div>
                      )}
                      {/* 下拉箭头 */}
                      <DownOutlined 
                        style={{ 
                          fontSize: '12px', 
                          color: '#999',
                          transform: dropdownVisible ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s ease',
                        }} 
                      />
                    </div>
                  </div>

                  {/* 下拉树形选择器 */}
                  {dropdownVisible && (
                    <div style={{
                      position: 'absolute',
                      top: '36px',
                      left: '0',
                      width: '250px',
                      maxHeight: '300px',
                      border: '1px solid #d9d9d9',
                      borderRadius: '6px',
                      backgroundColor: 'white',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                      zIndex: 1000,
                      overflow: 'hidden',
                    }}>
                      {departmentTree.length > 0 ? (
                        <Tree
                          treeData={departmentTree}
                          onSelect={handleDeptTreeChange}
                          onExpand={handleTreeExpand}
                          selectedKeys={currentDepartment.length > 0 ? currentDepartment.map(String) : []}
                          expandedKeys={expandedKeys}
                          showLine={{ showLeafIcon: false }}
                          showIcon={false}
                          blockNode={true}
                          style={{
                            padding: '8px',
                            maxHeight: '280px',
                            overflow: 'auto',
                          }}
                        />
                      ) : (
                        <div style={{
                          padding: '40px 20px',
                          textAlign: 'center',
                          color: '#999',
                          fontSize: '14px',
                        }}>
                          <div style={{
                            fontSize: '32px',
                            marginBottom: '8px',
                            opacity: 0.6,
                          }}>
                            <FolderOutlined />
                          </div>
                          <div style={{ marginBottom: '4px' }}>暂无部门数据</div>
                          <div style={{ fontSize: '12px', opacity: 0.8 }}>
                            请联系管理员添加部门信息
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <p style={{ color: '#718096', fontSize: '16px', margin: 0 }}>
              当前共有
              {pagination.total}
              个实验数据文件，最新更新：
              {new Date().toLocaleDateString()}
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
            <Spin spinning={loading} style={{ minHeight: '200px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '28px',
                  minHeight: loading ? '200px' : 'auto',
                }}
              >
                {fileList.map((file, index) => renderFileCard(file, index))}
              </div>

              {fileList.length === 0 && !loading && (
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
            </Spin>
          </div>

          {/* 底部操作区域 */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '20px',
              padding: '0 20px',
            }}
          >
            {/* 左侧文件操作按钮 */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <Button
                type="primary"
                icon={<UploadOutlined />}
                onClick={() => setShowUploadDialog(true)}
                loading={uploading}
                style={{
                  background: '#2A5CAA',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                上传文件
              </Button>
              <Button
                icon={<FolderOutlined />}
                onClick={() => setIsManagingFiles(!isManagingFiles)}
                style={{
                  background: isManagingFiles ? '#ff9800' : '#f0f0f0',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  color: isManagingFiles ? 'white' : '#333',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {isManagingFiles ? '取消操作' : '文件管理'}
              </Button>
            </div>

            {/* 右侧分页控件 */}
            {pagination.total > 0 && (
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <span
                  style={{
                    color: '#666',
                    fontSize: '14px',
                    marginRight: '15px',
                  }}
                >
                  第
                  {' '}
                  {pagination.current}
                  {' '}
                  页，共
                  {' '}
                  {Math.ceil(pagination.total / pagination.pageSize)}
                  {' '}
                  页
                </span>
                <Pagination
                  current={pagination.current}
                  pageSize={pagination.pageSize}
                  total={pagination.total}
                  showSizeChanger={true}
                  showQuickJumper={false}
                  pageSizeOptions={['8', '20', '50', '100']}
                  showTotal={(total, range) => `显示 ${range[0]}-${range[1]} 条，共 ${total} 条`}
                  onChange={(page, pageSize) => {
                    if (currentDepartment.length > 0) {
                      fetchFileList(page, pageSize || pagination.pageSize, currentDepartment[currentDepartment.length - 1])
                    }
                  }}
                  onShowSizeChange={(_, size) => {
                    if (currentDepartment.length > 0) {
                      fetchFileList(1, size, currentDepartment[currentDepartment.length - 1])
                    }
                  }}
                  style={{ margin: 0 }}
                />
              </div>
            )}
          </div>
            </>
          )}
        </div>

        {/* 文件上传对话框 */}
        <Modal
          title="上传工艺数据文件"
          open={showUploadDialog}
          onCancel={() => setShowUploadDialog(false)}
          footer={null}
          width={500}
          style={{
            borderRadius: '12px',
          }}
        >
          <Upload.Dragger
            name="file"
            multiple
            accept={
              selectedCategory === '工艺数据库'
                ? '.xlsx,.csv'
                : selectedCategory === '图纸数据库'
                ? '.png,.jpg,.jpeg,.pdf'
                : '.txt,.doc,.docx,.pdf'
            }
            beforeUpload={(file) => {
              handleFileUpload(file)
              return false // 阻止自动上传
            }}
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
                点击选择文件或拖放文件到此处
              </p>
              <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#999' }}>
                支持
                {' '}
                {selectedCategory === '工艺数据库'
                  ? '.xlsx, .csv'
                  : selectedCategory === '图纸数据库'
                  ? '.png, .jpg, .pdf'
                  : '.txt, .doc, .pdf'}
                {' '}
                格式文件
              </p>
            </div>
          </Upload.Dragger>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <Button onClick={() => setShowUploadDialog(false)}>
              取消
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setShowUploadDialog(false)
                message.success('文件上传成功！')
              }}
            >
              确认上传
            </Button>
          </div>
        </Modal>
      </div>
    </div>
  )
}

export default DevAssistantPage
