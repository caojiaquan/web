import { request } from '@/utils/request'

// 设置 mock 模式
const USE_MOCK_API = true

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
  email?: string
}

export interface AuthResponse {
  success: boolean
  user: {
    id: string
    username: string
    email?: string
  }
}

export interface RegisterResponse {
  success: boolean
  message: string
}

class AuthService {
  private baseURL = '/api/users'

  /**
   * 用户登录
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    if (USE_MOCK_API) {
      return this.loginMock(data)
    }
    return request.post(`${this.baseURL}/login`, data)
  }

  /**
   * 用户注册
   */
  async register(data: RegisterRequest): Promise<RegisterResponse> {
    if (USE_MOCK_API) {
      return this.registerMock(data)
    }
    return request.post(`${this.baseURL}/register`, data)
  }

  private async loginMock(data: LoginRequest): Promise<AuthResponse> {
    return {
      ...data,
      success: true,
      user: {
        id: '1753280257440',
        username: 'chenhm',
        email: 'chmhuaihua@163.com',
      },
    }
  }

  private async registerMock(data: RegisterRequest): Promise<RegisterResponse> {
    return {
      ...data,
      success: true,
      message: '注册成功',
    }
  }
}

export const authService = new AuthService()
