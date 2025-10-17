import { useEffect } from 'react'

/**
 * 自定义Hook用于动态设置文档标题
 * @param title 页面标题
 * @param suffix 标题后缀，默认为 '扩维'
 */
export function useDocumentTitle(title?: string, suffix = '扩维') {
  useEffect(() => {
    if (title) {
      document.title = `${suffix} - ${title}`
    } else {
      document.title = suffix
    }

    // 清理函数，组件卸载时恢复默认标题
    return () => {
      document.title = suffix
    }
  }, [title, suffix])
}

export default useDocumentTitle
