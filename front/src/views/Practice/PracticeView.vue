<template>
  <div class="min-h-screen bg-white dark:bg-black px-3 py-4 sm:p-4 md:p-8">
    <div class="mx-auto max-w-4xl">
      <!-- Answer Effects -->
      <AnswerEffect
        v-if="!isBallShootingMode"
        :type="practiceState.answerEffectType.value"
        :trigger-key="practiceState.answerEffectKey.value"
      />

      <PracticeQuizSession
        v-if="quizSession"
        :session="quizSession"
        :paused="practiceState.showExitConfirmModal.value"
        @exit="exitQuiz"
        @replay="replayQuiz"
      />

      <!-- Practice Mode Selection -->
      <PracticeModeSelection
        v-else-if="
          gameModalOpen || (!practiceState.isStarted.value && !practiceState.showDateSelection.value && !selectedMode)
        "
        :practice-modes="practiceState.practiceModes.value"
        :loading-modes="practiceState.loadingModes.value"
        :modes-loaded="practiceState.modesLoaded.value"
        :loading-practice-data="practiceState.loadingPracticeData.value"
        @mode-click="openPracticeSetup"
        @retry-loading="practiceHandle.loadPracticeModes"
      />

      <!-- Shared pre-game setup: one tab picker for every practice mode. -->
      <PracticeStartSetup
        v-else-if="
          selectedMode && !practiceState.isStarted.value && !practiceState.showDateSelection.value
        "
        :mode="selectedMode"
        :tabs="practiceTabs"
        :active-tab-id="selectedTabId"
        :loading-tabs="loadingTabs"
        :tabs-error="tabsError"
        :loading="practiceState.loadingPracticeData.value"
        :error-message="practiceHandle.practiceError.value"
        @back="backToModes"
        @select-tab="selectPracticeTab"
        @retry-tabs="loadPracticeTabs"
        @start="beginSelectedPractice"
      />

      <!-- Date Selection -->
      <DateSelection
        v-else-if="practiceState.showDateSelection.value && !practiceState.isStarted.value"
        :practice-modes="practiceState.practiceModes.value"
        :available-dates="practiceState.availableDates.value"
        :loading-dates="practiceState.loadingDates.value"
        :selected-date="practiceState.selectedDate.value"
        :tab-name="selectedTabName"
        :tab-id="selectedTabId"
        :tab-icon="selectedTabIcon"
        :loading-practice-data="practiceState.loadingPracticeData.value"
        @back="backToSetup"
        @date-select="practiceHandle.selectDate"
        @start-practice-by-date="beginDatePractice"
      />

      <PronunciationSession
        v-else-if="practiceState.session.mode === 'pronunciation' && practiceState.isStarted.value"
        :key="pronunciationRound"
        :questions="practiceState.session.questions"
        :paused="practiceState.showExitConfirmModal.value"
        :replaying="practiceState.loadingPracticeData.value"
        :replay-error="practiceHandle.practiceError.value"
        @replay="replayPronunciation"
        @correct="handlePronunciationCorrect"
        @exit="practiceState.showExitConfirmModal.value = true"
        @finish="backToModes"
      />

      <!-- Practice Session (for other modes) -->
      <PracticeSession
        v-else-if="!isBallShootingMode && !isSnakeMode"
        :session="practiceState.session"
        :current-question="practiceState.currentQuestion.value"
        :progress="practiceState.progress.value"
        :time-left="practiceState.timeLeft.value"
        :show-answer="practiceState.showAnswer.value"
        :user-answer="practiceState.userAnswer.value"
        :has-answered-question="practiceState.hasAnsweredQuestion.value"
        :is-last-question="practiceState.isLastQuestion.value"
        :total-correct="practiceState.totalCorrect.value"
        :total-score="practiceState.totalScore.value"
        :show-timeout-modal="practiceState.showTimeoutModal.value"
        @back="backToModes"
        @show-exit-confirm="practiceState.showExitConfirmModal.value = true"
        @reveal-answer="practiceState.showAnswer.value = true"
        @flashcard-answer="practiceHandle.handleFlashcardAnswer"
        @submit-answer="practiceHandle.onSubmitAnswer"
        @restart="backToModes"
        @next-question="practiceHandle.handleNextQuestion"
      />

      <p
        v-if="practiceState.showDateSelection.value && practiceHandle.practiceError.value"
        role="alert"
        class="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
      >
        {{ practiceHandle.practiceError.value }}
      </p>

      <!-- Exit Confirmation Modal -->
      <ExitConfirmationModal
        v-if="!gameModalOpen && !isBallShootingMode"
        :show="practiceState.showExitConfirmModal.value"
        :pronunciation="practiceState.session.mode === 'pronunciation'"
        :quiz="!!quizSession"
        @confirm="confirmExit"
        @cancel="practiceState.showExitConfirmModal.value = false"
      />
    </div>
    <PracticeGameModal
      v-if="gameModalOpen"
      :title="t(isSnakeMode ? 'practice.snakeGame' : 'practice.ballShooting')"
      :fit-snake="isSnakeMode"
      :close-label="t('practice.backToMenu')"
      :exit-title="t('practice.exitConfirmation.title')"
      :confirming="practiceState.showExitConfirmModal.value"
      @close="requestGameExit"
      @cancel-exit="practiceState.showExitConfirmModal.value = false"
      @confirm-exit="confirmGameExit"
    >
      <SnakeGame v-if="isSnakeMode" :questions="snakeQuestions" :paused="practiceState.showExitConfirmModal.value" @back="requestGameExit" @complete="handleSnakeComplete" />
      <BallShootingGame v-else :questions="ballShootingQuestions" :paused="practiceState.showExitConfirmModal.value" @back="requestGameExit" @complete="handleBallShootingComplete" />
    </PracticeGameModal>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, computed, onBeforeUnmount, onMounted, ref } from "vue";
import apiService from "../../services/api.service";
import type { PracticeMode } from "./interface/practice.interface";
import type { PracticeMode as PracticeModeItem } from "./service/practice.service";
import { usePracticeState } from "./composable/manager-state/usePracticeState";
import { usePracticeHandle } from "./composable/manager-handle/usePracticeHandle";
import { usePracticeMount } from "./composable/manager-mount/usePracticeMount";
import { usePracticeI18n } from "./composable/manager-i18n/usePracticeI18n";
import { useBallShootingGame } from "./composable/manager-game/useBallShootingGame";
import { useSnakeGame } from "./composable/manager-game/useSnakeGame";
import PracticeGameModal from "./component/PracticeGameModal.vue";
import { startQuiz, type QuizSession } from "./service/practiceQuiz.service";
import { quizError } from "./composable/manager-handle/usePracticeQuiz";

// Async Components
const PracticeModeSelection = defineAsyncComponent(
  () => import("./component/PracticeModeSelection.vue"),
);
const DateSelection = defineAsyncComponent(() => import("./component/DateSelection.vue"));
const PracticeStartSetup = defineAsyncComponent(() => import("./component/PracticeStartSetup.vue"));
const PracticeSession = defineAsyncComponent(() => import("./component/PracticeSession.vue"));
const PracticeQuizSession = defineAsyncComponent(() => import("./component/PracticeQuizSession.vue"));
const PronunciationSession = defineAsyncComponent(() => import("./component/PronunciationSession.vue"));
const AnswerEffect = defineAsyncComponent(() => import("../../components/AnswerEffect.vue"));
const ExitConfirmationModal = defineAsyncComponent(
  () => import("./component/ExitConfirmationModal.vue"),
);
const BallShootingGame = defineAsyncComponent(
  () => import("./component/BallShootingGame/BallShootingGame.vue"),
);
const SnakeGame = defineAsyncComponent(() => import("./component/SnakeGame/SnakeGame.vue"));

const { t } = usePracticeI18n();

const practiceState = usePracticeState();

const pronunciationRound = ref(0);

const practiceHandle = usePracticeHandle(
  (mode, questions) => {
    if (mode === "pronunciation") pronunciationRound.value++;
    practiceState.startSession(mode, questions);
    // The setup screen can be scrolled down; start each session at the top.
    window.scrollTo({ top: 0, behavior: "auto" });
  },
  practiceState.session,
  practiceState.currentQuestion,
  practiceState.userAnswer,
  practiceState.showAnswer,
  practiceState.currentQuestionStartTime,
  practiceState.nextQuestion,
  practiceState.isLastQuestion,
  practiceState.startTimer,
  practiceState.stopTimer,
  practiceState.showWrongAnswerModal,
  practiceState.hasAnsweredQuestion,
  practiceState.resetSession,
  practiceState.showPractice,
  practiceState.showDateSelection,
  practiceState.availableDates,
  practiceState.selectedDate,
  practiceState.loadingDates,
  practiceState.practiceModes,
  practiceState.loadingModes,
  practiceState.modesLoaded,
  practiceState.loadingPracticeData,
  practiceState.answerEffectType,
  practiceState.answerEffectKey,
  practiceState.showExitConfirmModal,
);

usePracticeMount(practiceHandle.loadPracticeModes);

// Ball Shooting Game
const { ballShootingQuestions, isBallShootingMode, handleBallShootingComplete } =
  useBallShootingGame(computed(() => practiceState.session));

// Snake Game
const { snakeQuestions, isSnakeMode, handleSnakeComplete } = useSnakeGame(
  computed(() => practiceState.session),
);

const gameModalOpen = computed(() => practiceState.isStarted.value && (isSnakeMode.value || isBallShootingMode.value));

// Shared practice setup. Tabs are read from the same API as the vocabulary page.
// The selection is local to Practice; it does not mutate the user's saved vocabulary tab.
interface PracticeTab {
  id: string;
  name: string;
  icon?: string | null;
  vocabularies?: { id: string; image?: string | null }[];
}
const selectedMode = ref<PracticeModeItem | null>(null);
const practiceTabs = ref<PracticeTab[]>([]);
const selectedTabId = ref<string | null>(null);
const activeTab = computed(() => practiceTabs.value.find((tab) => tab.id === selectedTabId.value));
const selectedTabName = computed(() => activeTab.value?.name ?? t("practice.setupAllTabs"));
const selectedTabIcon = computed(() => activeTab.value?.icon ?? null);
const loadingTabs = ref(true);
const tabsError = ref(false);
const quizSession = ref<QuizSession | null>(null);
const lastQuizByTab = new Map<string | null, { firstId: string; sessionId: string }>();
let quizRequest = 0;
let quizQuantity: number | "all" = 10;

function cancelQuizStart() {
  quizRequest++;
  if (selectedMode.value?.key === "multiple_choice") practiceState.loadingPracticeData.value = false;
}

async function beginQuiz(quantity: number | "all") {
  const id = ++quizRequest;
  const tabId = selectedTabId.value;
  const previousRound = lastQuizByTab.get(tabId);
  quizQuantity = quantity;
  practiceState.loadingPracticeData.value = true;
  practiceHandle.practiceError.value = "";
  try {
    const round = await startQuiz({
      tabId: tabId ?? undefined,
      limit: quantity,
      previousFirstId: previousRound?.firstId,
      previousSessionId: previousRound?.sessionId,
    });
    if (id !== quizRequest) return;
    const first = round.questions[0];
    if (!first) {
      practiceHandle.practiceError.value = t("practice.quizNoEligible");
      return;
    }
    lastQuizByTab.set(tabId, { firstId: first.vocabularyId, sessionId: round.sessionId });
    quizSession.value = round;
    window.scrollTo({ top: 0, behavior: "auto" });
  } catch (error) {
    if (id === quizRequest) practiceHandle.practiceError.value = t(quizError(error, "start"));
  } finally {
    if (id === quizRequest) practiceState.loadingPracticeData.value = false;
  }
}

function exitQuiz(confirm: boolean) {
  if (confirm) practiceState.showExitConfirmModal.value = true;
  else backToModes();
}

function replayQuiz() {
  quizSession.value = null;
  return beginQuiz(quizQuantity);
}

async function loadPracticeTabs() {
  loadingTabs.value = true;
  tabsError.value = false;
  try {
    const [tabsResponse, settingsResponse] = await Promise.all([
      apiService.tab.getAll(),
      apiService.vocabulary.getSettings().catch(() => null),
    ]);
    practiceTabs.value = (tabsResponse.data as PracticeTab[]).map(
      ({ id, name, icon, vocabularies }) => ({
        id,
        name,
        icon,
        vocabularies,
      }),
    );
    const preferred: string | null = settingsResponse?.data?.activeTabId ?? null;
    if (preferred && practiceTabs.value.some((tab) => tab.id === preferred)) {
      selectedTabId.value = preferred;
    } else if (
      selectedTabId.value &&
      !practiceTabs.value.some((tab) => tab.id === selectedTabId.value)
    ) {
      selectedTabId.value = null;
    }
  } catch {
    tabsError.value = true;
    // The All Vocabulary option can still be used if tabs could not be loaded.
    selectedTabId.value = null;
  } finally {
    loadingTabs.value = false;
  }
}

function openPracticeSetup(mode: PracticeModeItem) {
  practiceHandle.cancelPendingPractice();
  selectedMode.value = mode;
  practiceHandle.practiceError.value = "";
}

function selectPracticeTab(tabId: string | null) {
  cancelQuizStart();
  practiceHandle.cancelPendingPractice();
  selectedTabId.value = tabId;
  practiceHandle.practiceError.value = "";
}

function isAvailablePracticeMode(mode: PracticeMode): boolean {
  return practiceState.practiceModes.value.some((item) => item.key === mode && item.isActive);
}

async function beginSelectedPractice(quantity: number | 'all' = 10) {
  const mode = selectedMode.value?.key;
  if (!mode || practiceState.loadingPracticeData.value || loadingTabs.value) return;
  if (mode === "practice_by_date") {
    practiceHandle.showDateSelectionMode(selectedTabId.value);
    return;
  }
  if (!isAvailablePracticeMode(mode)) return;
  if (mode === "multiple_choice") {
    await beginQuiz(quantity);
    return;
  }
  const started = await practiceHandle.handleStartPractice(
    mode,
    selectedTabId.value,
    quantity,
  );
  if (started) {
    practiceHandle.startPracticeSession();
  }
}

async function beginDatePractice(mode: PracticeMode, quantity: number | 'all' = 10) {
  if (practiceState.loadingPracticeData.value || !isAvailablePracticeMode(mode)) return;
  const started = await practiceHandle.startPracticeByDate(mode, selectedTabId.value, quantity);
  if (started) practiceHandle.startPracticeSession();
}

function replayPronunciation() {
  return practiceHandle.restartPronunciation();
}

function handlePronunciationCorrect() {
  if (!practiceState.isStarted.value || practiceState.session.mode !== "pronunciation") return;
  practiceState.answerEffectType.value = "correct";
  practiceState.answerEffectKey.value++;
}

function backToSetup() {
  practiceHandle.cancelPendingPractice();
  practiceState.showDateSelection.value = false;
  practiceState.selectedDate.value = null;
  practiceHandle.practiceError.value = "";
}

function requestGameExit() {
  practiceState.showExitConfirmModal.value = true;
}

function confirmGameExit() {
  practiceState.showExitConfirmModal.value = false;
  backToModes();
}

function backToModes() {
  cancelQuizStart();
  quizSession.value = null;
  practiceState.showExitConfirmModal.value = false;
  practiceHandle.backToModeSelection();
  selectedMode.value = null;
  practiceHandle.practiceError.value = "";
}

async function confirmExit() {
  if (quizSession.value || practiceState.session.mode === "pronunciation") {
    practiceState.showExitConfirmModal.value = false;
    backToModes();
    return;
  }
  await practiceHandle.handleConfirmExit();
  selectedMode.value = null;
  practiceHandle.practiceError.value = "";
}

onMounted(() => {
  void loadPracticeTabs();
});
onBeforeUnmount(() => {
  cancelQuizStart();
  practiceHandle.cancelPendingPractice();
});
</script>
