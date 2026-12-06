import { historyService } from '../../service/history.service'
import type { History, HistoryFilter } from '../../interface'
import apiService from '../../../../services/api.service'
import type { Ref } from 'vue'

import { useToast } from '../../../../composables/useToast'

export function useHistoryHandle(
  histories: any,
  statistics: any,
  loading: any,
  filter: any,
  t: any,
  setMeta: (meta: { page: number; limit: number; total: number; pageCount: number }) => void,
  page: { value: number },
  limit: { value: number },
) {
  const toast = useToast()

  let historyRequestId = 0
  const loadHistory = async (p?: number) => {
    const requestId = ++historyRequestId
    loading.value = true
    const range = filter.value.dateRange
    const from = new Date()
    from.setHours(0, 0, 0, 0)
    if (range === 'week') from.setDate(from.getDate() - 7)
    if (range === 'month') from.setMonth(from.getMonth() - 1)
    try {
      const result = await historyService.loadHistory({
        page: p ?? page.value,
        limit: limit.value,
        action: filter.value.action === 'all' ? undefined : filter.value.action,
        from: range && range !== 'all' ? from.toISOString() : undefined,
      })
      if (requestId !== historyRequestId) return
      if (result.success && result.data) {
        if (result.meta && result.meta.page > result.meta.pageCount) {
          await loadHistory(result.meta.pageCount)
          return
        }
        histories.value = result.data
        if (result.meta) setMeta(result.meta)
      } else {
        histories.value = []
      }
    } finally {
      if (requestId === historyRequestId) loading.value = false
    }
  }

  const loadStatistics = async () => {
    const result = await historyService.loadStatistics()
    if (result.success && result.data) {
      statistics.value = result.data
    }
  }

  // Keep real-time updates subject to the current server-side filter and page.
  const handleNewHistory = (_history: History) => {
    void loadHistory()
    void loadStatistics()
  }

  const handleHistoryDeleted = (_historyId: string) => {
    void loadHistory()
    void loadStatistics()
  }

  const deleteHistory = async (id: string) => {
    toast.confirm(t('history.confirmDelete'), async () => {
      const result = await historyService.deleteHistory(id)
      if (result.success) {
        handleHistoryDeleted(id)
        toast.showSuccess(t('history.deleteSuccess'))
      } else {
        toast.showError(result.error || 'Failed to delete history')
      }
    }, { type: 'error', label: t('history.actions.delete') })
  }

  const setFilter = (newFilter: Partial<HistoryFilter>) => {
    filter.value = { ...filter.value, ...newFilter }
  }

  const formatTime = (seconds: number): string => {
    if (seconds < 60) {
      return `${seconds}s`
    }
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}m ${remainingSeconds}s`
  }

  const formatDate = (date: string): string => {
    const d = new Date(date)
    const now = new Date()
    // Compare local calendar days, not elapsed time, so an item created a few
    // minutes ago is "Today" and not rounded up to "Yesterday".
    const startOfDay = (value: Date) =>
      new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
    const diffDays = Math.max(
      0,
      Math.round((startOfDay(now) - startOfDay(d)) / (1000 * 60 * 60 * 24)),
    )

    if (diffDays === 0) {
      return 'Today'
    } else if (diffDays === 1) {
      return 'Yesterday'
    } else if (diffDays < 7) {
      return `${diffDays} days ago`
    } else {
      return d.toLocaleDateString()
    }
  }

  const handleDeleteVocabulary = async (vocabularyId: string, word?: string) => {
    toast.confirm(t('history.confirmDelete') + (word ? ` "${word}"?` : '?'), async () => {
      try {
        await apiService.vocabulary.delete(vocabularyId)
        await loadStatistics()
        toast.showSuccess(t('history.deleteSuccess'))
      } catch (error: any) {
        console.error('Failed to delete vocabulary:', error)
        toast.showError(error.response?.data?.message || 'Failed to delete vocabulary')
      }
    }, { type: 'error', label: t('history.actions.delete') })
  }

  const deleteManyHistories = (ids: string[], onSuccess?: () => void) => {
    toast.confirm(t('history.confirmDeleteMany', { count: ids.length }), async () => {
      const result = await historyService.deleteMany(ids)
      if (result.success) {
        // One reload for the entire batch, rather than one per deleted row.
        await Promise.all([loadHistory(1), loadStatistics()])
        if (onSuccess) onSuccess()
        toast.showSuccess(t('history.deleteSuccess'))
      } else {
        toast.showError(result.error || 'Failed to delete histories')
      }
    }, { type: 'error', label: t('history.actions.delete') })
  }

  const deleteAllHistories = (onSuccess?: () => void) => {
    toast.confirm(t('history.confirmDeleteAll'), async () => {
      const result = await historyService.deleteAll()
      if (result.success) {
        // Clear all histories and reload
        histories.value = []
        await Promise.all([loadHistory(1), loadStatistics()])
        if (onSuccess) onSuccess()
        toast.showSuccess(t('history.deleteSuccess'))
      } else {
        toast.showError(result.error || 'Failed to delete all histories')
      }
    }, { type: 'error', label: t('history.actions.delete') })
  }

  return {
    loadHistory,
    loadStatistics,
    handleNewHistory,
    handleHistoryDeleted,
    deleteHistory,
    setFilter,
    formatTime,
    formatDate,
    handleDeleteVocabulary,
    deleteManyHistories,
    deleteAllHistories,
  }
}
