import type { Vocabulary } from '@/stores/vocabulary.store'
import { PARTS_OF_SPEECH } from './partOfSpeech'

export const treeModes = ['auto', 'category', 'partOfSpeech', 'difficulty'] as const
export type TreeMode = typeof treeModes[number]
type Dimension = Exclude<TreeMode, 'auto'>
type Branch = { key: string; label: string; words: Vocabulary[]; unknown: boolean }
type Category = { id: string; name: string }

export function groupVocabulary(
  words: readonly Vocabulary[], mode: TreeMode, selectedCategories: readonly string[],
  locale: string, t: (key: string) => string,
) {
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true })
  const priorities = new Map(selectedCategories.map((id, index) => [id, index]))
  // Pin updates replace a word in place in the store. Reapply the server's
  // vocabulary order before grouping, without changing the shared page.
  const timestamp = (value: string | null | undefined) => value ? Date.parse(value) || 0 : 0
  const orderedWords = [...words].sort((a, b) =>
    Number(!!b.isPinned) - Number(!!a.isPinned) ||
    timestamp(b.pinnedAt) - timestamp(a.pinnedAt) ||
    timestamp(b.createdAt) - timestamp(a.createdAt)
  )

  function partition(by: Dimension) {
    const buckets = new Map<string, Branch>()
    for (const word of orderedWords) {
      let key: string, label: string, unknown = false
      if (by === 'category') {
        const categories: Category[] = (word.categories ?? []).filter(c => c?.id && typeof c.name === 'string' && c.name.trim())
        const category = categories.sort((a, b) =>
          (priorities.get(a.id) ?? priorities.size) - (priorities.get(b.id) ?? priorities.size) ||
          collator.compare(a.name, b.name) || a.id.localeCompare(b.id)
        )[0]
        key = category ? 'id-' + category.id : 'none'
        label = category?.name ?? t('vocabulary.tree.uncategorized')
        unknown = !category
      } else if (by === 'partOfSpeech') {
        key = word.partOfSpeech && PARTS_OF_SPEECH.includes(word.partOfSpeech) ? word.partOfSpeech : 'unspecified'
        label = t('vocabulary.pos_' + key)
        unknown = key === 'unspecified'
      } else {
        const level = word.difficulty
        key = level === 'hard' || level === 'medium' || level === 'easy' ? level : 'none'
        unknown = key === 'none'
        label = t(unknown ? 'vocabulary.pos_unspecified' : 'vocabulary.' + key)
      }
      let branch = buckets.get(key)
      if (!branch) {
        branch = { key, label, words: [], unknown }
        buckets.set(key, branch)
      }
      branch.words.push(word)
    }
    const rank = ['hard', 'medium', 'easy']
    return [...buckets.values()].sort((a, b) =>
      Number(a.unknown) - Number(b.unknown) ||
      (by === 'difficulty' ? rank.indexOf(a.key) - rank.indexOf(b.key) : collator.compare(a.label, b.label))
    )
  }

  if (mode !== 'auto') return { dimension: mode, branches: partition(mode) }
  // Prefer meaningful shared branches over an index of one-word folders.
  for (const dimension of ['category', 'partOfSpeech'] as const) {
    const branches = partition(dimension)
    const shared = branches.reduce((n, b) => n + (!b.unknown && b.words.length > 1 ? b.words.length : 0), 0)
    if (branches.length > 1 && shared >= words.length / 2) return { dimension, branches }
  }
  return { dimension: 'difficulty' as const, branches: partition('difficulty') }
}
