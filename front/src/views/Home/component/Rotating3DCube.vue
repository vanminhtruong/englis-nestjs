<template>
  <div
    class="cube-container"
    :style="containerStyle"
    @contextmenu.prevent
    @mousedown="handleMouseDown"
    @touchstart="handleTouchStart"
  >
    <div class="cube-wrapper">
      <div
        ref="cubeRef"
        class="cube"
        :class="{
          'reduce-motion': prefersReducedMotion,
          'is-dragging': isDragging,
        }"
        :style="cubeStyle"
      >
        <div v-for="{ face, icon } in cubeFaces" :key="face" class="cube-face" :class="face">
          <div class="face-content">
            <span
              v-if="icon"
              class="cube-seasonal-icon"
              :class="{ 'fi fi-vn': icon === vietnamFlagIcon }"
              aria-hidden="true"
            >{{ icon === vietnamFlagIcon ? "" : icon }}</span>
            <svg
              v-else-if="face === 'front'"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
            <svg
              v-else-if="face === 'back'"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
            <svg
              v-else-if="face === 'right'"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            >
              <path
                d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
              />
            </svg>
            <svg
              v-else-if="face === 'left'"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            >
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path
                d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
              />
            </svg>
            <svg
              v-else-if="face === 'top'"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            >
              <polygon
                points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
              />
            </svg>
            <svg
              v-else
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>
      </div>

      <!-- Shadow -->
      <div class="cube-shadow"></div>
    </div>

    <!-- Glow effect -->
    <div class="cube-glow"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import type { SeasonalEvent } from "../../../utils/seasonalCalendar";
import { seasonalDecor } from "../../../utils/seasonalDecor";

const props = withDefaults(
  defineProps<{
    size?: number;
    seasonalEventId?: SeasonalEvent["id"];
  }>(),
  {
    size: 120,
  }
);

const faceNames = ["front", "back", "right", "left", "top", "bottom"] as const;
const vietnamFlagIcon = seasonalDecor.nationalDay.motifs[0];

const cubeFaces = computed(() => {
  const eventId = props.seasonalEventId;
  const motifs = eventId ? seasonalDecor[eventId].motifs : undefined;
  return faceNames.map((face, index) => ({ face, icon: motifs?.[index] }));
});

const prefersReducedMotion = ref(false);
const cubeRef = ref<HTMLElement | null>(null);

// Drag rotation state
const isDragging = ref(false);
const rotationX = ref(-20);
const rotationY = ref(0);
const lastMouseX = ref(0);
const lastMouseY = ref(0);
const autoRotateOffset = ref(0);
let animationPausedAt = 0;

const containerStyle = computed(() => ({
  "--cube-size": `${props.size}px`,
}));

const cubeStyle = computed(() => {
  if (isDragging.value) {
    return {
      transform: `rotateX(${rotationX.value}deg) rotateY(${rotationY.value}deg)`,
      animationPlayState: "paused",
    };
  }
  return {
    "--rotation-offset": `${autoRotateOffset.value}deg`,
  };
});

// Mouse handlers
function handleMouseDown(e: MouseEvent) {
  // Respond to left-click (button 0) or right-click (button 2)
  if (e.button !== 0 && e.button !== 2) return;

  e.preventDefault();
  e.stopPropagation();
  startDragging(e.clientX, e.clientY);

  window.addEventListener("mousemove", handleMouseMove);
  window.addEventListener("mouseup", handleMouseUp);
}

function handleMouseMove(e: MouseEvent) {
  if (!isDragging.value) return;

  const deltaX = e.clientX - lastMouseX.value;
  const deltaY = e.clientY - lastMouseY.value;

  // Update rotation based on mouse movement
  rotationY.value += deltaX * 0.5;
  rotationX.value -= deltaY * 0.5;

  // Clamp X rotation to prevent flipping
  rotationX.value = Math.max(-60, Math.min(60, rotationX.value));

  lastMouseX.value = e.clientX;
  lastMouseY.value = e.clientY;
}

function handleMouseUp() {
  stopDragging();
  window.removeEventListener("mousemove", handleMouseMove);
  window.removeEventListener("mouseup", handleMouseUp);
}

// Touch handlers for mobile
function handleTouchStart(e: TouchEvent) {
  if (e.touches.length !== 2) return; // Two finger touch

  e.preventDefault();
  const touch = e.touches[0];
  if (!touch) return;
  startDragging(touch.clientX, touch.clientY);

  window.addEventListener("touchmove", handleTouchMove, { passive: false });
  window.addEventListener("touchend", handleTouchEnd);
}

function handleTouchMove(e: TouchEvent) {
  if (!isDragging.value || e.touches.length < 1) return;
  e.preventDefault();

  const touch = e.touches[0];
  if (!touch) return;
  const deltaX = touch.clientX - lastMouseX.value;
  const deltaY = touch.clientY - lastMouseY.value;

  rotationY.value += deltaX * 0.5;
  rotationX.value -= deltaY * 0.5;
  rotationX.value = Math.max(-60, Math.min(60, rotationX.value));

  lastMouseX.value = touch.clientX;
  lastMouseY.value = touch.clientY;
}

function handleTouchEnd() {
  stopDragging();
  window.removeEventListener("touchmove", handleTouchMove);
  window.removeEventListener("touchend", handleTouchEnd);
}

// Common drag functions
function startDragging(x: number, y: number) {
  isDragging.value = true;
  lastMouseX.value = x;
  lastMouseY.value = y;

  // Calculate current rotation from animation
  if (cubeRef.value) {
    const computedStyle = getComputedStyle(cubeRef.value);
    const transform = computedStyle.transform;
    if (transform && transform !== "none") {
      // Extract rotation from transform matrix (approximate)
      const matrix = new DOMMatrix(transform);
      rotationY.value = Math.atan2(matrix.m13, matrix.m33) * (180 / Math.PI);
      // Keep X rotation relatively stable
      rotationX.value = -20;
    }
  }
  animationPausedAt = Date.now();
}

function stopDragging() {
  if (!isDragging.value) return;

  // Calculate offset so animation continues from current position
  autoRotateOffset.value = rotationY.value;
  isDragging.value = false;
}

onMounted(() => {
  // Check for reduced motion preference
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  prefersReducedMotion.value = mediaQuery.matches;

  const handleChange = (e: MediaQueryListEvent) => {
    prefersReducedMotion.value = e.matches;
  };

  mediaQuery.addEventListener("change", handleChange);

  onUnmounted(() => {
    mediaQuery.removeEventListener("change", handleChange);
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("mouseup", handleMouseUp);
    window.removeEventListener("touchmove", handleTouchMove);
    window.removeEventListener("touchend", handleTouchEnd);
  });
});
</script>

<style scoped>
.cube-container {
  --cube-size: 120px;
  position: relative;
  width: var(--cube-size);
  height: var(--cube-size);
  perspective: 600px;
  perspective-origin: 50% 50%;
}

.cube-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
}

.cube {
  position: absolute;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  animation: rotateCube 12s linear infinite;
  animation-delay: calc(var(--rotation-offset, 0deg) / 30 * -1s);
  will-change: transform;
  cursor: grab;
}

.cube.reduce-motion {
  animation: rotateCubeSlow 30s linear infinite;
}

.cube.is-dragging {
  animation: none !important;
  cursor: grabbing;
}

@keyframes rotateCube {
  0% {
    transform: rotateX(-20deg) rotateY(0deg);
  }
  100% {
    transform: rotateX(-20deg) rotateY(360deg);
  }
}

@keyframes rotateCubeSlow {
  0% {
    transform: rotateX(-20deg) rotateY(0deg);
  }
  100% {
    transform: rotateX(-20deg) rotateY(360deg);
  }
}

.cube-face {
  position: absolute;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  backface-visibility: visible;
  border: 1px solid rgba(139, 92, 246, 0.3);
}

.face-content {
  width: 50%;
  height: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.face-content svg {
  width: 100%;
  height: 100%;
  opacity: 0.9;
}

.cube-seasonal-icon {
  font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
  font-size: calc(var(--cube-size) * 0.375);
  line-height: 1;
  user-select: none;
}

/* Face gradients */
.cube-face.front {
  background: linear-gradient(
    135deg,
    rgba(99, 102, 241, 0.4) 0%,
    rgba(139, 92, 246, 0.6) 100%
  );
  transform: translateZ(calc(var(--cube-size) / 2));
  color: rgba(255, 255, 255, 0.9);
}

.cube-face.back {
  background: linear-gradient(
    135deg,
    rgba(139, 92, 246, 0.4) 0%,
    rgba(168, 85, 247, 0.6) 100%
  );
  transform: translateZ(calc(var(--cube-size) / -2)) rotateY(180deg);
  color: rgba(255, 255, 255, 0.9);
}

.cube-face.right {
  background: linear-gradient(
    135deg,
    rgba(124, 58, 237, 0.4) 0%,
    rgba(99, 102, 241, 0.6) 100%
  );
  transform: rotateY(90deg) translateZ(calc(var(--cube-size) / 2));
  color: rgba(255, 255, 255, 0.9);
}

.cube-face.left {
  background: linear-gradient(
    135deg,
    rgba(168, 85, 247, 0.4) 0%,
    rgba(124, 58, 237, 0.6) 100%
  );
  transform: rotateY(-90deg) translateZ(calc(var(--cube-size) / 2));
  color: rgba(255, 255, 255, 0.9);
}

.cube-face.top {
  background: linear-gradient(
    135deg,
    rgba(79, 70, 229, 0.5) 0%,
    rgba(99, 102, 241, 0.7) 100%
  );
  transform: rotateX(90deg) translateZ(calc(var(--cube-size) / 2));
  color: rgba(255, 255, 255, 0.95);
}

.cube-face.bottom {
  background: linear-gradient(
    135deg,
    rgba(139, 92, 246, 0.3) 0%,
    rgba(168, 85, 247, 0.4) 100%
  );
  transform: rotateX(-90deg) translateZ(calc(var(--cube-size) / 2));
  color: rgba(255, 255, 255, 0.8);
}

/* Normal dark mode: keep all six planes, perspective, drag and rotation.
   Use the shared glass colors with directional shading, never a separate
   rainbow palette. Light mode uses the original accent families separately. */
:global(html.dark body[data-normal-theme] .cube-container) {
  --cube-lit: var(--normal-menu);
  --cube-base: var(--normal-raised);
  --cube-depth: rgb(var(--app-primary-200));
  --cube-reflection: var(--normal-field);
  --cube-edge: var(--normal-line-strong);
  --cube-ink: var(--normal-ink);
}
:global(html.dark body[data-normal-theme] .cube-container) {
  --cube-lit: var(--normal-subtle);
  --cube-depth: var(--normal-surface);
  --cube-reflection: rgb(var(--app-primary-700));
}
:global(html.dark body[data-normal-theme] .cube-container .cube-face) {
  color: var(--cube-ink);
  border-color: var(--cube-edge);
  box-shadow: inset 0 0 0 1px var(--normal-line);
}
:global(html.dark body[data-normal-theme] .cube-face.front),
:global(html.dark body[data-normal-theme] .cube-face.back) {
  background: linear-gradient(135deg, var(--cube-lit), var(--cube-base));
}
:global(html.dark body[data-normal-theme] .cube-face.right),
:global(html.dark body[data-normal-theme] .cube-face.left) {
  background: linear-gradient(135deg, var(--cube-base), var(--cube-depth));
}
:global(html.dark body[data-normal-theme] .cube-face.top) {
  background: linear-gradient(135deg, var(--cube-reflection), var(--cube-lit));
}
:global(html.dark body[data-normal-theme] .cube-face.bottom) {
  background: linear-gradient(135deg, var(--cube-depth), var(--cube-base));
}
:global(html.dark body[data-normal-theme] .cube-shadow) {
  background: radial-gradient(ellipse at center, var(--normal-decor-glow), transparent 70%);
}
:global(html.dark body[data-normal-theme] .cube-glow) {
  background: radial-gradient(ellipse at center, var(--normal-decor-glow), transparent 60%);
}

/* Light mode: reuse the original blue/cyan, pink, amber and emerald
   accent families, with dense pale faces so glyphs remain readable. */
:global(html:not(.dark) body[data-normal-theme] .cube-container .cube-face) {
  color: var(--normal-ink);
  border-color: var(--normal-line-strong);
  box-shadow: inset 0 0 0 1px var(--normal-line);
}
:global(html:not(.dark) body[data-normal-theme] .cube-face.front) {
  background: linear-gradient(135deg, rgb(var(--app-primary-100)), #cffafe);
}
:global(html:not(.dark) body[data-normal-theme] .cube-face.back) {
  background: linear-gradient(135deg, #fce7f3, #ffe4e6);
}
:global(html:not(.dark) body[data-normal-theme] .cube-face.right) {
  background: linear-gradient(135deg, #d1fae5, #dcfce7);
}
:global(html:not(.dark) body[data-normal-theme] .cube-face.left) {
  background: linear-gradient(135deg, #ffedd5, #fef3c7);
}
:global(html:not(.dark) body[data-normal-theme] .cube-face.top) {
  background: linear-gradient(135deg, #e0f2fe, rgb(var(--app-primary-200)));
}
:global(html:not(.dark) body[data-normal-theme] .cube-face.bottom) {
  background: linear-gradient(135deg, rgb(var(--app-secondary-100)), #fce7f3);
}
:global(html:not(.dark) body[data-normal-theme] .cube-shadow) {
  background: radial-gradient(ellipse at center, var(--normal-decor-glow), transparent 70%);
}
:global(html:not(.dark) body[data-normal-theme] .cube-glow) {
  background: radial-gradient(ellipse at center, var(--normal-decor-glow), transparent 60%);
}

/* Shadow */
.cube-shadow {
  position: absolute;
  bottom: -30%;
  left: 50%;
  transform: translateX(-50%) rotateX(90deg);
  width: 80%;
  height: 80%;
  background: radial-gradient(
    ellipse at center,
    rgba(139, 92, 246, 0.3) 0%,
    transparent 70%
  );
  filter: blur(15px);
  animation: shadowPulse 3s ease-in-out infinite;
}

@keyframes shadowPulse {
  0%,
  100% {
    opacity: 0.5;
    transform: translateX(-50%) rotateX(90deg) scale(1);
  }
  50% {
    opacity: 0.8;
    transform: translateX(-50%) rotateX(90deg) scale(1.1);
  }
}

/* Glow effect */
.cube-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 150%;
  height: 150%;
  background: radial-gradient(
    ellipse at center,
    rgba(139, 92, 246, 0.15) 0%,
    transparent 60%
  );
  pointer-events: none;
  animation: glowPulse 4s ease-in-out infinite;
}

@keyframes glowPulse {
  0%,
  100% {
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(1);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.15);
  }
}

/* Reduced motion - less animations */
@media (prefers-reduced-motion: reduce) {
  .cube {
    animation-duration: 30s;
  }

  .cube-shadow {
    animation: none;
    opacity: 0.5;
  }

  .cube-glow {
    animation: none;
    opacity: 0.6;
  }
}

/* Performance optimization for low-end devices */
@media (max-width: 768px) {
  .cube {
    animation-duration: 16s;
  }

  .cube-face {
    border-radius: 8px;
  }

  .cube-shadow {
    display: none;
  }
}
</style>
