import LogoComponent from './Logo'

export type { LogoProps } from './Logo'

// 提供默认导出
export default LogoComponent

// 提供命名导出以兼容现有代码
export { LogoComponent as Logo }
