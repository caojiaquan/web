/**
 * StreamBuffer 使用示例
 * 展示如何使用流式缓冲器实现固定频率的内容输出
 */

import { StreamBuffer } from './streamBuffer'

// 示例1: 基本使用
export function basicUsage() {
  const streamBuffer = new StreamBuffer({
    displayInterval: 100, // 每100ms显示一次
    charsPerStep: 2, // 每次显示2个字符
    onUpdate: (content: string) => {
      console.log('当前显示内容:', content)
      // 这里可以更新 UI
    },
    onComplete: () => {
      console.log('内容显示完成')
    },
  })

  // 模拟接收流式数据
  streamBuffer.appendContent('Hello ')
  setTimeout(() => streamBuffer.appendContent('World!'), 200)
  setTimeout(() => streamBuffer.markComplete(), 500)

  // 记得在不需要时销毁
  setTimeout(() => streamBuffer.destroy(), 2000)
}

// 示例2: 在React组件中使用
export function useStreamBufferInReact() {
  // 在组件中的使用示例
  const componentExample = `
  import { useEffect, useRef, useState } from 'react'
  import { StreamBuffer } from '@/utils/streamBuffer'
  
  function ChatMessage() {
    const [displayContent, setDisplayContent] = useState('')
    const streamBufferRef = useRef<StreamBuffer | null>(null)
    
    useEffect(() => {
      // 创建流式缓冲器
      streamBufferRef.current = new StreamBuffer({
        displayInterval: 50,
        charsPerStep: 1,
        onUpdate: (content) => {
          setDisplayContent(content)
        },
        onComplete: () => {
          console.log('消息显示完成')
        }
      })
      
      // 组件卸载时清理
      return () => {
        streamBufferRef.current?.destroy()
      }
    }, [])
    
    const handleNewContent = (content: string) => {
      streamBufferRef.current?.setFullContent(content)
    }
    
    const handleStreamComplete = () => {
      streamBufferRef.current?.markComplete()
    }
    
    return <div>{displayContent}</div>
  }
  `
  console.log('React组件使用示例:', componentExample)
}

// 示例3: 处理不同类型的内容
export function handleDifferentContentTypes() {
  const streamBuffer = new StreamBuffer({
    displayInterval: 30,
    charsPerStep: 1,
    onUpdate: (content: string) => {
      // 可以在这里处理不同类型的内容
      if (content.includes('**思考中**')) {
        console.log('AI正在思考...')
      } else {
        console.log('正常内容:', content)
      }
    },
  })

  // 模拟接收预处理内容
  streamBuffer.setFullContent('预处理结果: 这是一些预先计算的内容')
  
  setTimeout(() => {
    // 添加思考提示
    const currentContent = streamBuffer.getBufferContent()
    streamBuffer.setFullContent(currentContent + '\n\n**AI思考中...**')
  }, 1000)
  
  setTimeout(() => {
    // 移除思考提示，添加AI回复
    let content = streamBuffer.getBufferContent()
    content = content.replace('\n\n**AI思考中...**', '')
    content += '\n\n这是AI的回复内容，会以固定频率显示'
    streamBuffer.setFullContent(content)
    streamBuffer.markComplete()
  }, 2000)
}

// 示例4: 错误处理和取消操作
export function errorHandlingExample() {
  const streamBuffer = new StreamBuffer({
    displayInterval: 50,
    charsPerStep: 1,
    onUpdate: (content: string) => {
      console.log('内容更新:', content)
    },
    onComplete: () => {
      console.log('完成')
    },
  })

  // 模拟网络请求
  const abortController = new AbortController()
  
  const simulateStreamRequest = async () => {
    try {
      // 模拟接收数据
      streamBuffer.appendContent('开始接收数据...')
      
      // 模拟中断
      setTimeout(() => {
        if (Math.random() > 0.5) {
          console.log('模拟网络中断')
          abortController.abort()
          streamBuffer.reset() // 重置缓冲区
          return
        }
      }, 1000)
      
      // 继续接收数据
      setTimeout(() => {
        streamBuffer.appendContent('更多数据...')
        streamBuffer.markComplete()
      }, 1500)
      
    } catch (error) {
      console.error('请求失败:', error)
      streamBuffer.destroy()
    }
  }
  
  // 取消操作
  const cancelOperation = () => {
    abortController.abort()
    streamBuffer.destroy()
    console.log('操作已取消')
  }
  
  simulateStreamRequest()
  
  // 5秒后自动取消（作为示例）
  setTimeout(cancelOperation, 5000)
}
