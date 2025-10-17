import DeepSeekService from './deepseek'
import GeminiService from './google'
import OpenAIService from './openai'

// 导出AI服务提供商
export const SERVICE_PROVIDER_MAPPING = {
  Gemini: GeminiService,
  OpenAI: OpenAIService,
  DeepSeek: DeepSeekService,
}

type ProviderName = keyof typeof SERVICE_PROVIDER_MAPPING

export function getServiceProviderConstructor(provider: ProviderName) {
  if (provider in SERVICE_PROVIDER_MAPPING)
    return SERVICE_PROVIDER_MAPPING[provider as keyof typeof SERVICE_PROVIDER_MAPPING]

  throw new Error(`Provider ${provider} not found`)
}

export function getProviderDefaultApiHost(provider: string) {
  if (provider in SERVICE_PROVIDER_MAPPING) {
    const ServiceClass = getServiceProviderConstructor(provider as ProviderName)
    return new ServiceClass().getApiHost()
  }

  throw new Error(`Provider ${provider} not found`)
}

// 导出新的API服务
export { authService } from './auth'
// 导出类型
export type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from './auth'
export type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
} from './base'
export { chatService } from './chat'
export type {
  Conversation,
  Message,
  SendMessageRequest,
  SendMessageResponse,
} from './chat'

export { chatDbService } from './chatDb'

export { databaseService } from './database'
export type {
  AddFileRequest,
  CreateDatabaseRequest,
  Database,
  DatabaseDetailResponse,
  DatabaseListRequest,
  DatabaseListResponse,
  DbFileItem,
  DeleteFileRequest,
} from './database'

export { filesService } from './files'

export type {
  BatchDeleteRequest,
  DeleteFileRequest,
  FileItem,
  FileListQueryParams,
  FileUploadProgress,
  UploadFileRequest,
  UploadFileResponse,
} from './files'

export { newChatService } from './newChat'

export type {
  NewChatMessage,
  NewChatSession,
  SendNewChatMessageRequest,
  StreamNewChatCallbacks,
} from './newChat'

export { sensitiveWordsService } from './sensitiveWords'

export type {
  CreateSensitiveWordRequest,
  SensitiveWord,
  UpdateSensitiveWordRequest,
} from './sensitiveWords'

export { userService } from './user'

export type {
  ChangePasswordRequest,
  UpdateProfileRequest,
  UserProfile,
} from './user'
