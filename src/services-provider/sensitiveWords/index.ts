import type { ApiResponse, PaginatedResponse, PaginationParams } from '../base'
import { BaseApiService } from '../base'

export enum MaskRule {
  Asterisk = '*',
  Space = 'space',
}

export enum RiskLevel {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
}

export enum Category {
  Political = 'politics',
  Porn = 'porn',
  Violence = 'violence',
  Custom = 'custom',
}

// 敏感词数据类型
export interface SensitiveWord {
  id: number
  word: string
  maskRule: MaskRule
  category: Category
  status: boolean
  remark: string
  riskLevel: RiskLevel
  creator: string
  createTime: string
  updateTime: string
}

// 创建敏感词请求
export interface CreateSensitiveWordRequest {
  word: string
  maskRule: MaskRule
  category: Category
  status: boolean
  remark?: string
  riskLevel: RiskLevel
  creator: string
  createTime: string
}

// 更新敏感词请求
export interface UpdateSensitiveWordRequest {
  word?: string
  maskRule?: MaskRule
  category?: Category
  status?: boolean
  remark?: string
  riskLevel?: RiskLevel
  updateTime?: string
}

// 设置 mock 模式
const USE_MOCK_API = true

class SensitiveWordsService extends BaseApiService {
  constructor() {
    super('/api/sensitive-words/')
  }

  /**
   * 获取敏感词列表（分页）
   */
  async getSensitiveWords(params?: PaginationParams): Promise<PaginatedResponse<SensitiveWord>> {
    if (USE_MOCK_API) {
      return this.getSensitiveWordsMock()
    }
    return this.getPaginated<SensitiveWord>('', params)
  }

  /**
   * 创建敏感词
   */
  async createSensitiveWord(data: CreateSensitiveWordRequest): Promise<ApiResponse<SensitiveWord>> {
    if (USE_MOCK_API) {
      return this.createSensitiveWordMock(data)
    }
    return this.post<SensitiveWord>('', data)
  }

  /**
   * 更新敏感词
   */
  async updateSensitiveWord(id: number, data: UpdateSensitiveWordRequest): Promise<ApiResponse<SensitiveWord>> {
    if (USE_MOCK_API) {
      return this.updateSensitiveWordMock(id, data)
    }
    return this.put<SensitiveWord>(`/${id}`, data)
  }

  /**
   * 删除敏感词
   */
  async deleteSensitiveWord(id: number): Promise<ApiResponse<void | null>> {
    if (USE_MOCK_API) {
      return this.deleteSensitiveWordMock()
    }
    return this.delete<void>(`/${id}`)
  }

  private async getSensitiveWordsMock(): Promise<PaginatedResponse<SensitiveWord>> {
    return {
      pagination: {
        page: 1,
        pageSize: 10,
        total: 1,
        totalPages: 1,
      },
      code: 200,
      success: true,
      message: '获取敏感词列表成功',
      data: [
        {
          id: 1,
          word: '敏感词1',
          maskRule: MaskRule.Asterisk,
          category: Category.Political,
          status: true,
          remark: '备注1',
          riskLevel: RiskLevel.Low,
          creator: 'admin',
          createTime: '2021-01-01',
          updateTime: '2021-01-01',
        },
      ],
    }
  }

  private async createSensitiveWordMock(data: CreateSensitiveWordRequest): Promise<ApiResponse<SensitiveWord>> {
    return {
      code: 200,
      success: true,
      message: '创建成功！',
      data: {
        ...data,
        id: 1,
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
        remark: '备注1',
      },
    }
  }

  private async updateSensitiveWordMock(id: number, data: UpdateSensitiveWordRequest): Promise<ApiResponse<SensitiveWord>> {
    return {
      code: 200,
      success: true,
      message: '更新成功！',
      data: {
        ...data,
        id,
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
        remark: '备注1',
        creator: 'admin',
        word: '敏感词1',
        maskRule: MaskRule.Asterisk,
        category: Category.Political,
        status: true,
        riskLevel: RiskLevel.Low,
      },
    }
  }

  private async deleteSensitiveWordMock(): Promise<ApiResponse<null>> {
    return {
      code: 200,
      success: true,
      message: '删除成功！',
      data: null,
    }
  }
}

export const sensitiveWordsService = new SensitiveWordsService()
export default sensitiveWordsService
