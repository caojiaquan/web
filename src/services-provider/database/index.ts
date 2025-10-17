import type { ApiResponse } from '../base'
import { BaseApiService } from '../base'

// 配置是否使用 Mock 模式（开发时可以设置为 true）
const USE_MOCK_API = false // 改为 false 即可使用真实 API

export interface DbFileItem {
  file_id?: string
  filename: string
  path?: string
  created_at?: number
  type?: string
}

export interface Database {
  id?: number
  kb_name_zh: string
  kb_name_en: string
  description?: string
  created_at?: number
  updated_at?: number
  db_id?: string
  db_type?: string
  metaname?: string
  files?: DbFileItem[]
}

export interface DatabaseListRequest {
  page: number
  pageSize: number
}

// 服务端返回的结构
export interface ServerListResponse {
  databases: Database[]
}

// 暴露给前端的结构
export interface DatabaseListResponse {
  data: Database[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 创建数据库请求结构
export interface CreateDatabaseRequest {
  name: string
  description?: string
}

export enum NewDataBaseType {
  PERSONAL = 1,
  PUBLIC = 2,
}

export interface NewDataBase {
  id?: number
  is_public?: boolean
  kb_code?: string
  kb_name_en?: string
  kb_name_zh?: string
  kb_type?: NewDataBaseType
  parent_code?: string
  dep_id?: number
  dep_name?: string
}

export interface NewDataBaseListRequest {
  page: number
  pageSize: number
  kb_type?: NewDataBaseType
  parent_code?: string
  dept_id?: number
}

export interface NewDataBaseListResponse {
  data: NewDataBase[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface NewCreateDatabaseRequest {
  is_public: boolean
  kb_code: string
  kb_name_en: string
  kb_name_zh: string
  kb_type: string
  parent_code: string
  dept_id: number
  dept_name: string
}

export interface PreviewLine {
  file_id: string
  hash: string
  id: number
  text: string
}
export interface PreviewFile {
  lines: PreviewLine[]
}

export interface Department {
  dept_id: number
  dept_name: string
  parent_id: number
  order_num: number
  leader: string
}

class DatabaseService extends BaseApiService {
  constructor() {
    super('/api')
  }

  async getDepartmentList(): Promise<ApiResponse<Department[]>> {
    if (USE_MOCK_API) {
      return this.getDepartmentListMock()
    }
    const serverResponse = await this.get<Department[]>('/dept/list')
    return serverResponse
  }

  getDepartmentListMock(): ApiResponse<Department[]> {
    return {
      data: [
        {
          dept_id: 1,
          dept_name: '研发中心',
          parent_id: 0,
          order_num: 1,
          leader: '张三'
        },
        {
          dept_id: 2,
          dept_name: '生产中心',
          parent_id: 0,
          order_num: 2,
          leader: '李四'
        },
        {
          dept_id: 3,
          dept_name: '质量管理中心',
          parent_id: 1,
          order_num: 3,
          leader: '王五'
        },
        {
          dept_id: 4,
          dept_name: '营销中心',
          parent_id: 2,
          order_num: 4,
          leader: '赵六'
        },
      ],
      success: true,
      message: 'success',
    }
  }

  async getDatabaseListByDeptId(request: NewDataBaseListRequest): Promise<NewDataBaseListResponse> {
    if (USE_MOCK_API) {
      return this.getDatabaseListMock(request)
    }
    const serverResponse = await this.getWithOtherResponse<NewDataBase[]>(`/kb/by-dept/${request.dept_id}`)
    const total = serverResponse.length
    const totalPages = Math.ceil(total / request.pageSize)
    const startIndex = (request.page - 1) * request.pageSize
    const endIndex = startIndex + request.pageSize
    const data = serverResponse.slice(startIndex, endIndex)
    return {
      data,
      pagination: {
        page: request.page,
        pageSize: request.pageSize,
        total,
        totalPages,
      },
    }
  }

  async getDatabaseList(request: NewDataBaseListRequest): Promise<NewDataBaseListResponse> {
    if (USE_MOCK_API) {
      const mockResult = this.getDatabaseListMock(request)
      return mockResult
    }
    const serverResponse = await this.getWithOtherResponse<NewDataBase[]>('/kb/classification', request)
    // 根据 request 中的 page 和 pageSize 计算出 total 和 totalPages
    // 需要根据 page 和 pageSize 分页获取数据
    const startIndex = (request.page - 1) * request.pageSize
    const endIndex = startIndex + request.pageSize
    const data = serverResponse.slice(startIndex, endIndex)
    const total = serverResponse.length
    const totalPages = Math.ceil(total / request.pageSize)
    return {
      data,
      pagination: {
        page: request.page,
        pageSize: request.pageSize,
        total,
        totalPages,
      },
    }
  }

  async createDatabase(request: NewCreateDatabaseRequest): Promise<void> {
    if (USE_MOCK_API) {
      // Mock 模式下模拟创建成功
      return Promise.resolve()
    }
    await this.post<void>('/kb/classification', request)
  }

  async getDatabaseDetail(dbId: string): Promise<Database> {
    if (USE_MOCK_API) {
      return this.getDatabaseDetailMock(dbId)
    }
    const response = await this.getWithOtherResponse<Database>('/data/info', { db_id: dbId })
    return response
  }

  async upload(file: File): Promise<{ file_path: string }> {
    if (USE_MOCK_API) {
      return { file_path: `/uploads/${file.name}` }
    }
    const response = await this.uploadFileBase('/data/upload', file)
    return response as { file_path: string }
  }

  async addFile(db_id: string, files: string[]): Promise<void> {
    if (USE_MOCK_API) {
      return Promise.resolve()
    }
    await this.post<void>('/data/add-by-file', { db_id, files })
  }

  async deleteDatabase(db_id: string): Promise<void> {
    if (USE_MOCK_API) {
      return Promise.resolve()
    }
    await this.delete<void>(`/data/?db_id=${db_id}`)
  }

  async deleteFile(db_id: string, file_id: string): Promise<void> {
    if (USE_MOCK_API) {
      return Promise.resolve()
    }
    await this.delete<void>(`/data/document`, { body: JSON.stringify({ db_id, file_id }) })
  }

  async previewFile(db_id: string, file_id: string): Promise<PreviewFile> {
    if (USE_MOCK_API) {
      return this.previewFileMock(db_id, file_id)
    }
    const response = await this.getWithOtherResponse<PreviewFile>(`/data/document`, { db_id, file_id })
    return response
  }

  /**
   * 下载文件
   */
  async downloadFile(file_id: string, filename?: string): Promise<void> {
    if (USE_MOCK_API) {
      // Mock 模式下模拟下载
      console.log(`模拟下载文件: ${filename || file_id}`)
      return Promise.resolve()
    }
    return super.downloadFile(`/files/download-by-kb/${file_id}`, filename)
  }

  previewFileMock(db_id: string, file_id: string): PreviewFile {
    return {
      lines: [
        {
          file_id,
          hash: 'abc123def456789',
          id: 1,
          text: '这是文件的第一个文本分块，包含了一些重要的信息。在这个分块中，我们可以看到文档的介绍性内容，它详细描述了文档的主要目的和结构。这种分块方式有助于更好地理解和检索文档内容。',
        },
        {
          file_id,
          hash: 'def789abc123456',
          id: 2,
          text: '第二个分块通常包含更详细的技术信息或具体的数据。例如，这里可能会有一些统计数据、技术规范、或者实现细节。分块的长度可以根据内容的复杂程度和逻辑结构来调整，以确保每个分块都有完整的语义单元。',
        },
        {
          file_id,
          hash: 'ghi456jkl789012',
          id: 3,
          text: '最后的分块可能包含总结性信息、结论或者后续步骤的建议。这种结构化的文档分块不仅有利于人工阅读，也为AI系统的理解和处理提供了很好的支持。通过这种方式，我们可以更有效地进行信息检索和知识管理。',
        },
        {
          file_id,
          hash: 'xyz789uvw456abc',
          id: 4,
          text: `这是一个包含换行的长文本分块示例：

第一行：这里是一些基本信息
第二行：包含更多的详细描述
第三行：以及一些技术细节

• 列表项目 1
• 列表项目 2  
• 列表项目 3

这种格式展示了分块如何处理复杂的文本结构，包括换行、列表和多段落内容。`,
        },
      ],
    }
  }

  getDatabaseDetailMock(dbId: string): Database {
    return {
      id: Number.parseInt(dbId),
      name: `数据库 ${dbId}`,
      description: `这是数据库 ${dbId} 的详细信息`,
      created_at: Math.floor(Date.now() / 1000),
      updated_at: Math.floor(Date.now() / 1000),
      files: [
        {
          file_id: '1',
          filename: 'document1.pdf',
          path: '/files/document1.pdf',
          created_at: Math.floor(Date.now() / 1000),
          type: 'application/pdf',
        },
        {
          file_id: '2',
          filename: 'spreadsheet.xlsx',
          path: '/files/spreadsheet.xlsx',
          created_at: Math.floor(Date.now() / 1000),
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
        {
          file_id: '3',
          filename: 'image.jpg',
          path: '/files/image.jpg',
          created_at: Math.floor(Date.now() / 1000),
          type: 'image/jpeg',
        },
      ]
    }
  }

  getDatabaseListMock(request: NewDataBaseListRequest): NewDataBaseListResponse {
    const mockDatabases: NewDataBase[] = [
      {
        id: 1,
        kb_name_zh: '用户数据库',
        kb_name_en: 'User Database',
        kb_type: request.kb_type,
        is_public: false,
        kb_code: '1',
        parent_code: '0',
        dept_id: request.dept_id,
        dept_name: '研发中心',
      },
      {
        id: 2,
        kb_name_zh: '产品数据库',
        kb_name_en: 'Product Database',
        kb_type: request.kb_type,
        is_public: false,
        kb_code: '2',
        parent_code: '0',
        dept_id: request.dept_id,
        dept_name: '研发中心',
      },
      {
        id: 3,
        kb_name_zh: '订单数据库',
        kb_name_en: 'Order Database',
        kb_type: request.kb_type,
        is_public: false,
        kb_code: '3',
        parent_code: '0',
        dept_id: request.dept_id,
        dept_name: '研发中心',
      },
    ]

    const total = mockDatabases.length
    const totalPages = Math.ceil(total / request.pageSize)
    const startIndex = (request.page - 1) * request.pageSize
    const endIndex = startIndex + request.pageSize
    const data = mockDatabases.slice(startIndex, endIndex)

    return {
      data,
      pagination: {
        page: request.page,
        pageSize: request.pageSize,
        total,
        totalPages,
      },
    }
  }
}

export const databaseService = new DatabaseService()
