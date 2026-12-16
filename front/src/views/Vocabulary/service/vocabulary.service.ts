import apiService from '../../../services/api.service'
import { useAuthStore } from '../../../stores/auth.store'
import { useVocabularyStore } from '../../../stores/vocabulary.store'
import { websocketService } from '../../../services/websocket.service'
import type { Vocabulary } from '../../../stores/vocabulary.store'

const vocabularyEvents = [
  'vocabulary:created', 'vocabulary:updated', 'vocabulary:deleted',
  'vocabulary:favorited', 'vocabulary:pinned',
] as const

type VocabularyFilters = {
  search?: string
  partOfSpeech?: import('../utils/partOfSpeech').PartOfSpeech | 'all'
  difficulty?: 'easy' | 'medium' | 'hard' | 'all'
  tabId?: string | null
  categoryIds?: string[]
  tags?: string[]
}
type VocabularyQuery = VocabularyFilters & { page?: number; limit?: number }

export class VocabularyService {
  private store = useVocabularyStore()
  private auth = useAuthStore()
  private loadRevision = 0
  private lastParams: VocabularyFilters = {}
  private currentLoad?: { key: string; promise: Promise<void> }
  private refreshTimer?: ReturnType<typeof setTimeout>
  private listening = false

  // A reconciliation GET is not part of completing a write. Keep the current
  // cards visible and coalesce write acknowledgements and WebSocket echoes.
  private queueRefresh = () => {
    if (this.refreshTimer !== undefined) return
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = undefined
      void this.loadVocabularies(undefined, { quiet: true, force: true })
    }, 40)
  }

  private invalidateLoad() {
    ++this.loadRevision
    this.currentLoad = undefined
  }

  loadVocabularies(params?: VocabularyQuery, options: { quiet?: boolean; force?: boolean } = {}): Promise<void> {
    if (this.refreshTimer !== undefined) {
      clearTimeout(this.refreshTimer)
      this.refreshTimer = undefined
    }
    // Explicit empty filter values clear the last query.
    if (params) {
      if (params.partOfSpeech !== undefined) this.lastParams.partOfSpeech = params.partOfSpeech
      if (params.search !== undefined) this.lastParams.search = params.search
      if (params.difficulty !== undefined) this.lastParams.difficulty = params.difficulty
      if (params.tabId !== undefined) this.lastParams.tabId = params.tabId
      if (params.categoryIds !== undefined) this.lastParams.categoryIds = params.categoryIds
      if (params.tags !== undefined) this.lastParams.tags = params.tags
    }
    const query = {
      page: params?.page ?? this.store.page,
      limit: params?.limit ?? this.store.limit,
      search: this.lastParams.search || undefined,
      partOfSpeech: this.lastParams.partOfSpeech === 'all' ? undefined : this.lastParams.partOfSpeech,
      difficulty: this.lastParams.difficulty === 'all' ? undefined : this.lastParams.difficulty,
      tabId: this.lastParams.tabId || undefined,
      categoryIds: this.lastParams.categoryIds?.length ? this.lastParams.categoryIds : undefined,
      tags: this.lastParams.tags?.length ? this.lastParams.tags : undefined,
    }
    const authToken = this.auth.token
    const key = JSON.stringify([authToken, query])
    if (this.currentLoad?.key === key && !options.force) {
      if (!options.quiet) this.store.setLoading(true)
      return this.currentLoad.promise
    }

    const revision = ++this.loadRevision
    if (!options.quiet) this.store.setLoading(true)
    const promise = apiService.vocabulary.getAll(query).then(response => {
      if (revision !== this.loadRevision || this.auth.token !== authToken) return
      const { data, meta } = response.data
      // A cross-page bulk delete (or another client) can change the total
      // without touching a visible row. Use the server-confirmed limit/page.
      const finalPage = meta && Math.max(1, meta.pageCount)
      if (finalPage && query.page > finalPage) {
        return this.loadVocabularies({ page: finalPage, limit: query.limit }, { quiet: options.quiet })
      }
      this.store.setVocabularies(data)
      if (meta) this.store.setMeta(meta)
    }).catch(error => {
      if (revision === this.loadRevision) console.error('Failed to load vocabularies:', error)
    }).finally(() => {
      if (revision === this.loadRevision) {
        this.currentLoad = undefined
        this.store.setLoading(false)
      }
    })
    this.currentLoad = { key, promise }
    return promise
  }

  async createVocabulary(data: Partial<Vocabulary> & { categoryIds?: string[] }, tabId = this.lastParams.tabId) {
    const authToken = this.auth.token
    const mountGeneration = this.mountGeneration
    try {
      const response = await apiService.vocabulary.create(data)
      let tabAssignmentFailed = false
      if (tabId && tabId !== 'all' && this.auth.token === authToken) {
        try {
          await apiService.tab.addVocabulary(tabId, response.data.id)
        } catch (error) {
          console.error('Vocabulary created, but adding it to the selected tab failed:', error)
          tabAssignmentFailed = true
        }
      }

      if (this.auth.token === authToken && this.mountGeneration === mountGeneration) {
        this.invalidateLoad()
        const activeTab = this.lastParams.tabId || null
        if (!tabAssignmentFailed && activeTab === (tabId || null)) {
          const oldRows = this.store.page === 1 ? this.store.vocabularies : []
          const rows = oldRows.filter(word => word.id !== response.data.id)
          const firstUnpinned = rows.findIndex(word => !word.isPinned)
          rows.splice(firstUnpinned === -1 ? rows.length : firstUnpinned, 0, response.data)
          const isUnfiltered = !this.lastParams.search && !this.lastParams.categoryIds?.length &&
            !this.lastParams.tags?.length && (!this.lastParams.difficulty || this.lastParams.difficulty === 'all') &&
            (!this.lastParams.partOfSpeech || this.lastParams.partOfSpeech === 'all')
          const total = this.store.total + (isUnfiltered && rows.length > oldRows.length ? 1 : 0)
          this.store.setMeta({ page: 1, total, limit: this.store.limit,
            pageCount: Math.max(1, Math.ceil(total / this.store.limit)) })
          this.store.setVocabularies(rows.slice(0, this.store.limit))
          this.store.setLoading(false)
        }
        this.queueRefresh()
        websocketService.emit('vocabulary:created', response.data)
      }
      return { success: true as const, data: response.data, tabAssignmentFailed }
    } catch (error: any) {
      return {
        success: false as const,
        code: error.response?.data?.code,
        error: error.response?.data?.message || 'Failed to create vocabulary',
      }
    }
  }

  async togglePin(id: string) {
    try {
      const response = await apiService.vocabulary.togglePin(id)
      this.store.updateVocabulary(id, response.data)
      return { success: true, data: response.data }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to toggle pin',
      }
    }
  }

  async updateVocabulary(id: string, data: Partial<Vocabulary> & { categoryIds?: string[] }) {
    const authToken = this.auth.token
    const mountGeneration = this.mountGeneration
    try {
      const response = await apiService.vocabulary.update(id, data)
      if (this.auth.token === authToken && this.mountGeneration === mountGeneration) {
        this.invalidateLoad()
        this.store.updateVocabulary(id, response.data)
        this.queueRefresh()
        websocketService.emit('vocabulary:updated', response.data)
      }
      return { success: true as const, data: response.data }
    } catch (error: any) {
      return {
        success: false as const,
        code: error.response?.data?.code,
        error: error.response?.data?.message || 'Failed to update vocabulary',
      }
    }
  }

  private reconcileDeleted(deletedIds: string[]) {
    const ids = new Set(deletedIds)
    const kept: Vocabulary[] = []
    let removed = 0
    for (const word of this.store.vocabularies) {
      if (ids.has(word.id)) removed++
      else kept.push(word)
    }
    const total = Math.max(0, this.store.total - removed)
    const pageCount = Math.max(1, Math.ceil(total / this.store.limit))
    this.invalidateLoad()
    this.store.setVocabularies(kept)
    const page = Math.min(this.store.page, pageCount)
    // If the last item on the last page was deleted, don't show an empty
    // database while the now-current earlier page fills back in.
    if (page !== this.store.page && total > 0 && !kept.length) this.store.setLoading(true)
    this.store.setMeta({ page, limit: this.store.limit, total, pageCount })
    this.queueRefresh()
    deletedIds.forEach(id => websocketService.emit('vocabulary:deleted', { id }))
  }

  async deleteSelectedVocabularies(ids: string[]) {
    const authToken = this.auth.token
    const mountGeneration = this.mountGeneration
    const uniqueIds = [...new Set(ids)].filter(Boolean)
    // Delete the underlying words, not only their membership in the active tab.
    const results = await Promise.allSettled(uniqueIds.map(id => apiService.vocabulary.delete(id)))
    const deletedIds = uniqueIds.filter((_, index) => results[index]?.status === 'fulfilled')
    const failedIds = uniqueIds.filter((_, index) => results[index]?.status !== 'fulfilled')
    if (deletedIds.length && this.auth.token === authToken && this.mountGeneration === mountGeneration) {
      this.reconcileDeleted(deletedIds)
    }
    return { deletedIds, failedIds }
  }

  async deleteVocabulary(id: string) {
    const authToken = this.auth.token
    const mountGeneration = this.mountGeneration
    try {
      await apiService.vocabulary.delete(id)
      if (this.auth.token === authToken && this.mountGeneration === mountGeneration) {
        this.reconcileDeleted([id])
      }
      return { success: true }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete vocabulary',
      }
    }
  }

  async toggleFavorite(id: string) {
    try {
      const response = await apiService.vocabulary.toggleFavorite(id)
      this.store.updateVocabulary(id, response.data)
      websocketService.emit('vocabulary:favorited', response.data)
      return { success: true, data: response.data }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to toggle favorite',
      }
    }
  }

  async loadFavorites() {
    try {
      const response = await apiService.vocabulary.getFavorites()
      return { success: true, data: response.data }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load favorites',
      }
    }
  }

  private mountGeneration = 0

  setupWebSocketListeners() {
    if (this.listening) return
    this.listening = true
    vocabularyEvents.forEach(event => websocketService.on(event, this.queueRefresh))
  }

  cleanupWebSocketListeners() {
    this.listening = false
    this.mountGeneration++
    vocabularyEvents.forEach(event => websocketService.off(event, this.queueRefresh))
    if (this.refreshTimer !== undefined) {
      clearTimeout(this.refreshTimer)
      this.refreshTimer = undefined
    }
    this.invalidateLoad()
    this.lastParams = {}
    this.store.setLoading(false)
  }
}

export const vocabularyService = new VocabularyService()
