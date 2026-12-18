import { computed, ref } from 'vue'
import { answerQuiz, type QuizAnswer, type QuizSession } from '../../service/practiceQuiz.service'

export const quizError = (error: unknown, phase: 'start' | 'answer') => {
  const response = (error as { response?: { status?: number; data?: { code?: string } } } | null)?.response
  if (phase === 'start') {
    if (response?.data?.code === 'QUIZ_NOT_ENOUGH_OPTIONS') return 'practice.quizNotEnough'
    if (response?.data?.code === 'QUIZ_NO_ELIGIBLE_QUESTIONS') return 'practice.quizNoEligible'
    return 'practice.quizStartFailed'
  }
  if (response?.status === 404 || response?.status === 409) return 'practice.quizExpired'
  return 'practice.quizRetry'
}

export function usePracticeQuiz(session: QuizSession, sendAnswer = answerQuiz) {
  const index = ref(0)
  const question = computed(() => session.questions[index.value])
  const chosen = ref('')
  const result = ref<QuizAnswer | null>(null)
  const pending = ref(false)
  const expired = ref(false)
  const errorKey = ref('')
  const correctCount = ref(0)

  async function submit(id: string) {
    const current = question.value
    if (!current || pending.value || result.value || expired.value || (chosen.value && chosen.value !== id) ||
        !current.options.some((option) => option.id === id)) return false
    chosen.value = id
    pending.value = true
    errorKey.value = ''
    try {
      result.value = await sendAnswer(session.sessionId, current.vocabularyId, id)
      if (result.value.correct) correctCount.value++
      return true
    } catch (error) {
      // Retry the same choice if the server may have accepted it before the connection was lost.
      errorKey.value = quizError(error, 'answer')
      expired.value = errorKey.value === 'practice.quizExpired'
      return false
    } finally {
      pending.value = false
    }
  }

  function next() {
    if (!result.value) return false
    index.value++
    chosen.value = ''
    result.value = null
    return true
  }
  return { index, question, chosen, result, pending, expired, errorKey, correctCount, submit, next }
}
