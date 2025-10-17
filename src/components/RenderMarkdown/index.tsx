import type { EnhancedRenderMarkdownProps } from './EnhancedRenderMarkdown'
import React from 'react'
import Loading from '../Loading'

const EnhancedRenderMarkdown = React.lazy(() => import('./EnhancedRenderMarkdown'))

export default function (props: EnhancedRenderMarkdownProps) {
  return (
    <React.Suspense fallback={<Loading />}>
      <EnhancedRenderMarkdown {...props} />
    </React.Suspense>
  )
}

// 导出原始的RenderMarkdown组件供需要时使用
export { default as BasicRenderMarkdown } from './RenderMarkdown'
