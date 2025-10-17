interface RequestOptions extends RequestInit {
  timeout?: number
}

// 从 localStorage 获取 store 中的 token
const getStoreToken = (): string | null => {
  try {
    // 直接从 localStorage 读取 store 中的 token
    const userStorage = localStorage.getItem('user-storage')
    if (userStorage) {
      const parsed = JSON.parse(userStorage)
      return parsed?.state?.token || null
    }
    return null
  } catch {
    return null
  }
}

class HttpClient {
  private baseURL: string
  private timeout: number
  private token: string | null = null

  constructor(baseURL = '', timeout = 10000) {
    this.baseURL = baseURL
    this.timeout = timeout
  }

  setToken(token: string) {
    this.token = token
  }

  clearToken() {
    this.token = null
  }

  getToken(): string | null {
    return this.token || getStoreToken()
  }

  private async request<T>(url: string, options: RequestOptions = {}): Promise<T> {
    const { timeout = this.timeout, ...fetchOptions } = options

    const headers = new Headers(fetchOptions.headers)

    // 添加认证token，优先使用设置的 token，否则从 store 中获取
    const authToken = this.token || getStoreToken()
    if (authToken) {
      headers.set('Authorization', `Bearer ${authToken}`)
    }

    // 设置默认Content-Type（但不为FormData设置）
    if (!headers.has('Content-Type') && !(fetchOptions.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json')
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(`${this.baseURL}${url}`, {
        ...fetchOptions,
        headers,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    }
    catch (error) {
      clearTimeout(timeoutId)

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('请求超时')
        }
        throw error
      }

      throw new Error('网络请求失败')
    }
  }

  async get<T>(url: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(url, { ...options, method: 'GET' })
  }

  async post<T>(url: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'POST',
      body: data instanceof FormData ? data : (data ? JSON.stringify(data) : undefined),
    })
  }

  async put<T>(url: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async delete<T>(url: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(url, { ...options, method: 'DELETE' })
  }

  async patch<T>(url: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    })
  }
}

export const request = new HttpClient()

// 为了向后兼容，提供一个默认导出
export default request
