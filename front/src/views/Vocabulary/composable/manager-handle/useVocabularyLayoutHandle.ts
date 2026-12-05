import { watch } from 'vue'
import { useAuthStore, type VocabularyLayout } from '../../../../stores/auth.store'
import apiService from '../../../../services/api.service'

const pageSizes: Record<VocabularyLayout, number> = { grid: 6, list: 5, tree: 24 }

export function useVocabularyLayoutHandle(
  layoutMode: { value: VocabularyLayout },
  store: {
    limit: number
    setLimit: (limit: number) => void
  },
  isPersistingLayout: { value: boolean },
  loadPage: (page: number) => void
) {
  const authStore = useAuthStore()

  watch(
    () => authStore.user?.vocabularyLayout,
    (newLayout) => {
      if (newLayout) {
        layoutMode.value = newLayout
      } else if (!authStore.user) {
        layoutMode.value = 'grid'
      }
    },
    { immediate: true }
  )

  watch(
    () => layoutMode.value,
    (mode) => {
      const desiredLimit = pageSizes[mode]
      if (store.limit !== desiredLimit) {
        store.setLimit(desiredLimit)
        loadPage(1)
      }
    },
    { immediate: true }
  )

  async function handleLayoutModeChange(mode: VocabularyLayout) {
    if (layoutMode.value === mode || isPersistingLayout.value) return

    const previousLayout = layoutMode.value
    layoutMode.value = mode

    if (!authStore.isAuthenticated) {
      return
    }

    try {
      isPersistingLayout.value = true
      await apiService.auth.updateVocabularyLayout(mode)
      authStore.updateUser({ vocabularyLayout: mode })
    } catch (error) {
      console.error('Failed to update vocabulary layout preference:', error)
      layoutMode.value = previousLayout
    } finally {
      isPersistingLayout.value = false
    }
  }

  return {
    handleLayoutModeChange,
  }
}

