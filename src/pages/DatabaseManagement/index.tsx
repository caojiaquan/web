import type { NewCreateDatabaseRequest, NewDataBase } from '@/services-provider/database'
import { databaseService } from '@/services-provider'
import { NewDataBaseType } from '@/services-provider/database'
import { arrayToTree } from '@/utils'
import { useDatabaseManagementStore } from '@/store/databaseManagement'
import {
  CloseOutlined,
  DatabaseOutlined,
  DeleteOutlined,
  DownOutlined,
  FolderOutlined,
  PlusOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  Button,
  Form,
  Input,
  message,
  Modal,
  Pagination,
  Spin,
  Switch,
  Tree,
} from 'antd'
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface DatabaseManagementPageProps {}

const parentCodeMap = {
  [NewDataBaseType.PERSONAL]: 'private_3000',
  [NewDataBaseType.PUBLIC]: 'company_4000',
}

const DatabaseManagementPage: React.FC<DatabaseManagementPageProps> = () => {
  const navigate = useNavigate()
  
  // 使用状态管理store
  const {
    selectedCategory,
    selectedDeptId,
    selectedDeptPath,
    pagination,
    expandedKeys,
    dropdownVisible,
    setSelectedCategory: setSelectedCategoryStore,
    setSelectedDept,
    setPagination: setPaginationStore,
    setExpandedKeys: setExpandedKeysStore,
    setDropdownVisible: setDropdownVisibleStore,
    saveCurrentState,
  } = useDatabaseManagementStore()

  // 本地状态
  const [databaseList, setDatabaseList] = useState<NewDataBase[]>([])
  const [loading, setLoading] = useState(false)
  const [hoveredCardId, setHoveredCardId] = useState<number | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [form] = Form.useForm()
  const [departmentTree, setDepartmentTree] = useState<any[]>([])
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false)
  const [deletingDatabase, setDeletingDatabase] = useState<NewDataBase | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // 处理分类选择点击
  const handleCategoryClick = (category: NewDataBaseType) => {
    setSelectedCategoryStore(category)
  }

  // 处理部门选择
  const handleDeptChange = (selectedKeys: React.Key[]) => {
    if (selectedKeys && selectedKeys.length > 0) {
      const deptId = Number(selectedKeys[0])
      setSelectedDept(deptId, [deptId])
    } else {
      setSelectedDept(undefined, [])
    }
  }

  // 处理树节点展开/收起
  const handleTreeExpand = (expandedKeysValue: React.Key[]) => {
    setExpandedKeysStore(expandedKeysValue)
  }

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
    if (!selectedDeptId) return '请选择部门'
    return getDeptNameById(selectedDeptId, departmentTree) || '未知部门'
  }

  // 获取数据库列表
  const fetchDatabaseList = async (page = 1, pageSize = 8, kbType = selectedCategory, deptId = selectedDeptId) => {
    setLoading(true)
    try {
      let response

      // 如果是部门知识库且选中了部门，使用部门专用接口
      if (kbType === NewDataBaseType.PUBLIC && deptId) {
        response = await databaseService.getDatabaseListByDeptId({
          page,
          pageSize,
          kb_type: kbType,
          dept_id: deptId,
        })
      } else {
        // 使用现有接口
        response = await databaseService.getDatabaseList({
          page,
          pageSize,
          kb_type: kbType,
          parent_code: parentCodeMap[kbType],
        })
      }

      setDatabaseList(response.data)
      setPaginationStore({
        current: page,
        pageSize,
        total: response.pagination.total,
      })
    } catch (error) {
      message.error('获取数据库列表时发生错误')
      console.error('获取数据库列表错误:', error)
    } finally {
      setLoading(false)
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
    } catch (error) {
      console.error('获取部门列表错误:', error)
    }
  }

  // 页面加载时获取数据库列表和部门列表
  useEffect(() => {
    fetchDatabaseList()
    fetchDepartments()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // 当知识库类型或部门选择改变时重新获取列表
  useEffect(() => {
    fetchDatabaseList(1, pagination.pageSize, selectedCategory, selectedDeptId)
  }, [selectedCategory, selectedDeptId]) // eslint-disable-line react-hooks/exhaustive-deps

  // 点击外部区域关闭下拉
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      const dropdownElement = document.querySelector('[data-dropdown-container]')
      if (dropdownVisible && dropdownElement && !dropdownElement.contains(target)) {
        setDropdownVisibleStore(false)
      }
    }

    if (dropdownVisible) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownVisible])

  // 生成唯一的kb_code
  const generateKbCode = () => {
    return `kb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // 创建数据库
  const handleCreateDatabase = async (values: any) => {
    setCreateLoading(true)
    try {
      const createRequest: NewCreateDatabaseRequest = {
        kb_name_zh: values.kb_name_zh,
        kb_name_en: values.kb_name_en || '',
        kb_code: generateKbCode(),
        kb_type: `${selectedCategory}`,
        parent_code: parentCodeMap[selectedCategory],
        is_public: values.is_public || false,
        dept_id: selectedCategory === NewDataBaseType.PUBLIC ? selectedDeptId || 0 : 0,
        dept_name: selectedCategory === NewDataBaseType.PUBLIC ? getSelectedDeptText() : '',
      }

      await databaseService.createDatabase(createRequest)
      message.success('知识库创建成功')
      setShowCreateModal(false)
      form.resetFields()
      // 重新获取数据库列表
      fetchDatabaseList(1, pagination.pageSize, selectedCategory)
    } catch (error) {
      message.error('创建知识库时发生错误')
      console.error('创建知识库错误:', error)
    } finally {
      setCreateLoading(false)
    }
  }

  // 取消创建数据库
  const handleCancelCreate = () => {
    setShowCreateModal(false)
    form.resetFields()
  }

  // 处理删除数据库
  const handleDeleteDatabase = (database: NewDataBase, event: React.MouseEvent) => {
    event.stopPropagation() // 防止触发卡片点击事件
    setDeletingDatabase(database)
    setDeleteConfirmVisible(true)
  }

  // 确认删除数据库
  const confirmDeleteDatabase = async () => {
    if (!deletingDatabase?.kb_code) return

    setDeleteLoading(true)
    try {
      await databaseService.deleteDatabase(deletingDatabase.kb_code)
      message.success('知识库删除成功')
      setDeleteConfirmVisible(false)
      setDeletingDatabase(null)
      // 重新获取数据库列表
      fetchDatabaseList(pagination.current, pagination.pageSize, selectedCategory, selectedDeptId)
    } catch (error) {
      message.error('删除知识库时发生错误')
      console.error('删除知识库错误:', error)
    } finally {
      setDeleteLoading(false)
    }
  }

  // 取消删除数据库
  const cancelDeleteDatabase = () => {
    setDeleteConfirmVisible(false)
    setDeletingDatabase(null)
  }

  // 渲染数据库卡片
  const renderDatabaseCard = (database: NewDataBase, index: number) => {
    const dbNumber = `NO.${String(index + 1).padStart(3, '0')}`
    const isHovered = hoveredCardId === database.id

    return (
      <div
        key={database.id || index}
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
        onMouseEnter={() => setHoveredCardId(database.id || null)}
        onMouseLeave={() => setHoveredCardId(null)}
        onClick={() => {
          // 跳转前保存当前状态
          saveCurrentState()
          navigate(`/database-detail/${database.kb_code}`)
        }}
      >
        {/* 删除按钮 - 悬浮时显示在左上角 */}
        {/* {isHovered && (
          <div
            style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              zIndex: 10,
            }}
            onClick={(e) => handleDeleteDatabase(database, e)}
          >
            <DeleteOutlined
              style={{
                fontSize: '16px',
                color: '#ff4d4f',
                background: 'white',
                padding: '6px',
                borderRadius: '50%',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ff7875'
                e.currentTarget.style.transform = 'scale(1.1)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#ff4d4f'
                e.currentTarget.style.transform = 'scale(1)'
              }}
            />
          </div>
        )} */}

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
            handleDeleteDatabase(database, e)
          }}
        >
          <DeleteOutlined />
        </div>

        {/* 数据库编号 */}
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
          {dbNumber}
        </div>

        {/* 数据库图标 */}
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
          <DatabaseOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
        </div>

        {/* 数据库名称 */}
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
            marginBottom: '8px',
          }}
        >
          {database.kb_name_zh || database.kb_name_en}
        </div>

        {/* 数据库英文名称 */}
        {database.kb_name_en && database.kb_name_zh && (
          <div
            style={{
              fontSize: '12px',
              color: '#718096',
              maxWidth: '180px',
              textAlign: 'center',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {database.kb_name_en}
          </div>
        )}

        {/* 数据库信息 */}
        <div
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
          {selectedCategory === NewDataBaseType.PERSONAL ? '个人知识库' : database.dep_name}
          {database.is_public && ' | 公开'}
        </div>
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
              数据库管理
            </div>
          </div>

          {/* 分类选择 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[
              { key: NewDataBaseType.PERSONAL, icon: <UserOutlined />, text: '个人知识库' },
              { key: NewDataBaseType.PUBLIC, icon: <TeamOutlined />, text: '部门知识库' },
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
          <>
              {/* 头部区域 */}
              <div style={{ marginBottom: '28px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '16px',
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
                    {selectedCategory === NewDataBaseType.PERSONAL ? '个人知识库' : '部门知识库'}
                  </h1>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    {/* 部门选择器 - 仅在部门知识库时显示 */}
                    {selectedCategory === NewDataBaseType.PUBLIC && (
                      <div style={{ position: 'relative', flex: '0 0 auto' }} data-dropdown-container>
                        {/* 选择器输入框 */}
                        <div
                          onClick={() => setDropdownVisibleStore(!dropdownVisible)}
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
                            width: '250px',
                            height: '36px',
                            border: '1px solid #d9d9d9',
                            borderRadius: '6px',
                            backgroundColor: 'white',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0 12px',
                            fontSize: '14px',
                            color: selectedDeptId ? '#333' : '#999',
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
                            {selectedDeptId && (
                              <div
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedDept(undefined, [])
                                  setDropdownVisibleStore(false)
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
                            top: '40px',
                            left: '0',
                            width: '280px',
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
                                onSelect={handleDeptChange}
                                onExpand={handleTreeExpand}
                                selectedKeys={selectedDeptPath.length > 0 ? selectedDeptPath.map(String) : []}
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
                    )}
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => setShowCreateModal(true)}
                      style={{
                        background: '#2A5CAA',
                        borderRadius: '6px',
                        padding: '6px 12px',
                        border: 'none',
                      }}
                    >
                      新建知识库
                    </Button>
                  </div>
                </div>

                <p style={{ color: '#718096', fontSize: '16px', margin: 0 }}>
                  当前共有
                  {' '}
                  {pagination.total}
                  {' '}
                  个知识库
                </p>
              </div>

              {/* 数据库网格 */}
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
                    {databaseList.map((database, index) => renderDatabaseCard(database, index))}
                  </div>

                  {databaseList.length === 0 && !loading && (
                    <div
                      style={{
                        textAlign: 'center',
                        padding: '80px',
                        color: '#999',
                      }}
                    >
                      <DatabaseOutlined
                        style={{ fontSize: '64px', marginBottom: '16px' }}
                      />
                      <div style={{ fontSize: '16px' }}>暂无知识库</div>
                    </div>
                  )}
                </Spin>
              </div>

              {/* 底部分页区域 */}
              {pagination.total > 0 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginTop: '20px',
                    padding: '0 20px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span
                      style={{
                        color: '#666',
                        fontSize: '14px',
                        marginRight: '15px',
                      }}
                    >
                      第
                      {pagination.current}
                      {' '}
                      页，共
                      {Math.ceil(pagination.total / pagination.pageSize)}
                      {' '}
                      页
                    </span>
                    <Pagination
                      current={pagination.current}
                      pageSize={pagination.pageSize}
                      total={pagination.total}
                      showSizeChanger={false}
                      showQuickJumper={false}
                      onChange={(page) => {
                        fetchDatabaseList(page, pagination.pageSize)
                      }}
                      style={{ margin: 0 }}
                    />
                  </div>
                </div>
              )}
          </>
        </div>

        {/* 创建知识库弹窗 */}
        <Modal
          title={`新建${selectedCategory === NewDataBaseType.PERSONAL ? '个人' : '部门'}知识库`}
          open={showCreateModal}
          onCancel={handleCancelCreate}
          footer={null}
          width={500}
          style={{
            borderRadius: '12px',
          }}
        >
          <Form
            form={form}
            onFinish={handleCreateDatabase}
            layout="vertical"
            style={{ marginTop: '20px' }}
            initialValues={{
              is_public: false,
            }}
          >
            <Form.Item
              label="知识库中文名称"
              name="kb_name_zh"
              rules={[
                { required: true, message: '请输入知识库中文名称' },
                { min: 2, message: '知识库名称至少2个字符' },
                { max: 50, message: '知识库名称不能超过50个字符' },
              ]}
            >
              <Input
                placeholder="请输入知识库中文名称"
                style={{
                  borderRadius: '6px',
                  height: '40px',
                }}
              />
            </Form.Item>

            <Form.Item
              label="是否公开"
              name="is_public"
              valuePropName="checked"
              extra="公开后其他用户可以查看和使用此知识库"
            >
              <Switch checkedChildren="公开" unCheckedChildren="私有" />
            </Form.Item>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
              <Button onClick={handleCancelCreate}>
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createLoading}
                style={{
                  background: '#2A5CAA',
                  borderRadius: '6px',
                  border: 'none',
                }}
              >
                确认创建
              </Button>
            </div>
          </Form>
        </Modal>

        {/* 删除确认弹窗 */}
        <Modal
          title="删除知识库"
          open={deleteConfirmVisible}
          onCancel={cancelDeleteDatabase}
          footer={null}
          width={400}
          style={{
            borderRadius: '12px',
          }}
        >
          <div style={{ padding: '20px 0' }}>
            <p style={{ fontSize: '16px', marginBottom: '16px', color: '#333' }}>
              确定要删除知识库
              <span style={{ fontWeight: 'bold', color: '#ff4d4f' }}>
                「
                {deletingDatabase?.kb_name_zh || deletingDatabase?.kb_name_en}
                」
              </span>
              吗？
            </p>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '24px' }}>
              此操作不可撤销，知识库及其所有数据将被永久删除。
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <Button onClick={cancelDeleteDatabase}>
                取消
              </Button>
              <Button
                type="primary"
                danger
                loading={deleteLoading}
                onClick={confirmDeleteDatabase}
                style={{
                  borderRadius: '6px',
                }}
              >
                确认删除
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  )
}

export default DatabaseManagementPage
