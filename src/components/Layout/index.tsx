/* eslint-disable style/multiline-ternary */
import { useThemeStore } from '@/store/theme'
import { useUserStore } from '@/store/user'
import {
  AppstoreOutlined,
  CodeOutlined,
  LogoutOutlined,
  SafetyOutlined,
  SettingOutlined,
  UserOutlined,
} from '@ant-design/icons'

import {
  Layout as AntLayout,
  App,
  Button,
  ConfigProvider,
  Dropdown,
  Space,
  theme,
  Typography,
} from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { getPageTitle } from '@/constants/routeTitles'
import Logo from '../Logo'

const { Header, Content } = AntLayout
const { Text } = Typography

function Layout() {
  const navigate = useNavigate()
  const location = useLocation()
  const currentTheme = useThemeStore(state => state.theme)
  const { username, logout, isLoggedIn } = useUserStore()

  // 动态设置页面标题
  useEffect(() => {
    const title = getPageTitle(location.pathname)
    document.title = title === '扩维' ? title : `扩维 - ${title}`
  }, [location.pathname])

  const algorithm =
    currentTheme === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  const handleLogin = () => {
    navigate('/login')
  }

  const handleRegister = () => {
    navigate('/register')
  }

  const handleLogout = () => {
    logout()
    window.location.href = 'http://10.1.3.11:8080'
  }

  // 设置下拉菜单
  const settingsMenuItems = [
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: '设置',
    },
    {
      key: '/sensitive-words',
      icon: <SafetyOutlined />,
      label: '敏感词管理',
    },
  ]

  // 应用下拉菜单
  const applicationsMenuItems = [
    {
      key: '/applications',
      icon: <AppstoreOutlined />,
      label: '应用',
    },
    {
      key: '/dev-assistant',
      icon: <CodeOutlined />,
      label: '研发助手',
    },
  ]

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ]

  // 菜单样式配置
  const menuStyle = {
    minWidth: 140,
    borderRadius: 8,
    boxShadow:
      currentTheme === 'dark'
        ? '0 4px 12px rgba(0, 0, 0, 0.3)'
        : '0 4px 12px rgba(0, 0, 0, 0.15)',
    border: currentTheme === 'dark' ? '1px solid #303030' : '1px solid #f0f0f0',
    background: currentTheme === 'dark' ? '#1f1f1f' : '#fff',
  }

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm,
        cssVar: { key: 'antd-css-var' },
        hashed: false,
      }}
    >
      <App>
        <AntLayout style={{ minHeight: '100vh' }}>
          <Header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: currentTheme === 'dark' ? '#141414' : '#fff',
              borderBottom: `1px solid ${currentTheme === 'dark' ? '#303030' : '#f0f0f0'}`,
              position: 'sticky',
              top: 0,
              zIndex: 1000,
              height: '64px', // 明确设置高度
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <Logo width="120px" height="60px" />
              {/* <Space size="large">
                <Button
                  type="text"
                  size="large"
                  icon={<MessageOutlined />}
                  onClick={() => navigate('/')}
                  style={{
                    color: currentTheme === 'dark' ? '#fff' : '#000',
                    fontWeight: '500',
                  }}
                >
                  对话
                </Button>
                <Button
                  type="text"
                  size="large"
                  icon={<BookOutlined />}
                  onClick={() => navigate('/knowledge-base')}
                  style={{
                    color: currentTheme === 'dark' ? '#fff' : '#000',
                    fontWeight: '500',
                  }}
                >
                  个人知识库
                </Button>
                <Dropdown
                  menu={{
                    items: applicationsMenuItems,
                    onClick: handleMenuClick,
                  }}
                  placement="bottomLeft"
                  trigger={['hover']}
                  overlayStyle={{
                    ...menuStyle,
                    marginTop: '8px',
                  }}
                >
                  <Button
                    type="text"
                    size="large"
                    icon={<AppstoreOutlined />}
                    style={{
                      color: currentTheme === 'dark' ? '#fff' : '#000',
                      fontWeight: '500',
                    }}
                  >
                    应用
                  </Button>
                </Dropdown>
                <Button
                  type="text"
                  size="large"
                  icon={<ToolOutlined />}
                  onClick={() => navigate('/tools')}
                  style={{
                    color: currentTheme === 'dark' ? '#fff' : '#000',
                    fontWeight: '500',
                  }}
                >
                  工具
                </Button>
                <Dropdown
                  menu={{
                    items: settingsMenuItems,
                    onClick: handleMenuClick,
                  }}
                  placement="bottomLeft"
                  trigger={['hover']}
                  overlayStyle={{
                    ...menuStyle,
                    marginTop: '8px',
                  }}
                >
                  <Button
                    type="text"
                    size="large"
                    icon={<SettingOutlined />}
                    style={{
                      color: currentTheme === 'dark' ? '#fff' : '#000',
                      fontWeight: '500',
                    }}
                  >
                    设置
                  </Button>
                </Dropdown>
              </Space> */}
            </div>
            <Space>
              {/* <DarkButton /> */}
              {isLoggedIn ? (
                <Dropdown
                  menu={{
                    items: userMenuItems,
                  }}
                  placement="bottomRight"
                  trigger={['click']}
                  overlayStyle={{
                    ...menuStyle,
                    marginTop: '8px',
                  }}
                >
                  <Button
                    type="text"
                    icon={<UserOutlined />}
                    size="large"
                    style={{
                      color: currentTheme === 'dark' ? '#fff' : '#000',
                      border: `1px solid ${
                        currentTheme === 'dark' ? '#333' : '#e8e8e8'
                      }`,
                      borderRadius: '6px',
                      padding: '4px 12px',
                    }}
                  >
                    <Text
                      style={{
                        marginLeft: 8,
                        color: currentTheme === 'dark' ? '#fff' : '#000',
                      }}
                    >
                      {username || '用户'}
                    </Text>
                  </Button>
                </Dropdown>
              ) : (
                <>
                  <Button
                    type="primary"
                    onClick={handleLogin}
                    icon={<UserOutlined />}
                    size="large"
                    style={{
                      borderRadius: '6px',
                    }}
                  >
                    登录
                  </Button>
                  <Button
                    onClick={handleRegister}
                    size="large"
                    style={{
                      borderRadius: '6px',
                    }}
                  >
                    注册
                  </Button>
                </>
              )}
            </Space>
          </Header>
          <Content style={{ padding: 0 }}>
            <Outlet />
          </Content>
        </AntLayout>
      </App>
    </ConfigProvider>
  )
}

export default Layout
