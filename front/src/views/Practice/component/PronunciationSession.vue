<template>
  <section class="mx-auto max-w-3xl space-y-5 text-black dark:text-white" aria-labelledby="pronunciation-title">
    <div class="flex items-center justify-between gap-3">
      <button type="button" class="secondary-button" :disabled="saving" @click="back">
        <span aria-hidden="true">←</span> {{ t("practice.setupBack") }}
      </button>
      <span v-if="!finished" class="shrink-0 text-sm font-semibold tabular-nums">
        {{ index + 1 }} / {{ questions.length }}
      </span>
    </div>

    <div v-if="finished" data-seasonal-card class="practice-panel space-y-6 p-5 text-center sm:p-9">
      <h2 id="pronunciation-title" class="text-2xl font-bold sm:text-3xl">
        {{ t("practice.pronunciationPractice.complete") }}
      </h2>
      <dl class="grid grid-cols-3 gap-2 rounded-2xl bg-black/5 p-3 dark:bg-white/5 sm:gap-4">
        <div>
          <dd class="text-2xl font-bold">{{ matched }}</dd>
          <dt class="mt-1 text-xs opacity-75 sm:text-sm">{{ t("practice.pronunciationPractice.matched") }}</dt>
        </div>
        <div>
          <dd class="text-2xl font-bold">{{ attempted - matched }}</dd>
          <dt class="mt-1 text-xs opacity-75 sm:text-sm">{{ t("practice.pronunciationPractice.unmatched") }}</dt>
        </div>
        <div>
          <dd class="text-2xl font-bold">{{ questions.length - attempted }}</dd>
          <dt class="mt-1 text-xs opacity-75 sm:text-sm">{{ t("practice.pronunciationPractice.skipped") }}</dt>
        </div>
      </dl>
      <dl class="grid grid-cols-2 gap-3 rounded-2xl bg-black/5 p-3 dark:bg-white/5">
        <div><dd class="text-2xl font-bold tabular-nums">{{ totalScore }}</dd><dt class="text-sm opacity-75">{{ t('practice.totalScore') }}</dt></div>
        <div><dd class="text-2xl font-bold tabular-nums">{{ accuracy }}%</dd><dt class="text-sm opacity-75">{{ t('practice.pronunciationPractice.accuracy') }}</dt></div>
      </dl>
      <p v-if="replayError" role="alert" class="message bg-amber-500/10 text-amber-900 dark:text-amber-200">
        {{ replayError }}
      </p>
      <div class="flex flex-wrap justify-center gap-2" :aria-busy="replaying">
        <button type="button" class="primary-button" :disabled="replaying" @click="emit('replay')">
          {{ t("practice.tryAgain") }}
        </button>
        <button type="button" class="secondary-button" @click="emit('finish')">
          {{ t("practice.backToMenu") }}
        </button>
      </div>
    </div>

    <template v-else-if="question">
      <div data-christmas-snow-bar="track"><div
        class="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"
        role="progressbar"
        :aria-label="t('practice.pronunciationTraining')"
        :aria-valuemin="0"
        :aria-valuemax="questions.length"
        :aria-valuenow="index + 1"
      >
        <div class="h-full rounded-full bg-gradient-to-r from-primary-500 to-secondary-500" :style="{ width: progress + '%' }" />
      </div>

      </div>
      <div data-seasonal-card class="practice-panel flex flex-col items-center gap-4 px-4 py-7 text-center sm:px-8 sm:py-10">
        <h2 id="pronunciation-title" class="text-base font-semibold text-black/75 dark:text-white/75">
          {{ t("practice.pronunciationTraining") }}
        </h2>
        <p :lang="recognitionLanguage" class="max-w-full break-words text-3xl font-extrabold tracking-tight sm:text-5xl">
          {{ question.word }}
        </p>
        <div class="space-y-1">
          <p v-if="question.pronunciation" class="break-words text-lg font-semibold text-primary-800 dark:text-primary-200">
            {{ question.pronunciation }}
          </p>
          <p v-if="question.meaning" class="break-words text-black/70 dark:text-white/70">{{ question.meaning }}</p>
        </div>
        <div class="mt-1 flex flex-wrap justify-center gap-2">
          <button type="button" class="secondary-button" :disabled="micBusy || saving" @click="playSample(1)">
            <svg aria-hidden="true" class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" />
            </svg>
            {{ playingRate === 1 ? t("practice.pronunciationPractice.stopSample") : t("practice.pronunciationPractice.listen") }}
          </button>
          <button type="button" class="secondary-button" :disabled="micBusy || saving" @pointerenter="question && prepareSpeech(question.word, { rate: 0.75, lang: recognitionLanguage })" @focus="question && prepareSpeech(question.word, { rate: 0.75 })" @click="playSample(0.75)">
            {{ playingRate === 0.75 ? t("practice.pronunciationPractice.stopSample") : t("practice.pronunciationPractice.listenSlow") }}
          </button>
        </div>
      </div>

      <div data-seasonal-card class="practice-panel space-y-4 px-4 py-5 sm:px-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0 space-y-1">
            <h3 class="font-bold">{{ t("practice.pronunciationPractice.speak") }}</h3>
            <p class="text-sm text-black/70 dark:text-white/70" aria-live="polite">
              {{ t("practice.pronunciationPractice." + statusLabel) }}
            </p>
          </div>
          <button
            v-if="supported"
            type="button"
            data-seasonal-primary
            class="primary-button"
            :disabled="phase === 'starting' || phase === 'processing' || saving || saveError"
            @click="toggleMicrophone"
          >
            <svg aria-hidden="true" class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path v-if="phase === 'listening'" d="M6 6h12v12H6z" />
              <template v-else>
                <rect x="9" y="3" width="6" height="12" rx="3" />
                <path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6" />
              </template>
            </svg>
            {{ t("practice.pronunciationPractice." + micLabel) }}
          </button>
        </div>

        <p v-if="error || saveError" role="alert" class="message bg-amber-500/10 text-amber-900 dark:text-amber-200">
          {{ t("practice.pronunciationPractice." + (saveError ? "saveError" : error)) }}
        </p>
        <div v-if="transcript" aria-live="polite" class="message space-y-1" :class="correct ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200' : 'bg-amber-500/10 text-amber-900 dark:text-amber-200'">
          <p class="font-bold">{{ t(correct ? "practice.pronunciationPractice.match" : "practice.pronunciationPractice.noMatch") }}</p>
          <p class="break-words">{{ t("practice.pronunciationPractice.heard") }} <span :lang="recognitionLanguage" class="font-semibold">{{ transcript }}</span></p>
        </div>

        <div class="flex flex-wrap justify-end gap-2 border-t border-black/10 pt-4 dark:border-white/10">
          <button type="button" class="secondary-button" :disabled="saving || saveError" @click="advance">
            {{ t("practice.pronunciationPractice.skip") }}
          </button>
          <button
            v-if="transcript"
            type="button"
            data-seasonal-primary
            class="primary-button"
            :disabled="saving"
            @click="saveAndAdvance"
          >
            {{ saving ? t("practice.pronunciationPractice.saving") : t(index === questions.length - 1 ? "practice.finish" : "practice.next") }}
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { speakPreferred, stopSpeech, prepareSpeech, speechLocaleForText } from "../../../composables/usePreferredVoice";
import apiService from "../../../services/api.service";
import type { PracticeQuestion } from "../interface/practice.interface";
import { practiceService } from "../service/practice.service";
import { speechMatchesWord, usePracticeRecognition } from "../composable/manager-handle/usePracticeRecognition";

const props = defineProps<{
  questions: PracticeQuestion[];
  paused: boolean;
  replaying: boolean;
  replayError: string;
}>();
const emit = defineEmits<{ exit: []; finish: []; correct: []; replay: [] }>();
const { t } = useI18n();

const index = ref(0);
const matched = ref(0);
const attempted = ref(0);
const totalScore = ref(0);
const accuracy = computed(() => attempted.value ? Math.round(matched.value / attempted.value * 100) : 0);
const transcript = ref("");
const saving = ref(false);
const saveError = ref(false);
const playingRate = ref<number | null>(null);
const currentVoiceLocale = ref("en-US");
const englishVoiceLocale = ref("en-US");
let questionStartedAt = Date.now();
let attemptId: string | undefined;
let disposed = false;

const question = computed(() => props.questions[index.value]);
const recognitionLanguage = computed(() => speechLocaleForText(question.value?.word ?? "", currentVoiceLocale.value, englishVoiceLocale.value));
watch(() => props.paused ? undefined : question.value?.word, word => { if (word) prepareSpeech(word, { rate: 1, lang: recognitionLanguage.value }); }, { immediate: true });
const finished = computed(() => index.value >= props.questions.length);
const progress = computed(() => (index.value + 1) / props.questions.length * 100);
const correct = computed(() => speechMatchesWord(question.value?.word ?? "", transcript.value));

const { supported, phase, error, start, stop, clear } = usePracticeRecognition((text) => {
  if (disposed || props.paused || !question.value || !/[\p{L}\p{N}]/u.test(text)) return;
  transcript.value = text;
  // Celebrate each final matching recognition immediately, including retries.
  if (correct.value) emit("correct");
});
const micBusy = computed(() => phase.value !== "idle");
const statusLabel = computed(() => !supported ? "unsupported"
  : phase.value === "starting" ? "waiting"
  : phase.value === "listening" ? "listening"
  : phase.value === "processing" ? "processing" : "instructions");
const micLabel = computed(() => phase.value === "listening" ? "stop"
  : transcript.value || error.value ? "retry" : "start");

function back() {
  if (finished.value) emit("finish");
  else emit("exit");
}

function stopSample() {
  if (playingRate.value !== null) stopSpeech();
}
function playSample(rate: number) {
  if (!question.value || micBusy.value) return;
  const toggleOff = playingRate.value === rate;
  stopSample();
  if (toggleOff) return;
  playingRate.value = rate;
  void speakPreferred(question.value.word, { rate, lang: recognitionLanguage.value, onDone: () => { playingRate.value = null; } });
}
function toggleMicrophone() {
  if (phase.value === "listening") {
    stop();
    return;
  }
  stopSample();
  transcript.value = "";
  saveError.value = false;
  start(recognitionLanguage.value);
}
function advance() {
  clear();
  stopSample();
  transcript.value = "";
  saveError.value = false;
  index.value++;
  attemptId = undefined;
  questionStartedAt = Date.now();
}
async function saveAndAdvance() {
  if (!question.value || !transcript.value || saving.value) return;
  saving.value = true;
  saveError.value = false;
  try {
    const result = await practiceService.submitPractice({
      vocabularyId: question.value.vocabularyId,
      practiceType: "pronunciation",
      attemptId: attemptId ??= crypto.randomUUID(),
      userAnswer: transcript.value,
      isCorrect: correct.value,
      timeSpent: Math.max(0, Math.floor((Date.now() - questionStartedAt) / 1000)),
      score: correct.value ? 10 : 0,
      questionStartTime: questionStartedAt,
    });
    if (disposed) return;
    if (!result.success) {
      saveError.value = true;
      return;
    }
    attempted.value++;
    if (result.data?.isCorrect) matched.value++;
    totalScore.value += Number(result.data?.score ?? 0);
    advance();
  } catch {
    if (!disposed) saveError.value = true;
  } finally {
    saving.value = false;
  }
}

function pauseMedia() {
  clear();
  stopSample();
}

function handleVisibility() {
  if (document.hidden) pauseMedia();
}

watch(() => props.paused, (paused) => {
  if (paused) pauseMedia();
});

onMounted(async () => {
  document.addEventListener("visibilitychange", handleVisibility);
  try {
    const { data } = await apiService.voice.getShared();
    const language = data.voices.find((voice) => voice.key === data.effectiveKey)?.languageCode;
    if (!disposed) {
      currentVoiceLocale.value=language || "en-US";
      englishVoiceLocale.value=data.voices.find(v=>v.key===data.preferredByLanguage?.en)?.languageCode || (language?.startsWith("en-")?language:"en-US");
    }
  } catch {
    // Recognition remains available using the default English locale.
  }
});

onBeforeUnmount(() => {
  disposed = true;
  document.removeEventListener("visibilitychange", handleVisibility);
  stopSample();
});
</script>

<style scoped>
.practice-panel {
  @apply rounded-3xl border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-white/5;
}
.secondary-button,
.primary-button {
  @apply inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold
    transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500
    disabled:cursor-not-allowed disabled:opacity-50;
}
.secondary-button {
  @apply border border-black/10 bg-black/5 hover:bg-black/10 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10;
}
.primary-button {
  @apply bg-gradient-to-r from-primary-700 to-secondary-700 text-white hover:from-primary-800 hover:to-secondary-800;
}
.message {
  @apply rounded-xl px-4 py-3 text-sm;
}
</style>
