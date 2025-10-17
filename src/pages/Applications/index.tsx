import { Result } from 'antd'

export default function Applications() {
  return (
    <div className="flex items-center justify-center h-full">
      <Result
        status="info"
        title="应用"
        subTitle="此功能正在开发中，敬请期待..."
        extra={
          <div className="text-gray-500">
            <p>即将支持的功能：</p>
            <ul className="text-left mt-4">
              <li>• AI应用市场</li>
              <li>• 自定义应用创建</li>
              <li>• 应用模板库</li>
              <li>• 一键部署与分享</li>
            </ul>
          </div>
        }
      />
    </div>
  )
}