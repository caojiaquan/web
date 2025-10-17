import { ApiResponse, BaseApiService } from '../base'

// 配置是否使用 Mock 模式（开发时可以设置为 true）
const USE_MOCK_API = false // 改为 false 即可使用真实 API

interface ChatDbItem {
  name: string
  db_id: string
}

class ChatDbService extends BaseApiService {
  constructor() {
    super('/api/kb-permission/user-kbs')
  }

  async getChatDbList(): Promise<ApiResponse<ChatDbItem[]>> {
    if (USE_MOCK_API) {
      return this.getChatDbListMock()
    }
    return this.get<ChatDbItem[]>('')
  }

  getChatDbListMock(): ApiResponse<ChatDbItem[]> {
    return {
      data: [
        { name: 'ChatDb1', db_id: '1' },
        { name: 'ChatDb2', db_id: '2' },
      ],
      success: true,
      message: 'success',
    }
  }
}

export const chatDbService = new ChatDbService()
