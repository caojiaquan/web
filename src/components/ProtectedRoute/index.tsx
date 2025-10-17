import { ssoService } from '@/services-provider/sso'
import { useUserStore } from '@/store/user'

import { useEffect, useState } from 'react'

import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

interface ProtectedRouteProps {
  children: React.ReactNode
}

function ProtectedRoute({ children }: ProtectedRouteProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { isLoggedIn, login } = useUserStore()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // 检查 URL query 参数中的 sso_token 和 system_code
    const sso_token = searchParams.get('sso_token')
    const system_code = searchParams.get('system_code')

    const handleSsoLogin = async (ssoToken: string, systemCode: string) => {
      try {
        setIsLoading(true)
        setError(null)

        // 调用服务端接口获取用户信息
        const response = await ssoService.getSso(ssoToken, systemCode)

        // 保存到本地存储并设置登录状态
        login(response.user_info.username, response.user_info.user_id.toString(), response.access_token)

        // 清除 URL 中的敏感参数，避免在地址栏暴露
        const newSearchParams = new URLSearchParams(searchParams)
        newSearchParams.delete('sso_token')
        newSearchParams.delete('system_code')

        // 根据 system_code 跳转到对应页面
        if (systemCode === 'qa') {
          navigate('/chat', { replace: true })
        } else if (systemCode === 'database') {
          navigate('/database', { replace: true })
        } else if (systemCode === 'help') {
          navigate('/assistant', { replace: true })
        } else {
          // 默认跳转到首页
          navigate('/chat', { replace: true })
        }
      } catch (err) {
        console.error('SSO登录失败:', err)
        setError('登录失败，请重试')
        // 登录失败时跳转到登录页
        window.location.href = 'http://10.1.3.11:8080'
      } finally {
        setIsLoading(false)
      }
    }

    if (sso_token && system_code) {
      // 执行 SSO 登录流程
      handleSsoLogin(sso_token, system_code)
      return
    }

    if (!isLoggedIn) {
      // 保存当前路径，登录后可以重定向回来
      window.location.href = 'http://10.1.3.11:8080'
    }
  }, [isLoggedIn, login, navigate, location.pathname, location.search, searchParams, setSearchParams])

  // 显示加载状态
  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '16px',
      }}
      >
        正在登录中...
      </div>
    )
  }

  // 显示错误信息
  if (error) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '16px',
        color: '#ff4d4f',
      }}
      >
        <div>{error}</div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            marginTop: '16px',
            padding: '8px 16px',
            border: '1px solid #d9d9d9',
            borderRadius: '4px',
            background: '#fff',
            cursor: 'pointer',
          }}
        >
          重新加载
        </button>
      </div>
    )
  }

  if (!isLoggedIn) {
    return null
  }

  return <>{children}</>
}

export default ProtectedRoute
