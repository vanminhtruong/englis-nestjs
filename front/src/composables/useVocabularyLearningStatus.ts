import { onMounted, onUnmounted, shallowRef, watch, type Ref } from 'vue'
import { apiClient } from '../services/api.service'
import { websocketService } from '../services/websocket.service'
import { useAuthStore } from '../stores/auth.store'

export type SkillState = 'untrained' | 'learning' | 'achieved' | 'unavailable'
export type LearningState = Exclude<SkillState, 'unavailable'> | 'review'
export type SkillKey = 'meaning' | 'typing' | 'pronunciation' | 'image_guess' | 'ball_shooting' | 'snake' | 'listening'
export interface LearningSkill {
  key: SkillKey
  applicable: boolean
  attempts: number
  correct: number
  wrong: number
  accuracy: number
  score: number
  state: SkillState
}
export interface VocabularyLearningStatus {
  vocabularyId: string
  version: number
  score: number
  state: LearningState
  practiceScore: number
  practiceAttempts?: number
  practiceCorrect?: number
  practiceWrong?: number
  errorPenalty?: number
  achievedSkills: number
  totalSkills: number
  skills: LearningSkill[]
  smart: {
    attempts: number
    again: number
    hard: number
    good: number
    easy: number
    forgotten: number
    scheduledForgotten: number
    extraForgotten: number
    score: number
    state: SkillState
    lastRating: 'again' | 'hard' | 'good' | 'easy' | null
    repetitions: number
    intervalDays: number
    nextReviewAt: string | null
  }
}
type Entry = { status: VocabularyLearningStatus | null; loading: boolean; failed: boolean }
type Receiver = (entry: Entry) => void
type Subscription = { receivers: Set<Receiver>; entry: Entry; revision: number }
type Scope = {
  token: string
  subscriptions: Map<string, Subscription>
  pending: Set<string>
  timer?: ReturnType<typeof setTimeout>
  running: boolean
}
const empty = (): Entry => ({ status: null, loading: true, failed: false })
let current: Scope | undefined
let mounted = 0
const BATCH_SIZE = 100
const BATCH_DELAY = 25
const activeScope = (token: string): Scope => {
  if (current?.token !== token) {
    if (current?.timer) clearTimeout(current.timer)
    current = { token, subscriptions: new Map(), pending: new Set(), running: false }
  }
  return current
}
function publish(subscription: Subscription, entry: Entry) {
  subscription.entry = entry
  for (const receive of subscription.receivers) receive(entry)
}
function schedule(scope: Scope) {
  if (scope !== current || scope.running || scope.timer || !scope.pending.size) return
  scope.timer = setTimeout(() => {
    scope.timer = undefined
    void flush(scope)
  }, BATCH_DELAY)
}
function enqueue(scope: Scope, id: string, subscription: Subscription) {
  subscription.revision++
  scope.pending.add(id)
  schedule(scope)
}
async function flush(scope: Scope) {
  if (scope !== current || scope.running) return
  scope.running = true
  try {
    while (scope === current && scope.pending.size) {
      const ids = [...scope.pending].slice(0, BATCH_SIZE)
      ids.forEach(id => scope.pending.delete(id))
      const captured = new Map(ids.flatMap(id => {
        const subscription = scope.subscriptions.get(id)
        return subscription ? [[id, { subscription, revision: subscription.revision }] as const] : []
      }))
      if (!captured.size) continue
      let rows: Map<string, VocabularyLearningStatus> | undefined
      try {
        const { data } = await apiClient.post<{ data: VocabularyLearningStatus[] }>('/vocabulary-progress/batch',
          { vocabularyIds: [...captured.keys()] }, { timeout: 12000 })
        if (!Array.isArray(data?.data)) throw new Error('Invalid progress response')
        rows = new Map(data.data.filter(row => row.version === 1 && Array.isArray(row.skills) && row.smart &&
          Number.isFinite(row.score)).map(row => [row.vocabularyId, row]))
      } catch {
        // Loading failure is not "not studied"; preserve previously loaded values.
      }
      if (scope !== current) break
      for (const [id, { subscription, revision }] of captured) {
        if (scope.subscriptions.get(id) !== subscription || subscription.revision !== revision) continue
        const status = rows?.get(id)
        publish(subscription, status ? { status, loading: false, failed: false } :
          { status: subscription.entry.status, loading: false, failed: true })
      }
    }
  } finally {
    scope.running = false
    schedule(scope)
  }
}
export function refreshVocabularyLearningStatus(vocabularyId?: string) {
  const scope = current
  if (!scope) return
  for (const [id, subscription] of scope.subscriptions) {
    if (!vocabularyId || id === vocabularyId) enqueue(scope, id, subscription)
  }
}
function onHistory(data: { vocabularyId?: string; userId?: string; action?: string }) {
  const user = useAuthStore().user
  if (data?.userId && data.userId === user?.id && data.vocabularyId && data.action?.startsWith('practice_')) {
    refreshVocabularyLearningStatus(data.vocabularyId)
  }
}
function onVocabulary(data: { id?: string; userId?: string }) {
  if (data?.userId && data.userId === useAuthStore().user?.id && data.id) refreshVocabularyLearningStatus(data.id)
}
function onSrs(data: { vocabularyId?: string }) {
  if (data?.vocabularyId) refreshVocabularyLearningStatus(data.vocabularyId)
}
function onFocus() {
  if (typeof document !== 'undefined' && document.visibilityState !== 'hidden') refreshVocabularyLearningStatus()
}
function attach() {
  if (mounted++ !== 0) return
  websocketService.on('replica:changed', onFocus)
  websocketService.on('history:created', onHistory)
  websocketService.on('vocabulary:updated', onVocabulary)
  websocketService.on('vocabulary:learning-status-changed', onSrs)
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onFocus)
}
function detach() {
  if (--mounted !== 0) return
  websocketService.off('replica:changed', onFocus)
  websocketService.off('history:created', onHistory)
  websocketService.off('vocabulary:updated', onVocabulary)
  websocketService.off('vocabulary:learning-status-changed', onSrs)
  window.removeEventListener('focus', onFocus)
  document.removeEventListener('visibilitychange', onFocus)
  if (current?.timer) clearTimeout(current.timer)
  current = undefined
}
export function useVocabularyLearningStatus(id: Readonly<Ref<string>>) {
  const auth = useAuthStore()
  const entry = shallowRef<Entry>(empty())
  let stop: (() => void) | undefined
  onMounted(() => {
    attach()
    stop = watch(() => [auth.token, id.value] as const, ([token, vocabularyId], _, cleanup) => {
      entry.value = empty()
      if (!token || !vocabularyId) {
        entry.value = { status: null, loading: false, failed: true }
        return
      }
      const scope = activeScope(token)
      let subscription = scope.subscriptions.get(vocabularyId)
      if (!subscription) {
        subscription = { receivers: new Set(), entry: empty(), revision: 0 }
        scope.subscriptions.set(vocabularyId, subscription)
        enqueue(scope, vocabularyId, subscription)
      }
      const receive: Receiver = next => { entry.value = next }
      subscription.receivers.add(receive)
      receive(subscription.entry)
      cleanup(() => {
        subscription!.receivers.delete(receive)
        if (!subscription!.receivers.size && scope.subscriptions.get(vocabularyId) === subscription) {
          scope.subscriptions.delete(vocabularyId)
          scope.pending.delete(vocabularyId)
        }
      })
    }, { immediate: true, flush: 'sync' })
  })
  onUnmounted(() => { stop?.(); detach() })
  return { entry, refresh: () => refreshVocabularyLearningStatus(id.value) }
}
