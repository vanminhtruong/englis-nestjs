import { ref } from 'vue'
import { vocabularyService } from '../../service/vocabulary.service'
import type { VocabularyForm } from '../../interface/vocabulary.interface'
import { useToast } from '../../../../composables/useToast'
import { speakPreferred, prepareSpeech } from '../../../../composables/usePreferredVoice'
import { useI18n } from 'vue-i18n'

export function useVocabularyHandle(
  form: VocabularyForm,
  isEditing: { value: boolean },
  editingId: { value: string | null },
  closeModal: () => void,
  filter?: { tabId?: string | null },
  resetFiltersAfterCreate?: () => void
) {
  const { showSuccess, showError, confirm } = useToast()
  const { t } = useI18n()
  const saving = ref(false)
  async function handleSubmit() {
    if (saving.value) return
    const requiredFields = ['word', 'pronunciation', 'meaning'] as const
    const missing = requiredFields.find(field => !form[field].trim())
    if (missing) {
      showError(t('validationToast.requiredField', { field: t('vocabulary.' + missing) }))
      return
    }

    const normalizedTags = typeof form.tags === 'string'
      ? (form.tags as string).split(',').map(t => t.trim()).filter(Boolean)
      : form.tags || []

    if (Array.isArray(normalizedTags) && normalizedTags.length > 3) {
      showError('Each vocabulary can have at most 3 tags')
      return
    }

    const data = {
      ...form,
      tags: normalizedTags,
    }

    const originalTab = filter?.tabId
    const id = isEditing.value ? editingId.value : null
    saving.value = true
    try {
      if (id) {
        const result = await vocabularyService.updateVocabulary(id, data)
        if (!result.success) {
          showError(result.code === 'VOCABULARY_DUPLICATE' ? t('vocabulary.duplicateBlocked') : result.error)
          return
        }
      } else {
        const result = await vocabularyService.createVocabulary(data, originalTab)
        if (!result.success) {
          showError(result.code === 'VOCABULARY_DUPLICATE' ? t('vocabulary.duplicateBlocked') : result.error)
          return
        }
        if (result.tabAssignmentFailed) {
          showError(t('vocabulary.createdOutsideTab'))
          closeModal()
          return
        }
        if (filter?.tabId === originalTab) resetFiltersAfterCreate?.()
      }
      prepareSpeech(data.word)
      showSuccess('Vocabulary saved successfully')
      closeModal()
    } finally {
      saving.value = false
    }
  }

  function handleDelete(id: string) {
    // Deleting a vocabulary always deletes the record itself, including its
    // membership in all tabs. Moving a word between tabs is a separate action.
    const message = t('vocabulary.deleteConfirm');

    confirm(
      message,
      async () => {
        const result = await vocabularyService.deleteVocabulary(id)
        if (result.success) {
          showSuccess(t('vocabulary.deleteSuccess'))
        } else {
          showError(result.error || t('vocabulary.deleteError'))
        }
      },
      { label: t('vocabulary.delete'), type: 'error' },
    )
  }

  async function handleToggleFavorite(id: string) {
    const result = await vocabularyService.toggleFavorite(id)
    if (!result.success) {
      showError(result.error || 'Failed to update favorite')
    }
  }

  async function handleTogglePin(id: string) {
    const result = await vocabularyService.togglePin(id)
    if (!result.success) {
      showError(result.error || 'Failed to toggle pin')
      return
    }
    const isPinned = result.data?.isPinned
    if (typeof isPinned === 'boolean') {
      showSuccess(isPinned ? 'Vocabulary pinned to top' : 'Vocabulary unpinned')
    }
  }

  function handleSpeak(word: string) {
    void speakPreferred(word)
  }

  return {
    saving,
    handleSubmit,
    handleDelete,
    handleToggleFavorite,
    handleTogglePin,
    handleSpeak,
  }
}
