/**
 * 流式内容缓冲器
 * 实现固定频率的内容输出，无论接口返回速度如何
 * 修改为每隔1秒刷新一次，直接显示最新完整内容
 */
export class StreamBuffer {
  private buffer = ''
  private displayedContent = ''
  private timer: NodeJS.Timeout | null = null
  private isComplete = false
  private updateCallback: (content: string) => void
  private completeCallback?: () => void
  private displayInterval: number

  constructor(options: {
    displayInterval?: number
    onUpdate: (content: string) => void
    onComplete?: () => void
  }) {
    this.displayInterval = options.displayInterval || 1000 // 默认1秒刷新一次
    this.updateCallback = options.onUpdate
    this.completeCallback = options.onComplete
  }

  /**
   * 添加新内容到缓冲区
   */
  appendContent(content: string) {
    this.buffer += content
    this.startDisplayLoop()
  }

  /**
   * 设置完整内容（覆盖当前缓冲区）
   */
  setFullContent(content: string) {
    // 只有当新内容比当前缓冲区内容更长时才更新
    if (content.length > this.buffer.length) {
      this.buffer = content
      this.startDisplayLoop()
    }
  }

  /**
   * 标记内容接收完成
   */
  markComplete() {
    this.isComplete = true
    // 立即显示最终内容
    this.displayedContent = this.buffer
    this.updateCallback(this.displayedContent)
    this.stopDisplayLoop()
    this.completeCallback?.()
  }

  /**
   * 立即完成显示所有内容
   */
  complete() {
    this.stopDisplayLoop()
    this.displayedContent = this.buffer
    this.isComplete = true
    this.updateCallback(this.displayedContent)
    this.completeCallback?.()
  }

  /**
   * 重置缓冲区
   */
  reset() {
    this.stopDisplayLoop()
    this.buffer = ''
    this.displayedContent = ''
    this.isComplete = false
  }

  /**
   * 获取当前显示的内容
   */
  getDisplayedContent() {
    return this.displayedContent
  }

  /**
   * 获取缓冲区的完整内容
   */
  getBufferContent() {
    return this.buffer
  }

  /**
   * 是否正在显示中
   */
  isDisplaying() {
    return this.timer !== null
  }

  /**
   * 启动显示循环 - 每隔1秒刷新一次
   */
  private startDisplayLoop() {
    if (this.timer) return // 避免重复启动

    const displayLoop = () => {
      const buffer = this.buffer

      if (buffer !== this.displayedContent) {
        // 有新内容，直接显示完整内容
        this.displayedContent = buffer
        this.updateCallback(this.displayedContent)
      }

      if (this.isComplete) {
        // 内容接收完成
        this.stopDisplayLoop()
        this.completeCallback?.()
      } else {
        // 继续下一次刷新
        this.timer = setTimeout(displayLoop, this.displayInterval)
      }
    }

    displayLoop()
  }

  /**
   * 停止显示循环
   */
  private stopDisplayLoop() {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  /**
   * 销毁缓冲器
   */
  destroy() {
    this.stopDisplayLoop()
    this.reset()
  }
}