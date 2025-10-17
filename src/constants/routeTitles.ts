/**
 * 路由标题配置
 * 定义每个路由路径对应的页面标题
 */
export const ROUTE_TITLES: Record<string, string> = {
  '/': '智能问答',
  '/chat': '智能问答',
  '/qa': '智能问答',
  '/help': '智能问答',
  '/sensitive-words': '敏感词管理',
  '/settings': '设置',
  '/knowledge-base': '个人知识库',
  '/applications': '应用',
  '/assistant': '研发助手',
  '/database': '知识库',
  '/database-detail': '知识库',
  '/tools': '工具',
  '/new-chat': '研发助手',
  '/login': '登录',
  '/register': '注册',
}

/**
 * 根据路径获取页面标题
 * @param pathname 当前路径
 * @returns 页面标题
 */
export function getPageTitle(pathname: string): string {
  // 处理动态路由，如 /database-detail/:dbId
  if (pathname.startsWith('/database-detail/')) {
    return ROUTE_TITLES['/database-detail']
  }
  
  return ROUTE_TITLES[pathname] || '扩维'
}

export default ROUTE_TITLES
