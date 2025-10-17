/* eslint-disable style/comma-dangle */
/* eslint-disable style/operator-linebreak */
/* eslint-disable perfectionist/sort-named-imports */
/* eslint-disable import/consistent-type-specifier-style */
/* eslint-disable style/brace-style */
import { sensitiveWordsService } from '@/services-provider'
import {
  Category,
  MaskRule,
  RiskLevel,
  type CreateSensitiveWordRequest,
  type SensitiveWord,
  type UpdateSensitiveWordRequest,
} from '@/services-provider/sensitiveWords'
import { useThemeStore } from '@/store/theme'
import { useUserStore } from '@/store/user'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'

import {
  Button,
  Form,
  Input,
  message,
  Modal,
  Popconfirm,
  Radio,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd'
import { useEffect, useState } from 'react'

const { Title, Text } = Typography
const { TextArea } = Input

// 脱敏规则选项
const DESENSITIZE_RULES = [
  { label: '星号（*）', value: MaskRule.Asterisk },
  { label: '空格', value: MaskRule.Space },
]

// 敏感词类别选项
const CATEGORIES = [
  { label: '政治', value: Category.Political },
  { label: '色情', value: Category.Porn },
  { label: '暴力', value: Category.Violence },
  { label: '自定义', value: Category.Custom },
]

// 风险等级
const RISK_LEVELS = [
  { label: '低', value: RiskLevel.Low },
  { label: '中', value: RiskLevel.Medium },
  { label: '高', value: RiskLevel.High },
]

function SensitiveWords() {
  const [sensitiveWords, setSensitiveWords] = useState<SensitiveWord[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [isModalVisible, setIsModalVisible] = useState(false)
  const [editingWord, setEditingWord] = useState<SensitiveWord | null>(null)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  })
  const [form] = Form.useForm()
  const currentTheme = useThemeStore(state => state.theme)

  // 加载敏感词列表
  const loadSensitiveWords = async (page = 1, pageSize = 10) => {
    try {
      setLoading(true)
      const response = await sensitiveWordsService.getSensitiveWords({
        page,
        pageSize,
      })

      if (response.code === 200) {
        setSensitiveWords(response.data)
        if (response.pagination) {
          setPagination({
            current: response.pagination.page,
            pageSize: response.pagination.pageSize,
            total: response.pagination.total,
          })
        } else {
          setPagination({
            current: 1,
            pageSize: 100,
            total: response.data.length,
          })
        }
      } else {
        message.error(response.message || '获取敏感词列表失败')
      }
    } catch (error) {
      console.error('加载敏感词失败:', error)
      message.error('网络错误，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  // 初始化加载数据
  useEffect(() => {
    loadSensitiveWords()
  }, [])

  // 打开新增弹窗
  const handleAdd = () => {
    setEditingWord(null)
    form.resetFields()
    setIsModalVisible(true)
  }

  // 打开编辑弹窗
  const handleEdit = (word: SensitiveWord) => {
    setEditingWord(word)
    form.setFieldsValue(word)
    setIsModalVisible(true)
  }

  // 提交表单
  const handleSubmit = async () => {
    try {
      setSubmitting(true)
      const values = await form.validateFields()

      if (editingWord) {
        // 编辑模式
        const request = {
          ...values,
          updateTime: new Date().toISOString(),
        } as UpdateSensitiveWordRequest
        const response = await sensitiveWordsService.updateSensitiveWord(
          editingWord.id,
          request
        )
        if (response.code === 200) {
          message.success('修改成功')
          await loadSensitiveWords(pagination.current, pagination.pageSize)
        } else {
          message.error(response.message || '修改失败')
        }
      } else {
        // 新增模式
        const request = {
          ...values,
          creator: useUserStore.getState().username || '',
          createTime: new Date().toISOString(),
        } as CreateSensitiveWordRequest
        const response =
          await sensitiveWordsService.createSensitiveWord(request)
        if (response.code === 200) {
          message.success('添加成功')
          await loadSensitiveWords(1, pagination.pageSize) // 回到第一页
        } else {
          message.error(response.message || '添加失败')
        }
      }

      setIsModalVisible(false)
      form.resetFields()
    } catch (error) {
      if (error instanceof Error && error.message.includes('validateFields')) {
        // 表单验证失败，不显示错误消息
        return
      }
      console.error('提交失败:', error)
      message.error('操作失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  // 删除敏感词
  const handleDelete = async (id: number) => {
    try {
      const response = await sensitiveWordsService.deleteSensitiveWord(id)
      if (response.success) {
        message.success('删除成功')
        await loadSensitiveWords(pagination.current, pagination.pageSize)
      } else {
        message.error(response.message || '删除失败')
      }
    } catch (error) {
      console.error('删除失败:', error)
      message.error('删除失败，请稍后重试')
    }
  }

  // 处理分页变化
  const handleTableChange = (page: number, pageSize: number) => {
    loadSensitiveWords(page, pageSize)
  }

  // 表格列定义
  const columns = [
    {
      title: '敏感词内容',
      dataIndex: 'word',
      key: 'word',
      width: 150,
      render: (text: string) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    {
      title: '脱敏规则',
      dataIndex: 'maskRule',
      key: 'maskRule',
      width: 100,
      render: (rule: MaskRule) =>
        rule === MaskRule.Asterisk ? '星号（*）' : '空格',
    },
    {
      title: '敏感词类别',
      dataIndex: 'category',
      key: 'category',
      width: 100,
      render: (category: Category) => {
        const categoryMap = {
          [Category.Political]: '政治',
          [Category.Porn]: '色情',
          [Category.Violence]: '暴力',
          [Category.Custom]: '自定义',
        }
        return categoryMap[category as keyof typeof categoryMap] || category
      },
    },
    {
      title: '风险等级',
      dataIndex: 'riskLevel',
      key: 'riskLevel',
      width: 100,
      render: (riskLevel: RiskLevel) =>
        riskLevel === RiskLevel.High
          ? '高风险'
          : riskLevel === RiskLevel.Medium
            ? '中风险'
            : '低风险',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: boolean) => (
        <Tag color={status ? 'green' : 'red'}>{status ? '启用' : '禁用'}</Tag>
      ),
    },
    {
      title: '录入人',
      dataIndex: 'creator',
      key: 'creator',
      width: 100,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 180,
    },
    {
      title: '操作',
      key: 'action',
      width: 240,
      render: (_: unknown, record: SensitiveWord) => (
        <Space size="middle">
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这个敏感词吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div
      style={{
        padding: 24,
        background: currentTheme === 'dark' ? '#141414' : '#fff',
        minHeight: 'calc(100vh - 64px)',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ marginBottom: 24 }}>
          <Title level={2}>敏感词管理</Title>
          <Text type="secondary">
            管理聊天中的敏感词汇，系统会自动过滤包含敏感词的消息
          </Text>
        </div>

        <div style={{ marginBottom: 16 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增敏感词
          </Button>
        </div>

        <Spin spinning={loading}>
          <Table
            columns={columns}
            dataSource={sensitiveWords}
            rowKey="id"
            bordered
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: total => `共 ${total} 条记录`,
              onChange: handleTableChange,
              onShowSizeChange: handleTableChange,
            }}
          />
        </Spin>

        {/* 新增/编辑弹窗 */}
        <Modal
          title={editingWord ? '编辑敏感词' : '新增敏感词'}
          open={isModalVisible}
          onOk={handleSubmit}
          onCancel={() => setIsModalVisible(false)}
          okText="确定"
          cancelText="取消"
          width={600}
          destroyOnClose
          confirmLoading={submitting}
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              maskRule: MaskRule.Asterisk,
              category: Category.Political,
              riskLevel: RiskLevel.Low,
              status: true,
              remark: '',
            }}
          >
            <Form.Item
              label="敏感词内容"
              name="word"
              rules={[
                { required: true, message: '请输入敏感词内容' },
                { max: 50, message: '敏感词内容不能超过50个字符' },
              ]}
            >
              <Input placeholder="请输入敏感词内容" />
            </Form.Item>

            <Form.Item
              label="脱敏规则"
              name="maskRule"
              rules={[{ required: true, message: '请选择脱敏规则' }]}
            >
              <Radio.Group options={DESENSITIZE_RULES} />
            </Form.Item>

            <Form.Item
              label="敏感词类别"
              name="category"
              rules={[{ required: true, message: '请选择敏感词类别' }]}
            >
              <Radio.Group options={CATEGORIES} />
            </Form.Item>

            <Form.Item
              label="风险等级"
              name="riskLevel"
              rules={[{ required: true, message: '请选择风险等级' }]}
            >
              <Radio.Group options={RISK_LEVELS} />
            </Form.Item>

            <Form.Item label="状态" name="status" valuePropName="checked">
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>

            <Form.Item
              label="备注"
              name="remark"
              rules={[{ max: 200, message: '备注不能超过200个字符' }]}
            >
              <TextArea
                placeholder="请输入备注信息"
                rows={3}
                showCount
                maxLength={200}
              />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </div>
  )
}

export default SensitiveWords
