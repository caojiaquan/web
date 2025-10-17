import { BaseApiService } from '../base'

export interface SsoResponse {
  user_info: {
    user_id: number
    username: string
  }
  access_token: string
}

const USE_MOCK_API = false
class SsoService extends BaseApiService {
  constructor() {
    super('/sso')
  }

  async getSso(sso_token: string, system_code: string): Promise<SsoResponse> {
    if (USE_MOCK_API) {
      return {
        user_info: {
          user_id: 1,
          username: 'test',
        },
        access_token: 'test',
      }
    }
    return this.getWithOtherResponse<SsoResponse>('/', { sso_token, system_code })
  }
}

export const ssoService = new SsoService()
