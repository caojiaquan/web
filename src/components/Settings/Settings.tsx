import { SettingOutlined } from '@ant-design/icons'
import SideButton from '../SideButton'

export default function Settings() {
  return (
    <SideButton
      icon={<SettingOutlined className="w-4 h-4" />}
      onClick={() => {
        // 暂时移除设置功能，因为配置现在由服务端管理
        console.log('设置功能暂时不可用')
      }}
    >
      设置
    </SideButton>
  )
}
