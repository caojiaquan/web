# API 服务使用说明

本项目提供了完整的 API 服务封装，包括用户认证、聊天功能和用户管理等功能。

## 服务概览

### 1. 认证服务 (AuthService)
处理用户登录、注册、登出等认证相关功能。

### 2. 聊天服务 (ChatService)
处理消息发送、对话管理、历史记录等功能。

### 3. 用户服务 (UserService)
处理用户资料管理、设置、统计等功能。

## 使用示例

### 认证服务使用

```typescript
import { authService } from '@/services-provider'

// 用户登录
const loginResult = await authService.login({
  username: 'testuser',
  password: 'password123'
})

if (loginResult.success) {
  // 保存 token
  const { request } = await import('@/utils/request')
  request.setToken(loginResult.data.token)
  
  // 更新用户状态
  console.log('登录成功:', loginResult.data.user)
}

// 用户注册
const registerResult = await authService.register({
  username: 'newuser',
  password: 'password123',
  email: 'user@example.com'
})

// 检查 token 有效性
const tokenCheck = await authService.checkToken()
```

### 聊天服务使用

```typescript
import { chatService } from '@/services-provider'

// 发送消息
const messageResult = await chatService.sendMessage({
  content: '你好，请介绍一下自己',
  conversationId: 'conv-123', // 可选，不提供则创建新对话
  model: 'gpt-3.5-turbo',
  temperature: 0.7
})

// 获取对话列表
const conversations = await chatService.getConversations()

// 获取单个对话详情
const conversation = await chatService.getConversation('conv-123')

// 创建新对话
const newConversation = await chatService.createConversation('新对话')

// 更新对话标题
await chatService.updateConversationTitle('conv-123', '更新后的标题')

// 删除对话
await chatService.deleteConversation('conv-123')
```

### 用户服务使用

```typescript
import { userService } from '@/services-provider'

// 获取用户信息
const userInfo = await userService.getUserInfo()

// 更新用户资料
const updatedProfile = await userService.updateProfile({
  nickname: '新昵称',
  email: 'newemail@example.com',
  bio: '个人简介'
})

// 修改密码
await userService.changePassword({
  oldPassword: 'oldpass',
  newPassword: 'newpass',
  confirmPassword: 'newpass'
})

// 上传头像
const fileInput = document.querySelector('input[type="file"]')
if (fileInput?.files?.[0]) {
  const avatarResult = await userService.uploadAvatar(fileInput.files[0])
  console.log('头像上传成功:', avatarResult.avatar)
}

// 获取用户统计
const stats = await userService.getStats()
console.log('用户统计:', stats)

// 获取用户设置
const settings = await userService.getSettings()

// 更新用户设置
await userService.updateSettings({
  theme: 'dark',
  language: 'zh-CN',
  notifications: true
})
```

## 错误处理

所有服务方法都会抛出异常，建议使用 try-catch 进行错误处理：

```typescript
try {
  const result = await authService.login({
    username: 'user',
    password: 'pass'
  })
  console.log('登录成功:', result)
} catch (error) {
  console.error('登录失败:', error.message)
  // 显示错误提示给用户
}
```

## 类型定义

所有服务都提供了完整的 TypeScript 类型定义，可以在开发时获得良好的类型提示：

```typescript
import type { 
  LoginRequest, 
  AuthResponse, 
  Message, 
  Conversation,
  UserProfile 
} from '@/services-provider'

// 使用类型
const loginData: LoginRequest = {
  username: 'user',
  password: 'pass'
}
```

## 配置说明

### 基础 URL 配置

服务默认使用相对路径，通过 Vite 代理转发到后端服务。如需修改，可以在 `vite.config.ts` 中配置代理：

```typescript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
```

### Token 管理

认证成功后，token 会自动添加到后续请求的 Authorization 头中：

```typescript
// 设置 token
const { request } = await import('@/utils/request')
request.setToken('your-jwt-token')

// 清除 token（登出时使用）
request.clearToken()
```

## 扩展服务

如需添加新的服务，可以继承 `BaseApiService` 类：

```typescript
import { BaseApiService } from '@/services-provider/base'

class CustomService extends BaseApiService {
  constructor() {
    super('/api/custom')
  }

  async customMethod(): Promise<any> {
    return this.get('/endpoint')
  }
}

export const customService = new CustomService()
``` 