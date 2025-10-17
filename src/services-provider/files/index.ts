import type {
  ApiResponse,
  PaginatedResponse,
} from '../base'
import type {
  BatchDeleteRequest,
  DeleteFileRequest,
  DepartmentItem,
  FileContentResponse,
  FileItem,
  FileListQueryParams,
  FileUploadProgress,
  UploadFileRequest,
  UploadFileResponse,
} from './interface'
import { BaseApiService } from '../base'
import { getFilesByDepartment, mockDepartments } from './mock'

const USE_MOCK_API = false

class FilesService extends BaseApiService {
  constructor() {
    super('/api/new-chat')
  }

  /**
   * 上传文件（业务层方法）
   */
  async upload(
    request: UploadFileRequest,
    onProgress?: (progress: FileUploadProgress) => void,
  ): Promise<UploadFileResponse> {
    // 准备额外的表单数据
    const additionalData: Record<string, string> = {}
    if (request.description) {
      additionalData.description = request.description
    }
    if (request.category) {
      additionalData.category = request.category
    }
    if (request.dept_id) {
      additionalData.dept_id = request.dept_id.toString()
    }
    if (request.user_id) {
      additionalData.user_id = request.user_id
    }
    if (request.type) {
      additionalData.type = request.type
    }

    // 进度回调处理
    if (onProgress) {
      onProgress({
        fileId: 'temp-id',
        progress: 0,
        status: 'uploading',
      })
    }

    try {
      // 使用基类的 uploadFileBase 方法，但服务端直接返回简单对象
      const response = await super.uploadFileBase<UploadFileResponse>(
        '/upload',
        request.file,
        Object.keys(additionalData).length > 0 ? additionalData : undefined,
        onProgress
          ? (progress: number) => {
              // 将简单的进度数字转换为详细的进度对象
              onProgress({
                fileId: 'temp-id',
                progress,
                status: progress === 100 ? 'completed' : 'uploading',
              })
            }
          : undefined,
      )

      if (onProgress) {
        onProgress({
          fileId: 'temp-id',
          progress: 100,
          status: 'completed',
        })
      }

      // 直接返回服务端响应，不再检查 success 字段
      return response
    }
    catch (error) {
      if (onProgress) {
        onProgress({
          fileId: 'temp-id',
          progress: 0,
          status: 'failed',
          error: error instanceof Error ? error.message : '上传失败',
        })
      }
      throw error
    }
  }

  /**
   * 上传文件（保持原有的 uploadFile 方法名以向后兼容）
   */
  async uploadFile(
    request: UploadFileRequest,
    onProgress?: (progress: FileUploadProgress) => void,
  ): Promise<UploadFileResponse> {
    return this.upload(request, onProgress)
  }

  /**
   * 获取文件列表
   */
  async getFileList(params?: FileListQueryParams): Promise<PaginatedResponse<FileItem>> {
    if (USE_MOCK_API) {
      // 使用新的 mock 数据
      const page = params?.page || 1
      const pageSize = params?.pageSize || 10
      const deptId = params?.dept_id
      console.log('deptId', deptId)

      if (!deptId) {
        // 如果没有指定部门ID，返回空数据
        return {
          data: [],
          pagination: {
            total: 0,
            page,
            pageSize,
            totalPages: 0,
          },
          success: true,
          message: 'success',
        }
      }

      const mockResult = getFilesByDepartment(deptId, page, pageSize)

      return {
        data: mockResult.data,
        pagination: mockResult.pagination,
        success: true,
        message: 'success',
      }
    }

    // 调用服务端接口获取字符串列表
    return this.getPaginated<FileItem>('/filelist', params)
  }

  /**
   * 获取文件详情
   */
  async getFileById(fileId: string): Promise<ApiResponse<FileItem>> {
    return this.get<FileItem>(`/${fileId}`)
  }

  /**
   * 删除文件
   */
  async deleteFile(request: DeleteFileRequest): Promise<ApiResponse<void>> {
    return this.delete<void>(`/file/${request.id}`)
  }

  /**
   * 批量删除文件
   */
  async batchDeleteFiles(request: BatchDeleteRequest): Promise<ApiResponse<void>> {
    return this.post<void>('/batch-delete', request)
  }

  /**
   * 下载文件
   */
  async downloadFile(fileId: string, filename?: string): Promise<void> {
    return super.downloadFile(`/${fileId}/download`, filename)
  }

  /**
   * 获取文件预览链接
   */
  async getPreviewUrl(fileId: string): Promise<ApiResponse<{ url: string }>> {
    return this.get<{ url: string }>(`/${fileId}/preview`)
  }

  /**
   * 获取组织架构
   */
  async getOrganizationStructure(): Promise<ApiResponse<DepartmentItem[]>> {
    if (USE_MOCK_API) {
      // 使用新的 mock 数据
      return {
        data: mockDepartments,
        success: true,
        message: 'success',
      }
    }

    return this.get<DepartmentItem[]>('/department_list')
  }

  /**
   * 读取文件内容
   */
  async readFile(fileId: string): Promise<ApiResponse<FileContentResponse>> {
    if (USE_MOCK_API) {
      // 模拟新的JSON数据格式
      const mockJsonData = '[{"test":"1","column":"2","value":3.0},{"test":"xixi","column":"lala","value":null},{"test":"1","column":"2","value":3.0},{"test":"2","column":"2","value":3.0},{"test":"3","column":"2","value":3.0},{"test":"4","column":"2","value":3.0},{"test":"5","column":"2","value":3.0},{"test":"6","column":"2","value":3.0},{"test":"7","column":"2","value":3.0},{"test":"8","column":"2","value":3.0},{"test":"9","column":"2","value":3.0},{"test":"10","column":"2","value":3.0},{"test":"11","column":"2","value":3.0},{"test":"12","column":"2","value":3.0},{"test":"13","column":"2","value":3.0},{"test":"14","column":"2","value":3.0},{"test":"15","column":"2","value":3.0},{"test":"16","column":"2","value":3.0},{"test":"17","column":"2","value":3.0},{"test":"18","column":"2","value":3.0},{"test":"19","column":"2","value":3.0},{"test":"20","column":"2","value":3.0}]'
      return {
        data: { content: mockJsonData },
        success: true,
        message: '获取文件内容成功',
      }
    }

    // 服务端现在返回标准的JSON响应结构
    return this.get<FileContentResponse>(`/file/${fileId}`)
  }
}

// 创建单例实例
export const filesService = new FilesService()

// 导出类型
export type {
  BatchDeleteRequest,
  DeleteFileRequest,
  FileContentResponse,
  FileItem,
  FileListQueryParams,
  FileUploadProgress,
  UploadFileRequest,
  UploadFileResponse,
} from './interface'
