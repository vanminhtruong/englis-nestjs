import { apiClient } from '../../../services/api.service'
import type { VocabularyAuditResponse } from '../interface/vocabularyAudit'
import type { buildAuditParams } from '../utils/vocabularyAudit'

export async function getVocabularyAudit(params: ReturnType<typeof buildAuditParams>, signal?: AbortSignal) {
  const { data } = await apiClient.get<VocabularyAuditResponse>('/history/vocabulary-audit', { params, signal })
  return data
}

export async function deleteVocabularyAuditRows(ids: string[], signal?: AbortSignal) {
  const { data } = await apiClient.post<{ count: number }>('/history/vocabulary-audit/delete-many', { ids }, { signal })
  return data
}

export async function deleteAllVocabularyAuditRows(signal?: AbortSignal) {
  const { data } = await apiClient.delete<{ count: number }>('/history/vocabulary-audit/all', { signal })
  return data
}

export async function getVocabularyAuditImage(path: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<Blob>(path, { signal, responseType: 'blob' })
  return data
}
