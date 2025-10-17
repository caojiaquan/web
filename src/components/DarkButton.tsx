import type React from 'react'
import { useThemeStore } from '@/store/theme'
import { MoonFilled, SunFilled } from '@ant-design/icons'
import SideButton from './SideButton'

const DarkButton: React.FC = () => {
  const { theme, toggleTheme } = useThemeStore()

  const icon = theme === 'default' ? <MoonFilled /> : <SunFilled />

  // 临时简化为标准 Button，避免 SideButton 样式问题
  return (
    <button
      onClick={() => toggleTheme()}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        padding: '8px 12px',
        border: '1px solid #d9d9d9',
        borderRadius: '6px',
        background: 'transparent',
        cursor: 'pointer',
        color: theme === 'dark' ? '#fff' : '#000',
      }}
    >
      {icon}
      <span>{theme === 'default' ? '黑暗' : '亮色'}模式</span>
    </button>
  )
}

export default DarkButton
