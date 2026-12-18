export type VocabularyAuditAction = 'vocabulary_created' | 'vocabulary_updated' | 'vocabulary_deleted'

export type VocabularyAuditImageSide = 'before' | 'after'

export interface VocabularyAuditImage {
  kind: 'local' | 'remote' | 'unknown'
  url?: string
}

export interface VocabularyAuditChange {
  field: string
  before: unknown
  after: unknown
  imagePreview?: Record<VocabularyAuditImageSide, VocabularyAuditImage | null>
}

export interface VocabularyAuditEntry {
  id: string
  vocabularyId: string | null
  action: VocabularyAuditAction
  createdAt: string
  word: string | null
  meaning: string | null
  changes: VocabularyAuditChange[]
}

export interface VocabularyAuditFilters {
  action: VocabularyAuditAction | ''
  search: string
  from: string
  to: string
}

export interface VocabularyAuditResponse {
  data: VocabularyAuditEntry[]
  meta: { page: number; limit: number; total: number; pageCount: number }
}
