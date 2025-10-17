import { BaseApiService } from '../base'

export interface UserProfile {
  id: string
  username: string
  email?: string
  avatar?: string
  nickname?: string
  bio?: string
  createdAt: string
  updatedAt: string
}

export interface UpdateProfileRequest {
  nickname?: string
  email?: string
  avatar?: string
  bio?: string
}

export interface ChangePasswordRequest {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

class UserService extends BaseApiService {
  constructor() {
    super('/api/user')
  }

  /**
   * 获取用户信息
   */
  async getUserInfo(): Promise<UserProfile> {
    const response = await this.get<UserProfile>('/profile')
    return response.data
  }

  /**
   * 更新用户资料
   */
  async updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
    const response = await this.put<UserProfile>('/profile', data)
    return response.data
  }

  /**
   * 修改密码
   */
  async changePassword(data: ChangePasswordRequest): Promise<void> {
    await this.put('/password', data)
  }

  /**
   * 上传头像
   */
  async uploadAvatar(file: File): Promise<{ avatar: string }> {
    const response = await this.uploadFile<{ avatar: string }>('/avatar', file)
    return response.data
  }

  /**
   * 删除账号
   */
  async deleteAccount(password: string): Promise<void> {
    await this.delete('/account', { password })
  }

  /**
   * 获取用户统计信息
   */
  async getStats(): Promise<{
    totalConversations: number
    totalMessages: number
    totalTokens: number
    joinDate: string
  }> {
    const response = await this.get('/stats')
    return response.data
  }

  /**
   * 获取用户设置
   */
  async getSettings(): Promise<{
    theme: 'light' | 'dark' | 'auto'
    language: string
    notifications: boolean
    autoSave: boolean
  }> {
    const response = await this.get('/settings')
    return response.data
  }

  /**
   * 更新用户设置
   */
  async updateSettings(settings: {
    theme?: 'light' | 'dark' | 'auto'
    language?: string
    notifications?: boolean
    autoSave?: boolean
  }): Promise<void> {
    await this.put('/settings', settings)
  }
}

export const userService = new UserService()
