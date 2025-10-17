import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UserState {
  isLoggedIn: boolean
  username: string | null
  userId: string | null
  token: string | null
  login: (username: string, userId: string, token?: string) => void
  logout: () => void
}

export const useUserStore = create<UserState>()(
  persist(
    set => ({
      isLoggedIn: false,
      username: null,
      userId: null,
      token: null,
      login: (username: string, userId: string, token?: string) => set({
        isLoggedIn: true,
        username,
        userId,
        token: token || null
      }),
      logout: () => set({ isLoggedIn: false, username: null, userId: null, token: null }),
    }),
    {
      name: 'user-storage',
    },
  ),
)
