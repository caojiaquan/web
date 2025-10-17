import { useCallback, useEffect, useRef, useState } from 'react'

interface UseStreamBufferOptions {
  /** 显示频率，单位毫秒，默认1000ms（1秒） */
  displayInterval?: number
  /** 完成回调 */
  onComplete?: () => void
}

interface UseStreamBufferReturn {
  /** 当前显示的文本 */
  displayedText: string
  /** 是否正在显示中 */
  isDisplaying: boolean
  /** 添加新内容到缓冲区 */
  appendContent: (content: string) => void
  /** 设置完整内容（用于一次性接收完整响应的情况） */
  setFullContent: (content: string) => void
  /** 重置缓冲区 */
  reset: () => void
  /** 立即完成显示 */
  complete: () => void
  /** 开始新的流式会话 */
  startNewStream: () => void
  /** 标记流式接收完成 */
  markComplete: () => void
}

/**
 * 流式内容缓冲Hook
 * 每隔1秒刷新一次，直接显示服务端返回的最新完整内容
 */
export function useStreamBuffer(options: UseStreamBufferOptions = {}): UseStreamBufferReturn {
  const {
    displayInterval = 1000, // 默认1秒一次
    onComplete,
  } = options

  const [displayedText, setDisplayedText] = useState('')
  const [isDisplaying, setIsDisplaying] = useState(false)
  
  // 内容缓冲区
  const bufferRef = useRef('')
  // 定时器引用
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  // 是否已完成接收
  const isCompleteRef = useRef(false)

  // 清除定时器
  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // 启动显示循环
  const startDisplayLoop = useCallback(() => {
    if (timerRef.current) return // 避免重复启动

    const displayLoop = () => {
      const buffer = bufferRef.current

      if (buffer !== displayedText) {
        // 有新内容，直接显示完整内容
        setDisplayedText(buffer)
      }

      if (isCompleteRef.current) {
        // 内容接收完成且已全部显示
        setIsDisplaying(false)
        onComplete?.()
      } else {
        // 继续下一次刷新
        timerRef.current = setTimeout(displayLoop, displayInterval)
      }
    }

    setIsDisplaying(true)
    displayLoop()
  }, [displayInterval, onComplete, displayedText])

  // 添加内容到缓冲区
  const appendContent = useCallback((content: string) => {
    bufferRef.current += content
    
    // 如果当前没有在显示，启动显示循环
    if (!timerRef.current) {
      startDisplayLoop()
    }
  }, [startDisplayLoop])

  // 设置完整内容（流式情况下，每次接收到的是完整的累积内容）
  const setFullContent = useCallback((content: string) => {
    // 只有当新内容比当前缓冲区内容更长时才更新
    if (content.length > bufferRef.current.length) {
      bufferRef.current = content
      
      // 如果当前没有在显示，启动显示循环
      if (!timerRef.current) {
        startDisplayLoop()
      }
    }
  }, [startDisplayLoop])

  // 重置缓冲区
  const reset = useCallback(() => {
    clearTimer()
    bufferRef.current = ''
    isCompleteRef.current = false
    setDisplayedText('')
    setIsDisplaying(false)
  }, [clearTimer])

  // 开始新的流式会话（重置显示位置但保持当前内容）
  const startNewStream = useCallback(() => {
    clearTimer()
    bufferRef.current = ''
    isCompleteRef.current = false
    setDisplayedText('')
    setIsDisplaying(false)
  }, [clearTimer])

  // 立即完成显示
  const complete = useCallback(() => {
    clearTimer()
    const buffer = bufferRef.current
    setDisplayedText(buffer)
    isCompleteRef.current = true
    setIsDisplaying(false)
    onComplete?.()
  }, [clearTimer, onComplete])

  // 标记接收完成
  const markComplete = useCallback(() => {
    isCompleteRef.current = true
    // 立即显示最终内容
    const buffer = bufferRef.current
    setDisplayedText(buffer)
    clearTimer()
    setIsDisplaying(false)
    onComplete?.()
  }, [clearTimer, onComplete])

  // 清理定时器
  useEffect(() => {
    return () => {
      clearTimer()
    }
  }, [clearTimer])

  return {
    displayedText,
    isDisplaying,
    appendContent,
    setFullContent,
    reset,
    complete,
    startNewStream,
    markComplete,
  }
}