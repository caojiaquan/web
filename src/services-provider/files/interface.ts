export interface FileItem {
  id: number
  filename: string
  size: number
  type?: string
  file_path: string
  created_at?: string
  updated_at?: string
  uploaded_by?: string
}

export interface UploadFileRequest {
  file: File
  description?: string
  category?: string
  dept_id?: number
  user_id?: string
  type?: string
}

export interface UploadFileResponse {
  file_path: string
  message: string
}

export interface FileListQueryParams {
  page?: number
  pageSize?: number
  category?: string
  type?: string
  keyword?: string
  sortBy?: 'name' | 'size' | 'uploadedAt' | 'updatedAt'
  sortOrder?: 'asc' | 'desc'
  dept_id?: number
}

export interface DeleteFileRequest {
  id: number
}

export interface BatchDeleteRequest {
  fileIds: string[]
}

export interface FileUploadProgress {
  fileId: string
  progress: number
  status: 'uploading' | 'completed' | 'failed'
  error?: string
}

export interface DepartmentItem {
  dept_id: number
  dept_name: string
  parent_id: number
  order_num: number
  leader: string
}

export interface FileContentResponse {
  content: string
}
