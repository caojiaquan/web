import { Result } from 'antd'

export default function Tools() {
  return (
    <div className="flex items-center justify-center h-full">
      <Result
        status="info"
        title="工具"
        subTitle="此功能正在开发中，敬请期待..."
        extra={
          <div className="text-gray-500">
            <p>即将支持的功能：</p>
            <ul className="text-left mt-4">
              <li>• 实用工具集合</li>
              <li>• 数据处理工具</li>
              <li>• 代码生成器</li>
              <li>• API调试工具</li>
            </ul>
          </div>
        }
      />
    </div>
  )
}