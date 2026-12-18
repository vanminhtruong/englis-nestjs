import { apiClient as api } from '../../../services/api.service'

export interface QuizOption {
  id: string
  text: string
}

export interface QuizQuestion {
  vocabularyId: string
  prompt: string
  options: QuizOption[]
}

export interface QuizSession {
  sessionId: string
  questions: QuizQuestion[]
}

export interface QuizAnswer {
  correct: boolean
  correctOptionId: string
}

export const startQuiz = async (scope: { tabId?: string; limit: number | 'all'; previousFirstId?: string; previousSessionId?: string }): Promise<QuizSession> =>
  (await api.post<QuizSession>('/practice/quiz/session', scope)).data

export const answerQuiz = async (
  sessionId: string,
  vocabularyId: string,
  optionId: string,
): Promise<QuizAnswer> =>
  (await api.post<QuizAnswer>(`/practice/quiz/session/${encodeURIComponent(sessionId)}/answer`, {
    vocabularyId,
    optionId,
  })).data
