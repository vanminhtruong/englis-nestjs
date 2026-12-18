<template>
  <section class="quiz-panel text-black dark:text-white mx-auto max-w-3xl" data-practice-mode="multiple_choice" data-christmas-snow-bar="surface" :aria-label="t('practice.multipleChoice')" :inert="paused">
    <div class="quiz-top">
      <button type="button" class="quiz-soft" :disabled="pending" @click="emit('exit', !!question && !expired)">
        <svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg> {{ t('practice.quizExit') }}
      </button>
      <span class="quiz-mode"><svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 7 2 2 4-4m2 2h10M3 14l2 2 4-4m2 2h10m-10 6h10" /></svg> {{ t('practice.multipleChoice') }}</span>
    </div>

    <template v-if="question">
      <div class="quiz-progress">
        <span>{{ t('practice.quizCounter', { current: index + 1, total: session.questions.length }) }}</span>
        <span>{{ percent }}%</span>
      </div>
      <progress class="quiz-progress-bar" :max="session.questions.length" :value="index + (result ? 1 : 0)"
        :aria-label="t('practice.multipleChoice')" />

      <div class="quiz-prompt">
        <p>{{ t('practice.quizPrompt') }}</p>
        <h2 ref="heading" tabindex="-1" data-testid="practice-quiz-prompt">{{ question.prompt }}</h2>
      </div>

      <div class="quiz-options" role="group" :aria-label="t('practice.quizPrompt')">
        <button v-for="(option, optionIndex) in question.options" :key="option.id" type="button"
          class="quiz-option" :class="optionClass(option.id)" data-testid="practice-quiz-option"
          :aria-pressed="chosen === option.id"
          :disabled="pending || !!result || expired || (!!chosen && chosen !== option.id)"
          @click="choose(option.id)">
          <span class="quiz-letter" :data-letter="String.fromCharCode(65 + optionIndex)" aria-hidden="true"></span>
          <span class="quiz-option-word">{{ option.text }}</span>
          <svg v-if="result?.correctOptionId === option.id" class="quiz-result-icon" width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6" /></svg>
          <svg v-else-if="result && chosen === option.id" class="quiz-result-icon" width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9 9l6 6m0-6-6 6" /></svg>
        </button>
      </div>

      <div class="quiz-footer">
        <p v-if="pending" key="saving" role="status">{{ t('practice.quizSaving') }}</p>
        <p v-if="result" key="feedback" ref="feedback" tabindex="-1" role="status" data-testid="practice-quiz-feedback"
          :class="result.correct ? 'quiz-right-text' : 'quiz-wrong-text'">
          {{ result.correct ? t('practice.quizCorrect') : t('practice.quizIncorrect', { answer: correctText }) }}
        </p>
        <p v-if="errorKey" role="alert">{{ t(errorKey) }}</p>
        <button v-if="expired" type="button" class="quiz-primary" @click="emit('exit', false)">
          {{ t('practice.quizExit') }} <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
        </button>
        <button v-else-if="result" type="button" class="quiz-primary" data-testid="practice-quiz-next" @click="advance">
          {{ t(index + 1 === session.questions.length ? 'practice.quizResults' : 'practice.quizNext') }}
          <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
        </button>
      </div>
    </template>

    <div v-else class="quiz-summary" data-testid="practice-quiz-summary">
      <div class="quiz-badge"><svg width="28" height="28" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v7a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v4m-4 1h8" /></svg></div>
      <h2 ref="heading" tabindex="-1">{{ t('practice.quizFinished') }}</h2>
      <div class="quiz-stats">
        <div><strong data-testid="practice-quiz-score">{{ correctCount }} / {{ session.questions.length }}</strong><span>{{ t('practice.quizCorrectCount') }}</span></div>
        <div><strong>{{ percent }}%</strong><span>{{ t('practice.quizAccuracy') }}</span></div>
      </div>
      <p>{{ t('practice.quizSaved') }}</p>
      <div class="quiz-summary-actions">
        <button type="button" class="quiz-soft" @click="emit('exit', false)"><svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg>{{ t('practice.quizExit') }}</button>
        <button type="button" class="quiz-primary" data-testid="practice-quiz-replay" @click="emit('replay')"><svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 1 3 7m-3-13v6h6" /></svg>{{ t('practice.quizReplay') }}</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { usePracticeI18n } from '../composable/manager-i18n/usePracticeI18n'
import { usePracticeQuiz } from '../composable/manager-handle/usePracticeQuiz'
import type { QuizSession } from '../service/practiceQuiz.service'

const props = defineProps<{ session: QuizSession; paused: boolean }>()
const emit = defineEmits<{ exit: [confirm: boolean]; replay: [] }>()
const { t } = usePracticeI18n()
const { index, question, chosen, result, pending, expired, errorKey, correctCount, submit, next } =
  usePracticeQuiz(props.session)
const heading = ref<HTMLElement | null>(null)
const feedback = ref<HTMLElement | null>(null)
const percent = computed(() => Math.round(
  (question.value ? index.value + Number(!!result.value) : correctCount.value) / props.session.questions.length * 100,
))
const correctText = computed(() =>
  question.value?.options.find((option) => option.id === result.value?.correctOptionId)?.text ?? '',
)
const optionClass = (id: string) => ({
  'quiz-selected': chosen.value === id,
  'quiz-right': result.value?.correctOptionId === id,
  'quiz-wrong': !!result.value && !result.value.correct && chosen.value === id,
})
async function choose(id: string) {
  if (await submit(id)) {
    await nextTick()
    feedback.value?.focus({ preventScroll: true })
  }
}
async function advance() {
  if (!next()) return
  await nextTick()
  heading.value?.focus()
}
onMounted(() => heading.value?.focus({ preventScroll: true }))
</script>

<style scoped>

.quiz-panel {
  --quiz-accent: var(--practice-card-start, var(--practice-one));
  --quiz-accent-end: var(--practice-card-end, var(--practice-two));
  --quiz-border: color-mix(in srgb, var(--quiz-accent) 23%, transparent);
  position: relative;
  min-width: 0;
  padding: clamp(1rem, 4vw, 2.25rem);
  border: 1px solid var(--quiz-border);
  border-radius: clamp(1.1rem, 5vw, 1.8rem);
  background: radial-gradient(ellipse at 100% 0%, color-mix(in srgb, var(--quiz-accent-end) 13%, transparent), transparent 54%);
}
.quiz-top, .quiz-footer, .quiz-summary-actions { display: flex; gap: .7rem; align-items: center; flex-wrap: wrap; }
.quiz-top { justify-content: space-between; }
.quiz-soft, .quiz-primary, .quiz-mode { display: inline-flex; align-items: center; gap: .5rem; border-radius: .85rem; padding: .65rem .9rem; font-weight: 700; font-size: .875rem; }
.quiz-soft { border: 1px solid var(--quiz-border); min-height: 44px; }
.quiz-primary { background: linear-gradient(115deg,color-mix(in srgb,var(--quiz-accent) 65%,black),color-mix(in srgb,var(--quiz-accent-end) 65%,black)); color: white; min-height: 44px; }
.quiz-mode { border: 1px solid var(--quiz-border); background: color-mix(in srgb,var(--quiz-accent) 13%,transparent); }
.quiz-progress { display: flex; justify-content: space-between; gap: .5rem; margin: 1.25rem 0 .35rem; font-weight: 700; font-size: .8rem; }
.quiz-progress-bar { display: block; width: 100%; height: .45rem; border: 0; border-radius: 100vw; overflow: hidden; appearance: none; background: var(--quiz-border); accent-color: var(--quiz-accent); }
.quiz-progress-bar::-webkit-progress-bar { background: transparent; }
.quiz-progress-bar::-webkit-progress-value { background: linear-gradient(115deg,var(--quiz-accent),var(--quiz-accent-end)); border-radius: 100vw; transition: width .25s ease; }
.quiz-progress-bar::-moz-progress-bar { background: var(--quiz-accent); border-radius: 100vw; }
.quiz-prompt { margin: 1.1rem 0; padding: clamp(1rem, 5vw, 1.8rem); text-align: center; border: 1px solid var(--quiz-border); border-radius: 1.2rem; background: linear-gradient(135deg,color-mix(in srgb,var(--quiz-accent) 9%,transparent),color-mix(in srgb,var(--quiz-accent-end) 13%,transparent)); }
.quiz-prompt p { font-size: .875rem; font-weight: 600; }
.quiz-prompt h2, .quiz-summary h2 { font-size: clamp(1.5rem, 6vw, 2.75rem); font-weight: 800; line-height: 1.2; margin-top: .5rem; overflow-wrap: anywhere; }
.quiz-options { display: grid; gap: .65rem; grid-template-columns: minmax(0,1fr); }
.quiz-option { display: flex; align-items: center; gap: .7rem; width: 100%; min-height: 60px; padding: .65rem .8rem; text-align: start; border: 1px solid var(--quiz-border); border-radius: 1rem; transition: background .15s ease, border-color .15s ease, transform .15s ease; }
.quiz-option:not(:disabled):hover { transform: translateY(-2px); border-color: var(--quiz-accent); background: color-mix(in srgb,var(--quiz-accent) 9%,transparent); }
.quiz-option:disabled { cursor: default; }
.quiz-option-word { min-width: 0; flex: 1; font-weight: 650; overflow-wrap: anywhere; }
.quiz-letter, .quiz-badge { display: grid; place-items: center; flex: none; width: 2rem; height: 2rem; border-radius: .6rem; border: 1px solid var(--quiz-border); background: color-mix(in srgb,var(--quiz-accent) 14%,transparent); font-size: .8rem; font-weight: 800; }
.quiz-letter::before { content: attr(data-letter); }
.quiz-selected { border-color: var(--quiz-accent); }
.quiz-right, .quiz-wrong { border-color: currentColor; }
.quiz-right, .quiz-right-text { @apply text-green-700 dark:text-green-300; }
.quiz-right { background: color-mix(in srgb,currentColor 10%,transparent); }
.quiz-wrong, .quiz-wrong-text { @apply text-red-700 dark:text-red-300; }
.quiz-wrong { background: color-mix(in srgb,currentColor 10%,transparent); }
.quiz-result-icon { flex: none; }
.quiz-footer { margin-top: 1rem; justify-content: space-between; }
.quiz-footer p { flex: 1 1 12rem; min-width: 0; overflow-wrap: anywhere; font-size: .925rem; font-weight: 650; }
.quiz-footer .quiz-primary { margin-inline-start: auto; }
.quiz-summary { padding: clamp(1.25rem, 6vw, 3rem) 0 0; text-align: center; }
.quiz-badge { margin: 0 auto; width: 3.4rem; height: 3.4rem; border-radius: 1rem; }
.quiz-stats { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: .7rem; margin: 1.25rem auto; max-width: 28rem; }
.quiz-stats div { display: grid; gap: .25rem; border: 1px solid var(--quiz-border); border-radius: .95rem; padding: .75rem .25rem; overflow-wrap: anywhere; }
.quiz-stats strong { font-size: clamp(1.15rem, 5vw, 1.8rem); }
.quiz-stats span, .quiz-summary p { font-size: .875rem; }
.quiz-summary-actions { justify-content: center; margin-top: 1.15rem; }
.quiz-panel button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.quiz-panel button[disabled] { opacity: .85; }
@media (min-width: 640px) { .quiz-options { grid-template-columns: repeat(2,minmax(0,1fr)); } }
@media (prefers-reduced-motion: reduce) { .quiz-panel * { transition: none !important; } }

</style>
