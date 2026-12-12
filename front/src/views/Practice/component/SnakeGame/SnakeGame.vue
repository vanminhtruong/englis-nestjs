<template>
  <div class="snake-container">
    <!-- Game Header -->
    <div class="game-header">
      <button @click="$emit('back')" class="back-button">
        <svg
          class="back-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        Back
      </button>

      <div v-if="gameState.isStarted" class="stat-item target snake-current-word" aria-live="polite">
        <span class="stat-icon" aria-hidden="true">🎯</span>
        <div class="snake-word-content">
          <span class="stat-value">{{ currentWord?.word || "…" }}</span>
          <span v-if="currentWord?.pronunciation" class="snake-pronunciation">{{ currentWord.pronunciation }}</span>
        </div>
      </div>
      <div class="game-stats">
        <div class="stat-item score">
          <span class="stat-icon">🏆</span>
          <span class="stat-value">{{ score }}</span>
        </div>
      </div>
    </div>

    <!-- Game Container -->
    <div
      ref="boardRef"
      class="snake-board relative group rounded-2xl overflow-hidden shadow-2xl border transition-colors duration-300"
      :class="isDarkMode ? 'border-white/10' : 'border-black/10'"
    >
      <canvas
        ref="canvasRef"
        :width="config.canvasWidth"
        :height="config.canvasHeight"
        class="snake-canvas block w-full h-auto max-w-full cursor-none touch-none" @touchstart.passive="onTouchStart" @touchend="onTouchEnd"
      ></canvas>

      <!-- Start Overlay -->
      <div
        v-if="!gameState.isStarted"
        class="snake-start-overlay absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-10"
      >
        <div class="relative mb-4 sm:mb-8 group">
          <div
            class="snake-start-glow absolute -inset-1 bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"
          ></div>
          <h3 class="relative text-3xl sm:text-6xl font-black text-white tracking-tighter drop-shadow-2xl">
            SNAKE GAME
          </h3>
        </div>

        <p class="text-gray-300 mb-5 sm:mb-8 px-4 text-center text-base sm:text-lg font-light tracking-wide">
          Use <span class="snake-key-hint font-bold text-emerald-400">Arrow Keys</span> to control the snake
        </p>

        <button
          data-seasonal-primary
          @click="startGame"
          class="snake-start-button relative px-4 sm:px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg hover:shadow-emerald-500/50 transform hover:scale-105 transition-all duration-200 overflow-hidden group"
        >
          <span class="relative z-10 flex items-center gap-2">
            <span>START GAME</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-5 w-5 group-hover:translate-x-1 transition-transform"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
              />
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </span>
          <div
            class="absolute inset-0 h-full w-full scale-0 rounded-2xl transition-all duration-300 group-hover:scale-100 group-hover:bg-emerald-500/30"
          ></div>
        </button>
      </div>

    </div>

    <!-- Controls Hint -->
    <div class="mt-3 sm:mt-6 hidden md:flex gap-4 text-sm text-gray-500">
      <div class="flex items-center gap-2">
        <kbd class="px-2 py-1 bg-white/10 rounded-md font-mono text-white">↑</kbd>
        <kbd class="px-2 py-1 bg-white/10 rounded-md font-mono text-white">↓</kbd>
        <kbd class="px-2 py-1 bg-white/10 rounded-md font-mono text-white">←</kbd>
        <kbd class="px-2 py-1 bg-white/10 rounded-md font-mono text-white">→</kbd>
        <span>to Move</span>
      </div>
    </div>

    <!-- Touch D-pad (phones/tablets) -->
    <div v-if="gameState.isStarted" class="dpad md:hidden" aria-label="Direction controls">
      <button type="button" class="dpad-btn dpad-up" aria-label="Up" @touchstart.prevent="press('ArrowUp')" @click="press('ArrowUp')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 15 12 9 18 15"></polyline></svg>
      </button>
      <button type="button" class="dpad-btn dpad-left" aria-label="Left" @touchstart.prevent="press('ArrowLeft')" @click="press('ArrowLeft')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 6 9 12 15 18"></polyline></svg>
      </button>
      <button type="button" class="dpad-btn dpad-right" aria-label="Right" @touchstart.prevent="press('ArrowRight')" @click="press('ArrowRight')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"></polyline></svg>
      </button>
      <button type="button" class="dpad-btn dpad-down" aria-label="Down" @touchstart.prevent="press('ArrowDown')" @click="press('ArrowDown')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
      </button>
    </div>  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, reactive, watch, nextTick } from "vue";
import { GameEngine } from "./engine/GameEngine";
import { gamePalette } from "../seasonalGameTheme";
import "../seasonal-game.css";
import type { GameConfig, Vocabulary } from "./types";

const props = defineProps<{
  questions: any[];
  paused?: boolean;
}>();

const emit = defineEmits(["back", "complete"]);

const canvasRef = ref<HTMLCanvasElement | null>(null);
const boardRef = ref<HTMLDivElement | null>(null);
const engine = ref<GameEngine | null>(null);
const score = ref(0);
const currentWord = ref<Vocabulary | null>(null);

const gameState = reactive({
  isStarted: false,
  isGameOver: false,
});

const isDarkMode = ref(document.documentElement.classList.contains("dark"));

const config: GameConfig = reactive({
  gridSize: 20,
  speed: 10,
  canvasWidth: 800,
  canvasHeight: 600,
  colors: {
    snakeHead: "#10B981", // emerald-500
    snakeBody: "#34D399", // emerald-400
    foodCorrect: "#3B82F6", // blue-500
    foodIncorrect: "#EF4444", // red-500
    text: "#FFFFFF",
    background: "#09090b", // zinc-950
    grid: "#27272a", // zinc-800
  },
});

let observer: MutationObserver | null = null;
let boardObserver: ResizeObserver | null = null;

// Resize the logical grid before a round, not while the snake is moving.
// Canvas pixels and collision coordinates share the same whole-cell geometry.
function sizeBoard(beforeStart = false) {
  if ((gameState.isStarted && !beforeStart) || !boardRef.value) return;
  const cell = config.gridSize;
  const width = Math.max(10 * cell, Math.floor(boardRef.value.clientWidth / cell) * cell);
  const mobile = window.innerWidth < 768;
  const inModal = boardRef.value.closest('.practice-game-modal');
  // Reserve space for the modal title, word/score header and touch controls.
  const availableHeight = inModal ? window.innerHeight - (mobile ? 258 : 174) : window.innerHeight * (mobile ? 0.64 : 0.76);
  const fitMobile = mobile && inModal?.classList.contains('snake-fit');
  // The flex board is the actual remaining space after controls and header.
  const desiredHeight = fitMobile
    ? Math.max(6 * cell, boardRef.value.clientHeight)
    : Math.max(240, Math.min(760, availableHeight));
  const height = Math.floor(desiredHeight / cell) * cell;
  if (width === config.canvasWidth && height === config.canvasHeight) return;
  if (engine.value) engine.value.resizeBoard(width, height);
  else {
    config.canvasWidth = width;
    config.canvasHeight = height;
  }
}

function onResize() { sizeBoard(); }

function updateThemeColors() {
  const dark = document.documentElement.classList.contains("dark");
  isDarkMode.value = dark;
  config.palette = gamePalette(canvasRef.value);
  const palette = config.palette;
  if (palette?.length === 4) {
    config.colors = { snakeHead: palette[1]!, snakeBody: palette[3]!,
      foodCorrect: palette[2]!, foodIncorrect: '#DC2626', text: dark ? '#fff' : '#18181b',
      background: 'transparent', grid: palette[0]! };
    return;
  }

  if (dark) {
    config.colors = {
      snakeHead: "#10B981",
      snakeBody: "#34D399",
      foodCorrect: "#3B82F6",
      foodIncorrect: "#EF4444",
      text: "#FFFFFF",
      background: "transparent",
      grid: "#27272a",
    };
  } else {
    config.colors = {
      snakeHead: "#059669",
      snakeBody: "#10B981",
      foodCorrect: "#2563EB",
      foodIncorrect: "#DC2626",
      text: "#1F2937", // gray-800
      background: "transparent",
      grid: "#e2e8f0", // slate-200
    };
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);

  // Initial theme and responsive board setup.
  updateThemeColors();
  sizeBoard();
  boardObserver = new ResizeObserver(() => sizeBoard());
  if (boardRef.value) boardObserver.observe(boardRef.value);
  window.addEventListener("resize", onResize);

  // Observe theme changes
  observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === "attributes") {
        updateThemeColors();
      }
    });
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-seasonal-tone", "data-seasonal-event"],
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ["data-seasonal-event", "data-seasonal-tone", "style"] });

  if (canvasRef.value) {
    const vocabularies: Vocabulary[] = props.questions.map((q) => ({
      vocabularyId: q.vocabularyId,
      word: q.word,
      meaning: q.meaning,
      pronunciation: q.pronunciation,
      image: q.image,
    }));

    engine.value = new GameEngine(canvasRef.value, config, vocabularies, {
      onGameOver: (results) => {
        gameState.isGameOver = true;
        gameState.isStarted = false;
        emit("complete", results);
      },
      onScoreUpdate: (newScore) => {
        score.value = newScore;
      },
      onWordChange: (word) => {
        currentWord.value = word;
      },
    });
  }
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  window.removeEventListener("resize", onResize);
  boardObserver?.disconnect();
  if (engine.value) {
    engine.value.stop();
  }
  if (observer) {
    observer.disconnect();
  }
});

watch(() => props.paused, paused => engine.value?.setPaused(!!paused), { flush: 'sync' });

function handleKeydown(e: KeyboardEvent) {
  if (!gameState.isStarted || props.paused) return;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    if (engine.value) {
      engine.value.handleInput(e.key);
    }
  }
}

function press(key: string) {
  if (!gameState.isStarted || props.paused || !engine.value) return;
  engine.value.handleInput(key);
}

let touchStartX = 0;
let touchStartY = 0;

function onTouchStart(e: TouchEvent) {
  const touch = e.touches[0];
  if (!touch) return;
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
}

function onTouchEnd(e: TouchEvent) {
  const touch = e.changedTouches[0];
  if (!touch || !gameState.isStarted) return;
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    press(dx > 0 ? "ArrowRight" : "ArrowLeft");
  } else {
    press(dy > 0 ? "ArrowDown" : "ArrowUp");
  }
}

async function startGame() {
  if (gameState.isStarted || props.paused || !engine.value) return;
  const game = engine.value;
  gameState.isStarted = true;
  gameState.isGameOver = false;
  // Render the controls before measuring the available board height.
  await nextTick();
  if (!canvasRef.value?.isConnected) return;
  sizeBoard(true);
  game.start();
  if (props.paused) game.setPaused(true);
}
</script>

<style scoped>
.snake-container {
  position: relative;
  width: 100%;
  min-height: 0;
  height: auto;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #f8fafc 100%);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border-radius: 1rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  padding: 0.75rem;
  gap: 0.65rem;
}
.snake-board { flex: none; width: 100%; min-width: 0; }
.snake-canvas { display: block; width: 100%; height: auto; max-height: none; }
.snake-current-word { min-width: 0; flex: 1; justify-content: center; border-radius: 0.85rem; text-align: center; }
.snake-word-content { display: flex; flex-direction: column; min-width: 0; gap: 2px; overflow-wrap: anywhere; }
.snake-pronunciation { font-size: 0.75rem; font-family: var(--app-font-ipa); opacity: 0.8; }
.game-stats { flex: none; }
.game-header .back-button { flex: none; }
@media (min-width: 768px) {
  .snake-container .dpad { display: none; }
}

:deep(.dark) .snake-container,
.dark .snake-container {
  background: linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #0f0f23 100%);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}

.game-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0;
  gap: 0.65rem;
  background: rgba(255, 255, 255, 0.5);
  backdrop-filter: blur(10px);
  padding: 0.65rem;
  border-radius: 1rem;
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.dark .game-header {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.back-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1rem;
  background: rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 0.75rem;
  color: #334155;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.3s ease;
}

.dark .back-button {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
}

.back-button:hover {
  background: rgba(0, 0, 0, 0.1);
  transform: translateX(-3px);
}

.dark .back-button:hover {
  background: rgba(255, 255, 255, 0.2);
}

.back-icon {
  width: 18px;
  height: 18px;
}

.game-stats {
  display: flex;
  gap: 1.5rem;
  align-items: center;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 2rem;
  font-weight: 600;
  color: #334155;
}

.dark .stat-item {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.stat-item.score {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
}

.stat-item.target {
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.2);
  color: #2563eb;
}

.dark .stat-item.target {
  background: rgba(59, 130, 246, 0.2);
  border: 1px solid rgba(59, 130, 246, 0.3);
  color: #60a5fa;
}

.stat-icon {
  font-size: 1.2rem;
}

.stat-value {
  font-size: 1.1rem;
  font-weight: 700;
}

.dpad {
  display: grid;
  grid-template-columns: repeat(3, 56px);
  grid-template-rows: repeat(3, 56px);
  gap: 6px;
  justify-content: center;
  margin: 0.75rem auto 0;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}
.dpad-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.9rem;
  background: rgba(16, 185, 129, 0.18);
  border: 1px solid rgba(16, 185, 129, 0.4);
  color: #059669;
}
.dpad-btn:active { background: rgba(16, 185, 129, 0.45); }
.dark .dpad-btn { color: #34d399; }
.dpad-btn svg { width: 26px; height: 26px; }
.dpad-up { grid-column: 2; grid-row: 1; }
.dpad-left { grid-column: 1; grid-row: 2; }
.dpad-right { grid-column: 3; grid-row: 2; }
.dpad-down { grid-column: 2; grid-row: 3; }

@media (max-width: 767px) {
  .snake-container {
    height: auto;
    min-height: 0;
    padding: 0.75rem;
    border-radius: 0.75rem;
    overflow: visible;
  }
  .game-header {
    flex-wrap: wrap;
    gap: 0.5rem;
    padding: 0.6rem;
    margin-bottom: 0;
  }
  .snake-current-word { order: 3; flex: 0 0 100%; }
  .snake-container { padding: 0.4rem; gap: 0.5rem; }
  .dpad { grid-template-columns: repeat(3, 44px); grid-template-rows: repeat(3, 44px); gap: 4px; margin-top: 0; }

  .snake-fit .snake-container { gap: 5px; padding: 5px; touch-action: pan-y; }
  .snake-fit .game-header { flex: none; gap: 4px; padding: 5px; }
  .snake-fit .snake-current-word { padding-block: 4px; border-radius: 10px; min-height: 45px; }
  .snake-fit .snake-board {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 12px;
    touch-action: none;
  }
  .snake-fit .snake-canvas {
    width: 100%; height: 100%; min-height: 0; object-fit: contain;
    touch-action: none;
  }
  .snake-fit .dpad { flex: none; margin: 0 auto; touch-action: none; }
  .snake-fit .dpad-btn { touch-action: none; }
  .snake-fit .snake-start-overlay { padding: 6px; }
  .snake-fit .snake-start-overlay > div:first-child { margin-bottom: 8px; }
  .snake-fit .snake-start-overlay p { margin-bottom: 8px; font-size: 0.875rem; }
  .snake-fit .snake-start-button { padding-block: 10px; }
  .back-button { padding: 0.4rem 0.7rem; font-size: 0.8rem; }
  .game-stats { gap: 0.4rem; flex: 1 1 auto; min-width: 0; justify-content: flex-end; flex-wrap: wrap; }
  .stat-item { padding: 0.3rem 0.65rem; min-width: 0; max-width: 100%; }
  .stat-icon { font-size: 1rem; }
  .stat-value { font-size: 0.95rem; overflow-wrap: anywhere; }
}

@media (max-width: 359px) {
  .dpad { grid-template-columns: repeat(3, 42px); grid-template-rows: repeat(3, 42px); }
}
/* Short phone viewports retain four full-size touch buttons, in one row,
   leaving more vertical space for the board rather than hiding controls. */
@media (max-width: 767px) and (max-height: 620px) {
  .snake-fit .dpad { grid-template-columns: repeat(4, 44px); grid-template-rows: 44px; gap: 6px; }
  .snake-fit .dpad-left { grid-area: 1 / 1; }
  .snake-fit .dpad-up { grid-area: 1 / 2; }
  .snake-fit .dpad-down { grid-area: 1 / 3; }
  .snake-fit .dpad-right { grid-area: 1 / 4; }
}
</style>
