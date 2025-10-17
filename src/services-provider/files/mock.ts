import type { DepartmentItem, FileItem } from './interface'

/**
 * 组织架构 Mock 数据
 * 模拟企业多层级部门结构
 */
export const mockDepartments: DepartmentItem[] = [
  // 一级部门
  {
    dept_id: 1,
    dept_name: '研发中心',
    parent_id: 0,
    order_num: 1,
    leader: '张三'
  },
  {
    dept_id: 2,
    dept_name: '生产中心',
    parent_id: 0,
    order_num: 2,
    leader: '李四'
  },
  {
    dept_id: 3,
    dept_name: '质量管理中心',
    parent_id: 0,
    order_num: 3,
    leader: '王五'
  },
  {
    dept_id: 4,
    dept_name: '营销中心',
    parent_id: 0,
    order_num: 4,
    leader: '赵六'
  },

  // 研发中心的二级部门
  {
    dept_id: 11,
    dept_name: '软件研发部',
    parent_id: 1,
    order_num: 1,
    leader: '陈七'
  },
  {
    dept_id: 12,
    dept_name: '硬件研发部',
    parent_id: 1,
    order_num: 2,
    leader: '周八'
  },
  {
    dept_id: 13,
    dept_name: '工艺研发部',
    parent_id: 1,
    order_num: 3,
    leader: '吴九'
  },
  {
    dept_id: 14,
    dept_name: '测试部',
    parent_id: 1,
    order_num: 4,
    leader: '郑十'
  },

  // 生产中心的二级部门
  {
    dept_id: 21,
    dept_name: '生产一部',
    parent_id: 2,
    order_num: 1,
    leader: '孙一'
  },
  {
    dept_id: 22,
    dept_name: '生产二部',
    parent_id: 2,
    order_num: 2,
    leader: '钱二'
  },
  {
    dept_id: 23,
    dept_name: '设备维护部',
    parent_id: 2,
    order_num: 3,
    leader: '冯三'
  },

  // 质量管理中心的二级部门
  {
    dept_id: 31,
    dept_name: '质量检验部',
    parent_id: 3,
    order_num: 1,
    leader: '褚四'
  },
  {
    dept_id: 32,
    dept_name: '质量控制部',
    parent_id: 3,
    order_num: 2,
    leader: '卫五'
  },
  {
    dept_id: 33,
    dept_name: '质量审核部',
    parent_id: 3,
    order_num: 3,
    leader: '蒋六'
  },

  // 营销中心的二级部门
  {
    dept_id: 41,
    dept_name: '市场部',
    parent_id: 4,
    order_num: 1,
    leader: '沈七'
  },
  {
    dept_id: 42,
    dept_name: '销售部',
    parent_id: 4,
    order_num: 2,
    leader: '韩八'
  },

  // 软件研发部的三级部门
  {
    dept_id: 111,
    dept_name: '前端开发组',
    parent_id: 11,
    order_num: 1,
    leader: '杨九'
  },
  {
    dept_id: 112,
    dept_name: '后端开发组',
    parent_id: 11,
    order_num: 2,
    leader: '朱十'
  },
  {
    dept_id: 113,
    dept_name: '移动开发组',
    parent_id: 11,
    order_num: 3,
    leader: '秦一'
  },
  {
    dept_id: 114,
    dept_name: 'DevOps组',
    parent_id: 11,
    order_num: 4,
    leader: '尤二'
  },

  // 工艺研发部的三级部门
  {
    dept_id: 131,
    dept_name: '工艺设计组',
    parent_id: 13,
    order_num: 1,
    leader: '许三'
  },
  {
    dept_id: 132,
    dept_name: '工艺优化组',
    parent_id: 13,
    order_num: 2,
    leader: '何四'
  },
  {
    dept_id: 133,
    dept_name: '工艺验证组',
    parent_id: 13,
    order_num: 3,
    leader: '吕五'
  },

  // 生产一部的三级部门
  {
    dept_id: 211,
    dept_name: '装配车间',
    parent_id: 21,
    order_num: 1,
    leader: '施六'
  },
  {
    dept_id: 212,
    dept_name: '包装车间',
    parent_id: 21,
    order_num: 2,
    leader: '张七'
  }
]

/**
 * 文件列表 Mock 数据
 * 模拟不同部门的文件数据
 */
export const mockFiles: Record<number, FileItem[]> = {
  // 工艺设计组的文件
  1: [
    {
      id: 1,
      filename: '注塑工艺参数优化方案.xlsx',
      file_path: '/uploads/process/injection_molding_optimization.xlsx',
      size: 2048576,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      created_at: '2024-01-15T08:30:00Z',
      updated_at: '2024-01-20T14:25:00Z',
      uploaded_by: '许三'
    },
    {
      id: 2,
      filename: '温度控制参数表.csv',
      file_path: '/uploads/process/temperature_control_params.csv',
      size: 512000,
      type: 'text/csv',
      created_at: '2024-01-18T10:15:00Z',
      updated_at: '2024-01-18T10:15:00Z',
      uploaded_by: '工艺工程师A'
    },
    {
      id: 3,
      filename: '压力测试数据.xlsx',
      file_path: '/uploads/process/pressure_test_data.xlsx',
      size: 1536000,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      created_at: '2024-01-22T09:45:00Z',
      updated_at: '2024-01-22T16:30:00Z',
      uploaded_by: '工艺工程师B'
    }
  ],

  // 工艺优化组的文件
  132: [
    {
      id: 4,
      filename: '生产效率优化报告.pdf',
      file_path: '/uploads/optimization/efficiency_optimization_report.pdf',
      size: 3072000,
      type: 'application/pdf',
      created_at: '2024-01-10T11:20:00Z',
      updated_at: '2024-01-25T15:45:00Z',
      uploaded_by: '何四'
    },
    {
      id: 5,
      filename: '成本分析数据.xlsx',
      file_path: '/uploads/optimization/cost_analysis_data.xlsx',
      size: 2560000,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      created_at: '2024-01-12T13:10:00Z',
      updated_at: '2024-01-12T13:10:00Z',
      uploaded_by: '优化工程师A'
    }
  ],

  // 前端开发组的文件
  111: [
    {
      id: 6,
      filename: '用户界面设计规范.pdf',
      file_path: '/uploads/frontend/ui_design_standards.pdf',
      size: 1024000,
      type: 'application/pdf',
      created_at: '2024-01-05T09:00:00Z',
      updated_at: '2024-01-20T11:30:00Z',
      uploaded_by: '杨九'
    },
    {
      id: 7,
      filename: '组件库文档.md',
      file_path: '/uploads/frontend/component_library_docs.md',
      size: 256000,
      type: 'text/markdown',
      created_at: '2024-01-08T14:20:00Z',
      updated_at: '2024-01-23T16:15:00Z',
      uploaded_by: '前端工程师A'
    }
  ],

  // 质量检验部的文件
  31: [
    {
      id: 8,
      filename: '产品质量检验标准.pdf',
      file_path: '/uploads/quality/product_quality_standards.pdf',
      size: 2048000,
      type: 'application/pdf',
      created_at: '2024-01-01T08:00:00Z',
      updated_at: '2024-01-15T12:00:00Z',
      uploaded_by: '褚四'
    },
    {
      id: 9,
      filename: '检验数据统计.xlsx',
      file_path: '/uploads/quality/inspection_data_statistics.xlsx',
      size: 1792000,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      created_at: '2024-01-03T10:30:00Z',
      updated_at: '2024-01-24T14:45:00Z',
      uploaded_by: '质检工程师A'
    }
  ]
}

/**
 * 根据部门ID获取对应的文件列表
 */
export function getFilesByDepartment(deptId: number, page = 1, pageSize = 10) {
  const files = mockFiles[deptId] || []
  const startIndex = (page - 1) * pageSize
  const endIndex = startIndex + pageSize

  return {
    data: files.slice(startIndex, endIndex),
    pagination: {
      page,
      pageSize,
      total: files.length,
      totalPages: Math.ceil(files.length / pageSize)
    }
  }
}
