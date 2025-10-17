/**
 * 树形数据结构相关工具函数
 */

export interface TreeNode<T = any> {
  children?: TreeNode<T>[]
  [key: string]: any
}

/**
 * 将扁平数组转换为树形结构
 * @param data 扁平数组数据
 * @param options 配置选项
 * @returns 树形结构数组
 */
export function arrayToTree<T extends Record<string, any>>(
  data: T[],
  options: {
    idKey?: string
    parentIdKey?: string
    rootParentId?: any
    childrenKey?: string
  } = {}
): TreeNode<T>[] {
  const {
    idKey = 'id',
    parentIdKey = 'parent_id',
    rootParentId = 0,
    childrenKey = 'children',
  } = options

  const result: TreeNode<T>[] = []
  const map = new Map<any, TreeNode<T>>()

  // 创建映射表
  data.forEach(item => {
    map.set(item[idKey], { ...item, [childrenKey]: [] })
  })

  // 构建树形结构
  data.forEach(item => {
    const node = map.get(item[idKey])!
    const parentId = item[parentIdKey]

    if (parentId === rootParentId || parentId === null || parentId === undefined) {
      // 根节点
      result.push(node)
    } else {
      // 子节点
      const parent = map.get(parentId)
      if (parent) {
        parent[childrenKey].push(node)
      }
    }
  })

  return result
}

/**
 * 从树形结构中查找节点
 * @param tree 树形数据
 * @param predicate 查找条件
 * @param childrenKey 子节点键名
 * @returns 找到的节点或 null
 */
export function findNodeInTree<T>(
  tree: TreeNode<T>[],
  predicate: (node: TreeNode<T>) => boolean,
  childrenKey = 'children'
): TreeNode<T> | null {
  for (const node of tree) {
    if (predicate(node)) {
      return node
    }
    if (node[childrenKey] && node[childrenKey].length > 0) {
      const found = findNodeInTree(node[childrenKey], predicate, childrenKey)
      if (found) {
        return found
      }
    }
  }
  return null
}

/**
 * 获取节点的所有祖先节点ID
 * @param tree 树形数据
 * @param targetId 目标节点ID
 * @param idKey ID键名
 * @param childrenKey 子节点键名
 * @returns 祖先节点ID数组（包含目标节点ID）
 */
export function getNodePath<T>(
  tree: TreeNode<T>[],
  targetId: any,
  idKey = 'id',
  childrenKey = 'children'
): any[] {
  function findPath(nodes: TreeNode<T>[], path: any[]): any[] | null {
    for (const node of nodes) {
      const currentPath = [...path, node[idKey]]
      
      if (node[idKey] === targetId) {
        return currentPath
      }
      
      if (node[childrenKey] && node[childrenKey].length > 0) {
        const result = findPath(node[childrenKey], currentPath)
        if (result) {
          return result
        }
      }
    }
    return null
  }
  
  return findPath(tree, []) || []
}
