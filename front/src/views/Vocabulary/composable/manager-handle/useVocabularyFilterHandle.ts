import { watch } from 'vue'
import { vocabularyService } from '../../service/vocabulary.service'

export function useVocabularyFilterHandle(
  filter: {
    search: string;
    partOfSpeech?: import('../../utils/partOfSpeech').PartOfSpeech | 'all';
    difficulty: 'all' | 'easy' | 'medium' | 'hard',
    tabId?: string | null,
    categoryIds?: string[],
    tags?: string[]
  },
  store: {
    setPage: (page: number) => void
    limit: number
  }
) {
  let quietReset = false

  function handlePageChange(page: number, quiet = false) {
    store.setPage(page)
    return vocabularyService.loadVocabularies({
      page,
      limit: store.limit,
      search: filter.search,
      partOfSpeech: filter.partOfSpeech,
      difficulty: filter.difficulty,
      tabId: filter.tabId,
      categoryIds: filter.categoryIds,
      tags: filter.tags,
    }, { quiet })
  }

  function resetAfterCreate() {
    if (!filter.search &&
        (!filter.partOfSpeech || filter.partOfSpeech === 'all') &&
        filter.difficulty === 'all' && !filter.categoryIds?.length && !filter.tags?.length) return
    quietReset = true
    filter.search = ''
    filter.partOfSpeech = 'all'
    filter.difficulty = 'all'
    filter.categoryIds = []
    filter.tags = []
  }

  watch([
    () => filter.partOfSpeech, () => filter.search, () => filter.difficulty,
    () => filter.tabId, () => filter.categoryIds, () => filter.tags,
  ], () => {
    const quiet = quietReset
    quietReset = false
    void handlePageChange(1, quiet)
  }, { deep: true })

  return { handlePageChange, resetAfterCreate }
}
