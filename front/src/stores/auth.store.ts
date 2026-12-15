import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type VocabularyLayout = 'grid' | 'list' | 'tree'

export interface User {
  id: string
  email: string
  fullName: string
  avatar?: string
  totalScore: number
  totalWords: number
  theme?: string
  seasonalThemesEnabled?: boolean
  normalPatternEnabled?: boolean
  accountMenuPins?: (string | null)[] | null
  vocabularyLayout?: VocabularyLayout
  vocabularyTreeDiagram?: boolean
  categoriesLayout?: 'grid' | 'list'
  preferredVoiceKey?: string | null
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('token'))
  const profileHydrationPending = ref(!!token.value)

  const isAuthenticated = computed(() => !!token.value)

  function setAuth(userData: User, authToken: string) {
    user.value = userData
    token.value = authToken
    finishProfileHydration()
    localStorage.setItem('token', authToken)
  }

  function clearAuth() {
    user.value = null
    token.value = null
    finishProfileHydration()
    localStorage.removeItem('token')
  }

  function finishProfileHydration() {
    profileHydrationPending.value = false
  }

  function updateUser(userData: Partial<User>) {
    if (user.value) {
      user.value = { ...user.value, ...userData }
    } else {
      // If user is null, set it directly (for initial load)
      user.value = userData as User
    }
  }

  return {
    user,
    token,
    isAuthenticated,
    profileHydrationPending,
    finishProfileHydration,
    setAuth,
    clearAuth,
    updateUser,
  }
})
