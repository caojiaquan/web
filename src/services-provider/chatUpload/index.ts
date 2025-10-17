import { BaseApiService } from '../base'

export interface ChatUploadRequest {
  user_id: string
  kb_id: string
  kb_name: string
  description: string
  function_desc: string
  domain: string
  type: string
}

export interface ChatUploadResponse {
  file_path: string
  id: number
}

class ChatUploadService extends BaseApiService {
  constructor() {
    super('/api/files/upload')
  }

  async upload(file: File, request: ChatUploadRequest): Promise<ChatUploadResponse> {
    const response = await this.uploadFileBase('', file, request as unknown as Record<string, string>)
    return response as ChatUploadResponse
  }
}

export const chatUploadService = new ChatUploadService()

