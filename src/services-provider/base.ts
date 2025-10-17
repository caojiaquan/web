import type { IMessage } from '@/db/interface'
import type { SSEOutput, XReadableStream } from '@/utils/stream'
import type {
  ChatCompletionsCallbacks,
  SendChatCompletionsOptions,
  ServiceConstructorOptions,
} from './interface'
import { request } from '@/utils/request'

export interface ApiResponse<T = any> {
  success: boolean
  data: T
  message: string
  code?: number
}

export interface PaginationParams {
  page?: number
  pageSize?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export abstract class BaseApiService {
  protected baseURL: string

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  /**
   * GET请求
   */
  protected async get<T>(url: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    const queryString = params ? `?${new URLSearchParams(params).toString()}` : ''
    return request.get(`${this.baseURL}${url}${queryString}`)
  }

  /**
   * GET请求
   */
  protected async getWithOtherResponse<T>(url: string, params?: Record<string, any>): Promise<T> {
    const queryString = params ? `?${new URLSearchParams(params).toString()}` : ''
    return request.get(`${this.baseURL}${url}${queryString}`)
  }

  /**
   * POST请求
   */
  protected async post<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    return request.post(`${this.baseURL}${url}`, data, { timeout: 60000 })
  }

  /**
   * PUT请求
   */
  protected async put<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    return request.put(`${this.baseURL}${url}`, data)
  }

  /**
   * DELETE请求
   */
  protected async delete<T>(url: string, params?: any): Promise<ApiResponse<T>> {
    return request.delete(`${this.baseURL}${url}`, params)
  }

  /**
   * PATCH请求
   */
  protected async patch<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    return request.patch(`${this.baseURL}${url}`, data)
  }

  /**
   * 分页请求
   */
  protected async getPaginated<T>(
    url: string,
    params?: PaginationParams & Record<string, any>,
  ): Promise<PaginatedResponse<T>> {
    return this.get(url, params) as Promise<PaginatedResponse<T>>
  }

  /**
   * 上传文件（基础方法）
   */
  protected async uploadFileBase<T>(
    url: string,
    file: File,
    additionalData?: Record<string, string | Blob>,
    _onProgress?: (progress: number) => void,
  ): Promise<T> {
    const formData = new FormData()
    formData.append('file', file)

    // 添加额外的表单数据
    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        formData.append(key, value)
      })
    }

    return request.post(`${this.baseURL}${url}`, formData)
  }

  /**
   * 下载文件
   */
  protected async downloadFile(url: string, filename?: string): Promise<void> {
    const token = request.getToken()
    const response = await fetch(`${this.baseURL}${url}`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })

    if (!response.ok) {
      throw new Error('下载失败')
    }

    const blob = await response.blob()
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename || 'download'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
  }
}

export default abstract class BaseService {
  protected apiHost: string
  protected apiKey: string
  protected model: string
  protected temperature: number = 0.7

  constructor(options: ServiceConstructorOptions) {
    this.apiHost = options.apiHost
    this.apiKey = options.apiKey
    this.model = options.model
    this.temperature = options.temperature
  }

  validator() {
    if (!this.apiKey) {
      throw new Error('apiKey is required')
    }
    if (!this.model) {
      throw new Error('model is required')
    }
    if (!this.apiHost) {
      throw new Error('apiHost is required')
    }
  }

  setTemperature(temperature: number) {
    this.temperature = temperature
  }

  setApiKey(apiKey: string) {
    this.apiKey = apiKey
  }

  setApiHost(apiHost: string) {
    this.apiHost = apiHost
  }

  setModel(model: string) {
    this.model = model
  }

  getApiHost(): string {
    return this.apiHost
  }

  async parseSse(reader: ReadableStreamDefaultReader<SSEOutput>, callbacks?: ChatCompletionsCallbacks) {
    let message = ''
    let reasoningContent = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          callbacks?.onSuccess?.({ message, reasoningContent })
          break
        }

        if (value) {
          const result = this.extractContent(value)
          message += result.message
          reasoningContent += result.reasoningContent
          callbacks?.onUpdate?.({ message, reasoningContent })
        }
      }
    }
    catch (e) {
      const error = e as Error
      callbacks?.onError?.(error)
    }
  }

  abstract extractContent(output: unknown): { message: string, reasoningContent: string }

  abstract transformRequestBody(messages: IMessage[]): unknown

  abstract sendChatCompletions(messages: IMessage[], options?: SendChatCompletionsOptions): Promise<XReadableStream>
}
