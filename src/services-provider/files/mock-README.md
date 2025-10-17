# Files Service Mock 数据说明

本文件夹中的 `mock.ts` 文件提供了用于本地开发和联调的模拟数据。

## 📁 文件结构

```
files/
├── index.ts          # 主服务文件
├── interface.ts      # 类型定义
├── mock.ts          # Mock 数据文件 (新增)
├── mock-README.md   # Mock 数据说明文档
└── README.md        # 服务说明文档
```

## 🏢 组织架构 Mock 数据

### 数据结构
组织架构采用三级结构：**中心 → 部门 → 组**

### 具体层级
```
研发中心 (1)
├── 软件研发部 (11)
│   ├── 前端开发组 (111)
│   ├── 后端开发组 (112)
│   ├── 移动开发组 (113)
│   └── DevOps组 (114)
├── 硬件研发部 (12)
├── 工艺研发部 (13)
│   ├── 工艺设计组 (131)
│   ├── 工艺优化组 (132)
│   └── 工艺验证组 (133)
└── 测试部 (14)

生产中心 (2)
├── 生产一部 (21)
│   ├── 装配车间 (211)
│   └── 包装车间 (212)
├── 生产二部 (22)
└── 设备维护部 (23)

质量管理中心 (3)
├── 质量检验部 (31)
├── 质量控制部 (32)
└── 质量审核部 (33)

营销中心 (4)
├── 市场部 (41)
└── 销售部 (42)
```

## 📄 文件数据 Mock

目前为以下部门提供了示例文件数据：

- **工艺设计组 (131)**: 3个文件（Excel、CSV格式的工艺参数文件）
- **工艺优化组 (132)**: 2个文件（PDF报告、Excel数据分析）
- **前端开发组 (111)**: 2个文件（PDF规范、Markdown文档）
- **质量检验部 (31)**: 2个文件（PDF标准、Excel统计数据）

## 🔧 使用方式

### 开启 Mock 模式
在 `index.ts` 中设置：
```typescript
const USE_MOCK_API = true
```

### Mock 数据函数
```typescript
// 获取组织架构
mockDepartments

// 根据部门ID获取文件列表
getFilesByDepartment(deptId: number, page = 1, pageSize = 10)
```

### API 行为
- **getOrganizationStructure()**: 返回完整的组织架构树
- **getFileList({ dept_id })**: 根据部门ID返回对应的文件列表
- 无部门ID时返回空数据
- 支持分页功能

## 🚀 扩展 Mock 数据

### 添加新部门的文件数据
在 `mock.ts` 的 `mockFiles` 对象中添加：

```typescript
export const mockFiles: Record<number, FileItem[]> = {
  // 现有数据...
  
  // 新增部门数据
  999: [
    {
      id: 10,
      filename: '新部门文件.xlsx',
      file_path: '/uploads/new_dept/file.xlsx',
      size: 1024000,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
      uploaded_by: '用户名'
    }
  ]
}
```

### 添加新的组织架构
在 `mockDepartments` 数组中添加新的部门项：

```typescript
{
  dept_id: 新ID,
  dept_name: '部门名称',
  parent_id: 父部门ID,
  order_num: 排序号,
  leader: '负责人'
}
```

## 📝 注意事项

1. **部门ID规则**: 
   - 一级部门: 1-9
   - 二级部门: 11-99  
   - 三级部门: 111-999

2. **文件数据一致性**: 确保 `mockFiles` 中的部门ID与 `mockDepartments` 中的 `dept_id` 保持一致

3. **分页支持**: `getFilesByDepartment` 函数已支持分页，可以测试分页功能

4. **类型安全**: 所有 mock 数据都严格遵循 `interface.ts` 中定义的类型
