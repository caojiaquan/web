import type { RouteObject } from 'react-router-dom'
import Layout from '@/components/Layout'
import ProtectedRoute from '@/components/ProtectedRoute'
import Applications from '@/pages/Applications'
import ChatPage from '@/pages/Chat'
import DatabaseDetail from '@/pages/DatabaseDetail'
import DatabaseManagement from '@/pages/DatabaseManagement'
import DevAssistant from '@/pages/DevAssistant'
import KnowledgeBase from '@/pages/KnowledgeBase'
import Login from '@/pages/Login'
import NewChat from '@/pages/NewChat'
import Register from '@/pages/Register'
import SensitiveWords from '@/pages/SensitiveWords'
import Settings from '@/pages/Settings'
import Tools from '@/pages/Tools'
import { createBrowserRouter } from 'react-router-dom'

const routes: RouteObject[] = [
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        path: 'chat',
        element: <ChatPage />,
      },
      {
        path: 'qa',
        element: <ChatPage />,
      },
      {
        path: 'help',
        element: <ChatPage />,
      },
      {
        path: 'sensitive-words',
        element: <SensitiveWords />,
      },
      {
        path: 'settings',
        element: <Settings />,
      },
      {
        path: 'knowledge-base',
        element: <KnowledgeBase />,
      },
      {
        path: 'applications',
        element: <Applications />,
      },
      {
        path: 'assistant',
        element: <DevAssistant />,
      },
      {
        path: 'database',
        element: <DatabaseManagement />,
      },
      {
        path: 'database-detail/:dbId',
        element: <DatabaseDetail />,
      },
      {
        path: 'tools',
        element: <Tools />,
      },
      {
        path: 'new-chat',
        element: <NewChat />,
      },
    ],
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
]

export const router: any = createBrowserRouter(routes)
