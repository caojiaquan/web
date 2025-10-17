import { Result } from 'antd'

export default function KnowledgeBase() {
  return (
    <div className="flex items-center justify-center h-full">
      <Result
        status="info"
        title="个人知识库"
        subTitle="此功能正在开发中，敬请期待..."
        extra={
          <div className="text-gray-500">
            <p>即将支持的功能：</p>
            <ul className="text-left mt-4">
              <li>• 文档上传与管理</li>
              <li>• 知识检索与问答</li>
              <li>• 智能标签分类</li>
              <li>• 知识图谱构建</li>
            </ul>
          </div>
        }
      />
    </div>
  )
}