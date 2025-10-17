import { SettingOutlined } from '@ant-design/icons'
import { Card, Empty } from 'antd'

function Settings() {
  return (
    <div style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
      <Card
        title={(
          <span>
            <SettingOutlined style={{ marginRight: 8 }} />
            设置
          </span>
        )}
      >
        <Empty
          description="设置功能正在开发中..."
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </Card>
    </div>
  )
}

export default Settings
