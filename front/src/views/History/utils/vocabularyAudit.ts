import type { VocabularyAuditEntry, VocabularyAuditFilters } from '../interface/vocabularyAudit'

export const emptyAuditFilters = (): VocabularyAuditFilters => ({ action: '', search: '', from: '', to: '' })

export function localAuditDate(raw: string) {
  const date = new Date(raw)
  if (!raw || Number.isNaN(date.getTime())) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function groupAuditEntries(entries: VocabularyAuditEntry[]) {
  // The API is already sorted newest first, including an ID tie-breaker.
  const groups = new Map<string | null, VocabularyAuditEntry[]>()
  for (const entry of entries) {
    const key = localAuditDate(entry.createdAt)
    if (groups.has(key)) groups.get(key)!.push(entry)
    else groups.set(key, [entry])
  }
  return Array.from(groups.entries())
}

export function buildAuditParams(page: number, filters: VocabularyAuditFilters, now = new Date()) {
  return {
    page, limit: 20,
    action: filters.action || undefined,
    search: filters.search.trim() || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    tzOffsetMinutes: -now.getTimezoneOffset(),
  }
}

export function printableAuditValue(value: unknown, blank: string): string {
  if (value == null || value === '' || (Array.isArray(value) && !value.length)) return blank
  if (Array.isArray(value)) return value.map((item) => printableAuditValue(item, blank)).join(' · ')
  if (typeof value === 'object' && value !== null) {
    // Synonyms may be stored as { word, meaning }. Prefer the readable text over JSON.
    const data = value as Record<string, unknown>
    const label = [data.word, data.meaning].filter((part): part is string => typeof part === 'string' && !!part.trim())
    if (label.length) return label.join(' – ')
    return JSON.stringify(value)
  }
  return String(value)
}
