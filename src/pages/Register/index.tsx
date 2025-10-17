/* eslint-disable style/operator-linebreak */
/* eslint-disable style/brace-style */
import { authService } from '@/services-provider/auth'
import { useThemeStore } from '@/store/theme'
import useDocumentTitle from '@/hooks/useDocumentTitle'
import {
  LockOutlined,
  MailOutlined,
  SafetyOutlined,
  UserOutlined,
} from '@ant-design/icons'

import { Button, Card, Form, Input, message, Space, Typography } from 'antd'
import { Link, useNavigate } from 'react-router-dom'

const { Title, Text } = Typography

function Register() {
  const navigate = useNavigate()
  const currentTheme = useThemeStore(state => state.theme)

  // 设置页面标题
  useDocumentTitle('注册')

  const onFinish = async (values: any) => {
    console.log('注册信息:', values)

    // 模拟注册验证
    if (
      values.username &&
      values.email &&
      values.password &&
      values.confirmPassword
    ) {
      // 真实调用API
      const response = await authService.register({
        username: values.username,
        password: values.password,
        email: values.email,
      })

      if (response.success) {
        message.success(response.message)

        // 跳转到登录页
        navigate('/login')
      }
    } else {
      message.error('请填写完整的注册信息！')
    }
  }

  const backgroundStyle = {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background:
      currentTheme === 'dark'
        ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '20px',
  }

  const cardStyle = {
    width: '100%',
    maxWidth: 480,
    borderRadius: '16px',
    boxShadow:
      currentTheme === 'dark'
        ? '0 20px 40px rgba(0, 0, 0, 0.3)'
        : '0 20px 40px rgba(0, 0, 0, 0.1)',
    border: 'none',
    background: currentTheme === 'dark' ? '#1f1f1f' : '#ffffff',
  }

  const inputStyle = {
    borderRadius: '8px',
    height: '48px',
    fontSize: '16px',
  }

  const buttonStyle = {
    height: '48px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
  }

  return (
    <div style={backgroundStyle}>
      <Card style={cardStyle}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              boxShadow: '0 8px 16px rgba(102, 126, 234, 0.3)',
            }}
          >
            <SafetyOutlined style={{ fontSize: '28px', color: '#fff' }} />
          </div>
          <Title
            level={2}
            style={{
              margin: 0,
              color: currentTheme === 'dark' ? '#fff' : '#1a1a1a',
              fontWeight: '700',
            }}
          >
            创建账号
          </Title>
          <Text type="secondary" style={{ fontSize: '16px' }}>
            加入 JBKB，开启智能对话之旅
          </Text>
        </div>

        <Form
          name="register"
          onFinish={onFinish}
          autoComplete="off"
          layout="vertical"
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名!' }]}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#667eea' }} />}
              placeholder="用户名"
              style={inputStyle}
            />
          </Form.Item>

          <Form.Item
            name="email"
            rules={[
              { required: true, message: '请输入邮箱!' },
              { type: 'email', message: '请输入有效的邮箱地址!' },
            ]}
          >
            <Input
              prefix={<MailOutlined style={{ color: '#667eea' }} />}
              placeholder="邮箱"
              style={inputStyle}
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: '请输入密码!' },
              { min: 6, message: '密码至少6位!' },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#667eea' }} />}
              placeholder="密码"
              style={inputStyle}
            />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: '请确认密码!' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error('两次输入的密码不一致!'))
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#667eea' }} />}
              placeholder="确认密码"
              style={inputStyle}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 16 }}>
            <Button
              type="primary"
              htmlType="submit"
              style={{
                ...buttonStyle,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                width: '100%',
              }}
            >
              创建账号
            </Button>
          </Form.Item>

          <div style={{ textAlign: 'center' }}>
            <Space>
              <Text type="secondary" style={{ fontSize: '14px' }}>
                已有账号？
              </Text>
              <Link to="/login">
                <Text
                  style={{
                    color: '#667eea',
                    fontSize: '14px',
                    fontWeight: '600',
                  }}
                >
                  立即登录
                </Text>
              </Link>
            </Space>
          </div>
        </Form>
      </Card>
    </div>
  )
}

export default Register
