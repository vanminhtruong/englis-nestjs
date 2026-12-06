import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from '../../../../composables/useToast'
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
  const { t } = useI18n()
  const { showError } = useToast()
  const guestDiagram = ref(false)
  const savingDiagram = ref<{ userId: string; enabled: boolean } | null>(null)
  const diagramBusy = computed(() => authStore.isAuthenticated && (!authStore.user?.id || savingDiagram.value?.userId === authStore.user.id))
  const diagram = computed(() => {
    if (!authStore.user) return guestDiagram.value
    const pending = savingDiagram.value
    return pending && pending.userId === authStore.user.id ? pending.enabled : authStore.user.vocabularyTreeDiagram === true
  })

  async function changeDiagram(enabled: boolean) {
    if (diagramBusy.value || diagram.value === enabled) return
    if (!authStore.isAuthenticated) { guestDiagram.value = enabled; return }
    const userId = authStore.user?.id
    if (!userId) return
    savingDiagram.value = { userId, enabled }
    try {
      const { data } = await apiService.auth.updateProfile({ vocabularyTreeDiagram: enabled })
      if (data?.vocabularyTreeDiagram !== enabled) throw new Error('Unexpected diagram preference')
      if (authStore.user?.id === userId) authStore.updateUser({ vocabularyTreeDiagram: enabled })
    } catch {
      if (authStore.user?.id === userId) showError(t('vocabulary.tree.diagramSaveError'))
    } finally {
      if (savingDiagram.value?.userId === userId) savingDiagram.value = null
    }
  }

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
    handleLayoutModeChange, diagram, diagramBusy, changeDiagram,
  }
}

