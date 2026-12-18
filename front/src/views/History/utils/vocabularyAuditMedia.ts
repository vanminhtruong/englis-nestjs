import type { VocabularyAuditImage, VocabularyAuditImageSide } from '../interface/vocabularyAudit'

export function auditImageSource(preview: VocabularyAuditImage, historyId: string, side: VocabularyAuditImageSide) {
  const url = preview.url
  if (!url) return null
  if (preview.kind === 'local') {
    const expected = '/history/vocabulary-audit/' + encodeURIComponent(historyId) + '/image/' + side
    // Authenticated requests may never target another host, route, row or side.
    return url === expected ? { kind: 'local' as const, url } : null
  }
  if (preview.kind === 'remote') {
    try {
      const parsed = new URL(url)
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.search && !parsed.hash) {
        return { kind: 'remote' as const, url: parsed.href }
      }
    } catch { /* malformed historical image */ }
  }
  return null
}
