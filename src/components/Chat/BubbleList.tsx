/* eslint-disable style/jsx-wrap-multilines */

/* eslint-disable style/indent-binary-ops */
import type { Message } from '@/services-provider/chat'
import type { ImperativeHandleRef } from '../InfiniteScroll'
import { clipboardWriteText, formatTime } from '@/utils'
import {
  ArrowDownOutlined,
  RobotFilled,
  SmileFilled,
  UserOutlined,
} from '@ant-design/icons'
import { Bubble } from '@ant-design/x'
import { App, Button } from 'antd'
import { useCallback, useEffect, useRef, useState } from 'react'
import { InfiniteScroll } from '../InfiniteScroll'
import Loading from '../Loading'
import BubbleFooter from './BubbleFooter'
import MessageContent from './MessageContent'

interface Props {
  messages: Message[]
  conversationsId: string
  streamingMessage?: string
  isStreaming?: boolean
}

function BubbleList({
  messages,
  conversationsId: _conversationsId,
  streamingMessage = '',
  isStreaming = false,
}: Props) {
  const { message: messageFunc } = App.useApp()

  // ============================ 自动滚动 ============================
  const [autoScrollToBottom, setAutoScrollToBottom] = useState(true)
  const infiniteScrollRef = useRef<ImperativeHandleRef>(null)

  function handleScroll(e: React.UIEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement
    setAutoScrollToBottom(
      target.scrollHeight - Math.abs(target.scrollTop) - target.clientHeight <=
        1
    )
  }

  async function handleFooterButtonClick(buttonName: string, message: Message) {
    const mapping = {
      copy: () => copyMessage(message),
      // 暂时移除刷新和删除功能，等后续添加相应的服务端接口
      refresh: () => console.log('刷新功能暂时不可用'),
      delete: () => console.log('删除功能暂时不可用'),
    }
    mapping[buttonName as keyof typeof mapping]?.()
  }

  // 自动滚动到最底部
  useEffect(() => {
    if (autoScrollToBottom) {
      infiniteScrollRef.current?.scrollToBottom()
    }
  })

  useEffect(() => {
    if (autoScrollToBottom) {
      infiniteScrollRef.current?.scrollToBottom()
    }
  }, [messages.length, autoScrollToBottom])

  //  ============================ 分页 ============================
  // 暂时移除分页功能，因为从服务端获取时已经包含完整消息
  const [_isLoading, _setIsLoading] = useState(false)
  const hasMore = false

  const handleLoadMore = useCallback(async () => {
    // 暂时不支持分页加载更多
  }, [])

  // ============================ 操作 ============================
  async function copyMessage(message: Message) {
    const content = message.content as string
    const result = await clipboardWriteText(content)
    if (result.ok) {
      messageFunc.success(result.message)
    } else {
      messageFunc.error(result.message)
    }
  }

  return (
    <InfiniteScroll
      ref={infiniteScrollRef}
      className="px-4 w-[var(--chat-width)] mx-auto relative h-full"
      hasMore={hasMore}
      loading={_isLoading}
      onLoadMore={handleLoadMore}
      direction="top"
      loadingComponent={
        <div className="flex justify-center py-2">
          <Loading />
        </div>
      }
      onScroll={handleScroll}
    >
      {([{
        id: 'system',
        role: 'assistant',
        content: '您好，有什么可以帮您？您可以直接向我提问，也可以选择知识库后向我询问知识库中的内容',
        timestamp: Date.now(),
      } as unknown as Message, ...messages]).map(msg => (
        <Bubble
          key={msg.id}
          loading={false} // 从服务端获取的消息默认已完成
          placement={msg.role === 'user' ? 'end' : 'start'}
          style={{
            marginInlineEnd: msg.role === 'user' ? 10 : 44,
            marginInlineStart: msg.role === 'user' ? 44 : 10,
          }}
          avatar={getRoleAvatar(msg.role)}
          messageRender={content => (
            <MessageContent
              images={[]} // 暂时移除图片和附件功能
              attachments={[]}
              content={content}
              reasoningContent=""
              status="success"
            />
          )}
          content={msg.content}
          // header={
          //   <div className="text-xs flex items-center">
          //     {msg.timestamp ? formatTime(new Date(msg.timestamp).getTime()) : ''}
          //   </div>
          // }
          header={null}
          footer={
            <BubbleFooter message={msg} onClick={handleFooterButtonClick} />
          }
          typing={false}
        />
      ))}
      {isStreaming && streamingMessage && (
        <Bubble
          key="streaming"
          loading={false}
          placement="start"
          style={{
            marginInlineEnd: 44,
            marginInlineStart: 10,
          }}
          avatar={getRoleAvatar('assistant')}
          messageRender={content => (
            <MessageContent
              images={[]}
              attachments={[]}
              content={content}
              reasoningContent=""
              status="success"
            />
          )}
          content={streamingMessage}
          header={
            <div className="text-xs flex items-center">
              {formatTime(Date.now())}
            </div>
          }
          footer={null}
          typing={false}
        />
      )}
      <Button
        size="small"
        className={`sticky left-1/2 bottom-8 -translate-x-1/2 transition-opacity duration-300 ${autoScrollToBottom ? 'opacity-0' : 'opacity-100'}`}
        shape="circle"
        icon={<ArrowDownOutlined />}
        onClick={() => {
          infiniteScrollRef.current?.scrollToBottom()
        }}
      />
    </InfiniteScroll>
  )
}

function getRoleAvatar(role: string) {
  if (role === 'user') {
    return { icon: <UserOutlined />, style: { background: '#87d068' } }
  } else if (role === 'assistant') {
    return { icon: <RobotFilled />, style: { background: '#69b1ff' } }
  } else {
    return { icon: <SmileFilled />, style: { background: '#DE732D' } }
  }
}

export default BubbleList
