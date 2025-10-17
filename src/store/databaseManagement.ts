import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { NewDataBaseType } from '@/services-provider/database'

interface DatabaseManagementState {
  // 当前选中的分类（个人知识库 or 部门知识库）
  selectedCategory: NewDataBaseType
  // 选中的部门ID
  selectedDeptId: number | undefined
  // 选中的部门路径
  selectedDeptPath: number[]
  // 分页信息
  pagination: {
    current: number
    pageSize: number
    total: number
  }
  // 部门树展开的keys
  expandedKeys: React.Key[]
  // 部门下拉是否可见
  dropdownVisible: boolean
}

interface DatabaseManagementActions {
  // 设置选中的分类
  setSelectedCategory: (category: NewDataBaseType) => void
  // 设置选中的部门
  setSelectedDept: (deptId: number | undefined, deptPath: number[]) => void
  // 设置分页信息
  setPagination: (pagination: Partial<DatabaseManagementState['pagination']>) => void
  // 设置展开的keys
  setExpandedKeys: (keys: React.Key[]) => void
  // 设置下拉可见性
  setDropdownVisible: (visible: boolean) => void
  // 重置所有状态
  resetState: () => void
  // 保存当前状态（用于跳转前）
  saveCurrentState: () => void
}

type DatabaseManagementStore = DatabaseManagementState & DatabaseManagementActions

const initialState: DatabaseManagementState = {
  selectedCategory: NewDataBaseType.PERSONAL,
  selectedDeptId: undefined,
  selectedDeptPath: [],
  pagination: {
    current: 1,
    pageSize: 8,
    total: 0,
  },
  expandedKeys: [],
  dropdownVisible: false,
}

export const useDatabaseManagementStore = create<DatabaseManagementStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      setSelectedCategory: (category) => {
        set((state) => ({
          selectedCategory: category,
          pagination: { ...state.pagination, current: 1 },
          // 切换到部门知识库时，重置部门选择
          ...(category === NewDataBaseType.PUBLIC && {
            selectedDeptId: undefined,
            selectedDeptPath: [],
          }),
          dropdownVisible: false,
        }))
      },

      setSelectedDept: (deptId, deptPath) => {
        set((state) => ({
          selectedDeptId: deptId,
          selectedDeptPath: deptPath,
          pagination: { ...state.pagination, current: 1 },
          dropdownVisible: false,
        }))
      },

      setPagination: (pagination) => {
        set((state) => ({
          pagination: { ...state.pagination, ...pagination },
        }))
      },

      setExpandedKeys: (keys) => {
        set({ expandedKeys: keys })
      },

      setDropdownVisible: (visible) => {
        set({ dropdownVisible: visible })
      },

      resetState: () => {
        set(initialState)
      },

      saveCurrentState: () => {
        // 这个方法主要用于确保当前状态被持久化
        // 由于使用了 persist 中间件，状态会自动保存
        const currentState = get()
        console.log('保存数据库管理页面状态:', {
          selectedCategory: currentState.selectedCategory,
          selectedDeptId: currentState.selectedDeptId,
          selectedDeptPath: currentState.selectedDeptPath,
          pagination: currentState.pagination,
        })
      },
    }),
    {
      name: 'database-management-state',
      // 只持久化需要的状态，不包括临时的UI状态
      partialize: (state) => ({
        selectedCategory: state.selectedCategory,
        selectedDeptId: state.selectedDeptId,
        selectedDeptPath: state.selectedDeptPath,
        pagination: state.pagination,
        expandedKeys: state.expandedKeys,
      }),
    }
  )
)
