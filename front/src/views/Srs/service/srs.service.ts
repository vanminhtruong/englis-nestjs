import { apiClient } from '@/services/api.service'
import type {
  ForgottenWord,
  SrsCard,
  SrsHistory,
  SrsOverview,
  SrsPage,
  SrsRating,
  SrsReviewResult,
  SrsUpcoming,
} from '../interface/srs.interface'

type TabParams = { tabId?: string }
type PageParams = TabParams & { page: number; limit: number }

export const srsService = {
  getOverview(params: TabParams) {
    return apiClient.get<SrsOverview>('/srs/overview', { params })
  },
  getQueue(params: TabParams & { limit: number; includeScheduled?: boolean }) {
    return apiClient.get<SrsCard[]>('/srs/queue', { params })
  },
  review(cardId: string, rating: SrsRating) {
    return apiClient.post<SrsReviewResult>(`/srs/${encodeURIComponent(cardId)}/review`, { rating })
  },
  getForgottenWords(params: { page: number; limit: number }) {
    return apiClient.get<SrsPage<ForgottenWord>>('/srs/forgotten', { params })
  },
  getUpcoming(params: PageParams) {
    return apiClient.get<SrsPage<SrsUpcoming>>('/srs/upcoming', { params })
  },
  getHistory(params: PageParams) {
    return apiClient.get<SrsPage<SrsHistory>>('/srs/history', { params })
  },
}
