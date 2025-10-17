/* eslint-disable style/brace-style */
import { authService } from '@/services-provider/auth'
import { useThemeStore } from '@/store/theme'
import { useUserStore } from '@/store/user'
import useDocumentTitle from '@/hooks/useDocumentTitle'

import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { Button, Card, Form, Input, message, Space, Typography } from 'antd'
import { Link, useLocation, useNavigate } from 'react-router-dom'

const { Title, Text } = Typography

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const currentTheme = useThemeStore(state => state.theme)
  const { login } = useUserStore()

  // 设置页面标题
  useDocumentTitle('登录')

  // 如果已经登录，直接跳转到主页或来源页面
  const from = (location.state as any)?.from || '/'

  const onFinish = async (values: any) => {
    console.log('登录信息:', values)

    // 模拟登录验证
    if (values.username && values.password) {
      // 真实调用API
      const response = await authService.login({
        username: values.username,
        password: values.password,
      })

      if (response.success) {
        login(response.user.username, response.user.id)
        message.success('登录成功！')
        // 跳转到来源页面或主页
        navigate(from, { replace: true })
      } else {
        message.error('登录失败！')
      }
    } else {
      message.error('用户名或密码错误！')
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
    maxWidth: 420,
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
            <UserOutlined style={{ fontSize: '28px', color: '#fff' }} />
          </div>
          <Title
            level={2}
            style={{
              margin: 0,
              color: currentTheme === 'dark' ? '#fff' : '#1a1a1a',
              fontWeight: '700',
            }}
          >
            欢迎回来
          </Title>
          <Text type="secondary" style={{ fontSize: '16px' }}>
            登录您的账号
          </Text>
        </div>

        <Form
          name="login"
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
            name="password"
            rules={[{ required: true, message: '请输入密码!' }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#667eea' }} />}
              placeholder="密码"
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
              登录
            </Button>
          </Form.Item>

          <div style={{ textAlign: 'center' }}>
            <Space>
              <Text type="secondary" style={{ fontSize: '14px' }}>
                还没有账号？
              </Text>
              <Link to="/register">
                <Text
                  style={{
                    color: '#667eea',
                    fontSize: '14px',
                    fontWeight: '600',
                  }}
                >
                  立即注册
                </Text>
              </Link>
            </Space>
          </div>
        </Form>
      </Card>
    </div>
  )
}

export default Login
