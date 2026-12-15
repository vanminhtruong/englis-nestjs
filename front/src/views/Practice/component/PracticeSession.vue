<template>
  <div class="space-y-6">
    <!-- Back Button and Header -->
    <div class="flex items-center gap-4 mb-6">
      <button
        @click="emit('show-exit-confirm')"
        class="p-2 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 text-black dark:text-white transition-all"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
      <h2 class="text-2xl font-bold text-black dark:text-white">
        <span v-if="session.mode === 'flashcard'">
          {{ t("practice.flashcard") }}
        </span>
        <span v-else-if="session.mode === 'typing'">
          {{ t("practice.typing") }}
        </span>
        <span v-else-if="session.mode === 'image_guess'">
          {{ t("practice.imageGuess") }}
        </span>
        <span>
          {{ " " + (t("practice.practice") || "Practice") }}
        </span>
      </h2>
    </div>

    <!-- Progress and Timer -->
    <div class="flex justify-between items-center gap-2 mb-4">
      <div class="flex-1">
        <div data-christmas-snow-bar="track"><div class="bg-black/20 dark:bg-white/20 rounded-full h-3 overflow-hidden">
          <div
            class="bg-gradient-to-r from-primary-500 to-secondary-500 h-full transition-all duration-300"
            :style="{ width: `${progress}%` }"
          ></div>
        </div>
        </div>
        <div class="text-center text-black/60 dark:text-white/60 mt-2">
          Question {{ session.currentIndex + 1 }} /
          {{ session.questions.length }}
        </div>
      </div>
      <div class="ml-6 text-center">
        <div
          :class="{
            'text-3xl font-bold': true,
            'text-green-500': timeLeft > 10,
            'text-yellow-500': timeLeft <= 10 && timeLeft > 5,
            'text-red-500': timeLeft <= 5,
          }"
        >
          {{ timeLeft }}s
        </div>
        <div class="text-sm text-black/60 dark:text-white/60">
          {{ t("practice.timeLeft") }}
        </div>
      </div>
    </div>

    <!-- Question Card -->
    <div
      v-if="currentQuestion"
      class="bg-gradient-to-br from-white to-white/50 dark:from-white/5 dark:to-black border border-black/10 dark:border-white/10 rounded-3xl p-5 sm:p-8"
    >
      <div class="text-center mb-8">
        <!-- For image_guess mode, highlight image first -->
        <div v-if="session.mode === 'image_guess'" class="mb-6 flex flex-col items-center gap-4">
          <div
            class="w-full max-w-md h-56 rounded-2xl overflow-hidden bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 flex items-center justify-center"
          >
            <template v-if="currentQuestion.image">
              <img
                :src="
                  currentQuestion.image.startsWith('data:') ||
                  currentQuestion.image.startsWith('http')
                    ? currentQuestion.image
                    : resolveAssetUrl(currentQuestion.image)
                "
                :alt="currentQuestion.word"
                class="w-full h-full object-contain"
              />
            </template>
            <template v-else>
              <div class="text-center text-black/40 dark:text-white/40">
                🖼️
                <div class="text-sm mt-1">No image available</div>
              </div>
            </template>
          </div>
        </div>

        <!-- Word + pronunciation (hide for image_guess mode) -->
        <div v-if="session.mode !== 'image_guess'">
          <h3 class="text-3xl sm:text-5xl font-bold text-black dark:text-white mb-4">
            {{ currentQuestion.word }}
          </h3>
              <PartOfSpeechLabel :value="currentQuestion.partOfSpeech" />
          <p class="text-xl text-black/50 dark:text-white/50">
            {{ currentQuestion.pronunciation }}
          </p>
        </div>
      </div>

      <VocabularySynonymReview v-if="showAnswer" :source="currentQuestion" class="mb-4" />
      <!-- Flashcard Mode: Click to reveal -->
      <div v-if="session.mode === 'flashcard' && !showAnswer" class="space-y-4">
        <div class="text-center py-12">
          <div class="text-5xl sm:text-6xl mb-4">🎴</div>
          <p class="text-lg text-black/70 dark:text-white/70 mb-6">
            {{ t("practice.clickToReveal") || "Click to reveal the meaning" }}
          </p>
          <button
            @click="emit('reveal-answer')"
            class="py-4 px-4 sm:px-8 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all"
          >
            {{ t("practice.reveal") || "Reveal Answer" }}
          </button>
        </div>
      </div>

      <!-- Typing Mode: Input answer -->
      <div v-else-if="session.mode === 'typing' && !showAnswer" class="space-y-4">
        <label for="practice-typing-answer" class="block text-lg font-medium text-black/70 dark:text-white/70 text-center">
          {{ t("practice.typeTheWord") }}
        </label>
        <input
          id="practice-typing-answer"
          ref="answerInput"
          v-model="localUserAnswer"
          type="text"
          inputmode="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="done"
          @keydown.enter="submitWithEnter"
          class="w-full px-6 py-4 text-lg rounded-xl border-2 border-black/20 dark:border-white/20 bg-white dark:bg-white/5 text-black dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent text-center"
          placeholder="Your answer..."
        />
        <button
          :disabled="hasAnsweredQuestion"
          @click="submitCurrentAnswer"
          class="w-full py-4 px-6 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all"
        >
          {{ t("practice.submit") }}
        </button>
      </div>

      <!-- Image Guess Mode: Letter boxes with hints -->
      <div v-else-if="session.mode === 'image_guess' && !showAnswer" class="space-y-6">
        <label for="practice-image-answer" class="block text-lg font-medium text-black/70 dark:text-white/70 text-center">
          {{ t("practice.guessFromImage") || "Guess the word from the picture" }}
        </label>

        <!-- One real, touchable input covers the letter grid. Keep focus while typing. -->
        <div class="practice-letter-grid relative flex flex-wrap justify-center gap-2 rounded-lg">
          <div
            v-for="(letter, index) in letterBoxes"
            :key="index"
            aria-hidden="true"
            data-practice-letter
            :data-practice-next="index === activeLetterIndex ? 'true' : undefined"
            :class="{
              'w-4': letter.originalLetter === ' ',
              'w-12 h-12 border-2 border-black/20 dark:border-white/20 rounded-lg flex items-center justify-center bg-white dark:bg-white/5 text-xl font-bold text-black dark:text-white cursor-text':
                letter.originalLetter !== ' ',
              'bg-primary-100 dark:bg-primary-900/30 border-primary-300 dark:border-primary-600':
                letter.isHint,
              'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-600':
                letter.isUserInput,
              'animate-pulse':
                letter.originalLetter !== ' ' && !letter.isHint && !letter.isUserInput,
            }"
          >
            {{ letter.display }}
          </div>
          <input
            id="practice-image-answer"
            ref="answerInput"
            :value="localUserAnswer"
            type="text"
            inputmode="text"
            autocomplete="off"
            autocapitalize="off"
            autocorrect="off"
            spellcheck="false"
            enterkeyhint="done"
            @input="updateLetterBoxes"
            @compositionend="updateLetterBoxes"
            @keydown.enter="submitWithEnter"
            class="practice-letter-input absolute inset-0 z-10 h-full w-full cursor-text opacity-0 text-base"
            :maxlength="maxInputLength"
          />
        </div>

        <div class="text-center text-sm text-black/50 dark:text-white/50">
          {{ t("practice.clickToType") || "Click on the boxes and start typing" }}
        </div>

        <button
          :disabled="hasAnsweredQuestion"
          @click="submitCurrentAnswer"
          class="w-full py-4 px-6 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all"
        >
          {{ t("practice.submit") }}
        </button>
      </div>

      <!-- Answer Result -->
      <div v-else class="space-y-6">
        <!-- Flashcard Mode: Show meaning and ask if correct -->
        <div v-if="session.mode === 'flashcard'">
          <div class="text-center mb-6">
            <div class="text-3xl font-bold text-primary-500 dark:text-primary-400 mb-4">
              {{ currentQuestion.meaning }}
            </div>
            <div v-if="currentQuestion.example" class="p-4 bg-black/5 dark:bg-white/5 rounded-xl">
              <p class="text-sm italic text-black/60 dark:text-white/60">
                {{ currentQuestion.example }}
              </p>
            </div>
          </div>

          <div class="text-center mb-4">
            <p class="text-lg text-black/70 dark:text-white/70 mb-4">
              {{ t("practice.didYouKnow") || "Did you know this?" }}
            </p>
            <div class="flex gap-4 justify-center">
              <button
                :disabled="hasAnsweredQuestion"
                @click="emit('flashcard-answer', true)"
                class="px-4 sm:px-8 py-3 bg-green-500 text-white font-semibold rounded-xl hover:bg-green-600 transition-all"
              >
                ✓ {{ t("practice.iKnew") || "I Knew" }}
              </button>
              <button
                :disabled="hasAnsweredQuestion"
                @click="emit('flashcard-answer', false)"
                class="px-4 sm:px-8 py-3 bg-red-500 text-white font-semibold rounded-xl hover:bg-red-600 transition-all"
              >
                ✗ {{ t("practice.iDidntKnow") || "I Didn't Know" }}
              </button>
            </div>
          </div>
        </div>

        <!-- Typing Mode: Show result -->
        <div v-else>
          <div class="text-center">
            <div
              :class="{
                'text-green-600 dark:text-green-400': session.answers.get(
                  currentQuestion.vocabularyId,
                )?.isCorrect,
                'text-red-600 dark:text-red-400': !session.answers.get(currentQuestion.vocabularyId)
                  ?.isCorrect,
              }"
              class="text-2xl font-bold mb-2"
            >
              {{
                session.answers.get(currentQuestion.vocabularyId)?.isCorrect
                  ? "✓ " + t("practice.correct")
                  : "✗ " + t("practice.incorrect")
              }}
            </div>
          </div>

          <div>
            <div class="space-y-3">
              <div>
                <span class="font-semibold text-black/70 dark:text-white/70"
                  >{{ t("practice.yourAnswer") }}:</span
                >
                <span class="ml-2 text-black dark:text-white">{{ userAnswer }}</span>
              </div>
              <div>
                <span class="font-semibold text-black/70 dark:text-white/70"
                  >{{ t("practice.correctAnswer") }}:</span
                >
                <span class="ml-2 text-black dark:text-white">{{
                  session.mode === "image_guess" ? currentQuestion.word : currentQuestion.meaning
                }}</span>
              </div>
              <div
                v-if="currentQuestion.example"
                class="pt-3 border-t border-black/20 dark:border-white/20"
              >
                <p class="text-sm italic text-black/60 dark:text-white/60">
                  {{ currentQuestion.example }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <button
          v-if="!isLastQuestion"
          @click="emit('next-question')"
          class="w-full py-4 px-6 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary-500/25 transition-all"
        >
          {{ t("practice.next") }}
        </button>
        <button
          v-else
          data-seasonal-primary
          @click="emit('restart')"
          class="w-full py-4 px-6 bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
        >
          {{ t("practice.finish") }}
        </button>
      </div>
    </div>

    <!-- Timeout Modal -->
    <TimeoutModal
      :show="showTimeoutModal"
      :correct-answer="
        session.mode === 'image_guess'
          ? currentQuestion?.word || ''
          : currentQuestion?.meaning || ''
      "
      @close="emit('back')"
      @restart="emit('restart')"
    />

    <!-- Session Summary (shown when finished) -->
    <Transition name="app-modal" appear @after-leave="finishSummary">
      <div
        v-if="isLastQuestion && showAnswer && hasAnsweredQuestion && !summaryClosing"
        class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm p-2 sm:p-4"
      >
        <div
          data-app-modal-panel class="bg-gradient-to-br from-white to-white/50 dark:from-white/5 dark:to-black border border-black/10 dark:border-white/10 rounded-3xl p-5 sm:p-8 text-center max-w-lg w-full"
        >
          <div class="text-5xl sm:text-6xl mb-4">🎉</div>
          <h2 class="text-3xl font-bold text-black dark:text-white mb-2">
            {{ t("practice.congratulations") }}
          </h2>
          <p class="text-black/60 dark:text-white/60 mb-6">
            {{ t("practice.practiceComplete") }}
          </p>
          <div class="grid grid-cols-2 gap-4 max-w-md mx-auto mb-6">
            <div data-normal-role="metric" class="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
              <div data-normal-role="ink" class="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {{ totalCorrect }}
              </div>
              <div class="text-sm text-black/60 dark:text-white/60">
                {{ t("practice.correctAnswers") }}
              </div>
            </div>
            <div data-normal-role="metric" class="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-4">
              <div data-normal-role="ink" class="text-3xl font-bold text-purple-600 dark:text-purple-400">
                {{ totalScore }}
              </div>
              <div class="text-sm text-black/60 dark:text-white/60">
                {{ t("practice.score") }}
              </div>
            </div>
          </div>
          <button
            @click="summaryClosing = true"
            class="w-full py-4 px-6 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            {{ t("practice.backToMenu") || t("practice.finish") }}
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import VocabularySynonymReview from "@/components/common/VocabularySynonymReview.vue";
import PartOfSpeechLabel from "@/components/common/PartOfSpeechLabel.vue";
import { ref, watch, computed, defineAsyncComponent, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { resolveAssetUrl } from "@/utils/assetUrl";

const TimeoutModal = defineAsyncComponent(() => import("./TimeoutModal.vue"));
const { t } = useI18n();

const props = defineProps<{
  session: any;
  currentQuestion: any;
  progress: number;
  timeLeft: number;
  showAnswer: boolean;
  userAnswer: string;
  hasAnsweredQuestion: boolean;
  isLastQuestion: boolean;
  totalCorrect: number;
  totalScore: number;
  showTimeoutModal: boolean;
}>();

const emit = defineEmits<{
  (e: "back"): void;
  (e: "show-exit-confirm"): void;
  (e: "reveal-answer"): void;
  (e: "flashcard-answer", known: boolean): void;
  (e: "submit-answer", value: string): void;
  (e: "restart"): void;
  (e: "next-question"): void;
}>();

const summaryClosing = ref(false);
watch(() => props.isLastQuestion && props.showAnswer && props.hasAnsweredQuestion,
  (visible) => { if (visible) summaryClosing.value = false; });
function finishSummary() {
  if (summaryClosing.value) emit("restart");
}

const localUserAnswer = ref(props.userAnswer);
watch(
  () => props.userAnswer,
  (v) => (localUserAnswer.value = v),
);

const answerInput = ref<HTMLInputElement | null>(null);

// Calculate max length for user input (excluding hints and spaces)
const maxInputLength = computed(() => {
  if (!props.currentQuestion?.word) return 20;

  const word = props.currentQuestion.word.toLowerCase();
  const hintPositions = getHintPositions(word);
  let count = 0;

  for (let i = 0; i < word.length; i++) {
    const char = word[i];
    if (char !== " " && !hintPositions.includes(i)) {
      count++;
    }
  }

  return count;
});

function focusDesktopAnswer() {
  // On touch devices only a real user gesture reliably opens the soft keyboard.
  // Don't steal focus or scroll the page when the next question is rendered.
  if (!props.showAnswer && window.matchMedia("(pointer: fine)").matches) {
    answerInput.value?.focus({ preventScroll: true });
  }
}

onMounted(focusDesktopAnswer);
watch(
  [() => props.currentQuestion, () => props.showAnswer],
  focusDesktopAnswer,
  { flush: "post" },
);

function submitCurrentAnswer() {
  if (props.showAnswer || props.hasAnsweredQuestion) return;
  // Read the native value as well: a mobile IME can still be composing.
  if (answerInput.value) localUserAnswer.value = answerInput.value.value;
  emit("submit-answer", props.session.mode === "image_guess"
    ? buildCompleteAnswer()
    : localUserAnswer.value);
}

function submitWithEnter(event: KeyboardEvent) {
  // Enter can mean "commit the composition", rather than submit the exercise.
  if (event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  submitCurrentAnswer();
}

// Image guess letter boxes logic
interface LetterBox {
  display: string;
  isHint: boolean;
  isUserInput: boolean;
  originalLetter: string;
}

function getLetterBoxes(): LetterBox[] {
  if (!props.currentQuestion?.word) return [];

  const word = props.currentQuestion.word.toLowerCase();
  const userInput = localUserAnswer.value.toLowerCase();
  const boxes: LetterBox[] = [];

  // Generate hint positions (max 2 letters)
  const hintPositions = getHintPositions(word);

  let userInputIndex = 0; // Separate index for userInput

  for (let i = 0; i < word.length; i++) {
    const char = word[i];

    if (char === " ") {
      // Space between words
      boxes.push({
        display: "",
        isHint: false,
        isUserInput: false,
        originalLetter: " ",
      });
    } else {
      const isHint = hintPositions.includes(i);

      if (isHint) {
        // This is a hint position, show the original character
        boxes.push({
          display: char.toUpperCase(),
          isHint: true,
          isUserInput: false,
          originalLetter: char,
        });
      } else {
        // This is a position for user input
        const userChar = userInput[userInputIndex] || "";
        const hasUserInput = userChar.length > 0 && userChar !== " ";

        boxes.push({
          display: hasUserInput ? userChar.toUpperCase() : "",
          isHint: false,
          isUserInput: hasUserInput,
          originalLetter: char,
        });

        userInputIndex++; // Only increment for non-hint positions
      }
    }
  }

  return boxes;
}

const letterBoxes = computed(getLetterBoxes);
const activeLetterIndex = computed(() => {
  const editable = letterBoxes.value
    .map((letter, index) => ({ letter, index }))
    .filter(({ letter }) => letter.originalLetter !== " " && !letter.isHint);
  return editable.find(({ letter }) => !letter.isUserInput)?.index
    ?? editable[editable.length - 1]?.index
    ?? -1;
});

function getHintPositions(word: string): number[] {
  const positions: number[] = [];
  const words = word.split(" ");
  let currentPos = 0;

  // For each word, add hint for first letter
  for (let wordIndex = 0; wordIndex < Math.min(words.length, 2); wordIndex++) {
    const currentWord = words[wordIndex] ?? "";
    if (currentWord.length > 0) {
      positions.push(currentPos); // First letter of each word (max 2 words)
    }
    currentPos += currentWord.length + 1; // +1 for space
  }

  return positions;
}

function updateLetterBoxes(event: Event) {
  // Vue's v-model intentionally waits until compositionend. The visual
  // letter grid needs to reflect every native input event, including IME
  // updates, without blurring or refocusing the mobile keyboard.
  localUserAnswer.value = (event.target as HTMLInputElement).value;
}

// Build complete answer for image_guess mode by combining hints and user input
function buildCompleteAnswer(): string {
  if (props.session.mode !== "image_guess" || !props.currentQuestion?.word) {
    return localUserAnswer.value;
  }

  const word = props.currentQuestion.word.toLowerCase();
  const userInput = localUserAnswer.value.toLowerCase();
  const hintPositions = getHintPositions(word);
  let result = "";
  let userInputIndex = 0;

  for (let i = 0; i < word.length; i++) {
    const char = word[i];

    if (char === " ") {
      result += " ";
    } else if (hintPositions.includes(i)) {
      // This position is a hint, use original character
      result += char;
    } else {
      // This position should be filled by user
      result += userInput[userInputIndex] || "";
      userInputIndex++;
    }
  }

  return result;
}
</script>

<style scoped>
/* The native input remains focusable for the mobile keyboard, but must not
   draw an outline or tap highlight around the entire group of letter boxes. */
.practice-letter-grid,
.practice-letter-input {
  -webkit-tap-highlight-color: transparent;
}
.practice-letter-input:focus {
  outline: none !important;
  box-shadow: none !important;
}
/* Indicate focus using only the existing border of the next editable box. */
.practice-letter-grid:focus-within > [data-practice-next="true"] {
  border-color: var(--normal-focus, var(--seasonal-accent, currentColor));
}
</style>
