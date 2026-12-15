import { onMounted, onUnmounted } from 'vue'
import { vocabularyService } from '../../service/vocabulary.service'
import { useReplicaRefresh } from '../../../../composables/useReplicaRefresh'

interface MountOptions {
  onMounted?: () => void | Promise<void>
}

export function useVocabularyMount(options?: MountOptions) {
  useReplicaRefresh(async () => {
    await options?.onMounted?.()
    await vocabularyService.loadVocabularies()
  })
  onMounted(async () => {
    await vocabularyService.loadVocabularies()
    vocabularyService.setupWebSocketListeners()

    // Execute additional onMounted callbacks
    if (options?.onMounted) {
      await options.onMounted()
    }
  })

  onUnmounted(() => {
    vocabularyService.cleanupWebSocketListeners()
  })
}
