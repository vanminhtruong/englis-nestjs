<template>
  <div
    class="advanced-filters hud-filter-theme"
    :class="{ 'advanced-filters--expanded': isExpanded }"
  >
    <!-- Toggle Button -->
    <HudFilterToggle :expanded="isExpanded" :controls="contentId" :label="labels.advancedFilters" :count="activeFilterCount" @toggle="toggleExpanded" />

    <!-- Expandable Content -->
    <Transition
      :css="!compositedMotion"
      enter-active-class="filters-content--enter-active"
      enter-from-class="filters-content--enter-from"
      enter-to-class="filters-content--enter-to"
      leave-active-class="filters-content--leave-active"
      leave-from-class="filters-content--leave-from"
      leave-to-class="filters-content--leave-to"
    >
      <div v-show="isExpanded || floatingDisclosure" ref="disclosure" :id="contentId" class="filters-disclosure"
        :class="{ 'filters-disclosure--floating': floatingDisclosure, 'filters-disclosure--composited': compositedMotion }" :inert="!isExpanded">
        <div class="filters-disclosure__clip">
          <div v-if="hasExpanded" class="filters-content hud-filter-panel">
            <div class="filter-hud-panel-art" aria-hidden="true"><HudFilterArtwork /></div>
        <!-- Difficulty Filter - Full Width -->
        <div class="filter-group filter-group--difficulty">
          <div class="filter-group__header">
            <div class="filter-group__icon filter-group__icon--difficulty">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <polygon
                  points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
                />
              </svg>
            </div>
            <span class="filter-group__title">{{ labels.difficulty }}</span>
          </div>
          <div class="difficulty-chips">
            <button
              v-for="option in difficultyOptions"
              :key="option.value"
              type="button"
              class="difficulty-chip"
              :aria-pressed="currentDifficulty === option.value"
              :class="[
                `difficulty-chip--${option.value}`,
                {
                  'difficulty-chip--active': currentDifficulty === option.value,
                },
              ]"
              @click="emit('set-difficulty', option.value)"
            >
              <span class="chip-icon">{{ getChipIcon(option.value) }}</span>
              <span class="chip-label">{{ option.label }}</span>
              <span class="chip-glow"></span>
            </button>
          </div>
        </div>

        <div class="filters-grid">
          <ModalSelect class="sm:col-span-2" data-vocabulary-pos-filter quick-feedback :disabled="!isExpanded" :model-value="currentPos" :label="t('vocabulary.partOfSpeech')" :options="posOptions" @update:model-value="emit('update:pos', $event as PartOfSpeech | 'all')" />
          <ModalSelect data-vocabulary-category-filter multiple searchable compact-selection window-options quick-feedback
            :model-value="selectedCategories" :options="categoryOptions" :disabled="!isExpanded"
            :label="labels.categories" :placeholder="categories.length ? labels.chooseCategories : labels.noCategories"
            :search-placeholder="labels.searchCategories" :no-matches-label="labels.noMatchingOptions"
            :selected-only-label="labels.selectedOnly" :clear-label="labels.clear"
            :selection-summary="labels.categorySelectionSummary"
            @update:model-value="updateCategories" />
          <ModalSelect data-vocabulary-tag-filter multiple searchable compact-selection window-options quick-feedback
            :model-value="selectedTags" :options="tagOptions" :disabled="!isExpanded"
            :label="labels.tags" :placeholder="availableTags.length ? labels.chooseTags : labels.noTags"
            :search-placeholder="labels.searchTags" :no-matches-label="labels.noMatchingOptions"
            :selected-only-label="labels.selectedOnly" :clear-label="labels.clear"
            :selection-summary="labels.tagSelectionSummary"
            @update:model-value="updateTags" />
        </div>

        <div v-if="hasActiveFilters" class="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 dark:border-white/10">
          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-xs text-black/60 dark:text-white/60" aria-live="polite">
            <span class="font-semibold">{{ labels.activeFilters }}:</span>
            <span v-if="selectedCategories.length" class="rounded-md bg-primary-500/10 px-2 py-1 font-medium text-primary-700 dark:text-primary-300">{{ labels.categories }}: {{ selectedCategories.length }}</span>
            <span v-if="selectedTags.length" class="rounded-md bg-primary-500/10 px-2 py-1 font-medium text-primary-700 dark:text-primary-300">{{ labels.tags }}: {{ selectedTags.length }}</span>
            <span v-if="currentPos !== 'all'" class="rounded-md bg-primary-500/10 px-2 py-1 font-medium text-primary-700 dark:text-primary-300">{{ t('vocabulary.pos_' + currentPos) }}</span>
            <span v-if="currentDifficulty !== 'all'" class="rounded-md bg-black/5 px-2 py-1 font-medium dark:bg-white/10">{{ labels[currentDifficulty] }}</span>
          </div>
          <button type="button" data-vocabulary-clear-filters class="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" @click="clearAllFilters">{{ labels.clearAll }}</button>
        </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onBeforeUnmount, useId, watch } from "vue";
import { useI18n } from 'vue-i18n';
import { partOfSpeechOptions, type PartOfSpeech } from '../utils/partOfSpeech';
const { t } = useI18n();
const posOptions = computed(() => [{ value: 'all', label: t('vocabulary.all') }, ...partOfSpeechOptions(t)]);
import ModalSelect from "../../../components/common/ModalSelect.vue";
import HudFilterToggle from "../../../components/common/HudFilterToggle.vue";
import HudFilterArtwork from "../../../components/common/HudFilterArtwork.vue";
import apiService from "../../../services/api.service";

interface Category {
  id: string;
  name: string;
  color?: string;
  icon?: string;
}

interface Tag {
  id: string;
  name: string;
  color?: string;
}

const props = defineProps<{
  resultsMotionTarget?: HTMLElement | null;
  selectedCategories: string[];
  selectedTags: string[];
  currentPos: PartOfSpeech | 'all';
  currentDifficulty: "all" | "easy" | "medium" | "hard";
  labels: {
    advancedFilters: string;
    categories: string;
    tags: string;
    difficulty: string;
    clear: string;
    clearAll: string;
    activeFilters: string;
    noCategories: string;
    noTags: string;
    all: string;
    easy: string;
    medium: string;
    hard: string;
    chooseCategories: string;
    chooseTags: string;
    searchCategories: string;
    searchTags: string;
    noMatchingOptions: string;
    selectedOnly: string;
    categorySelectionSummary: string;
    tagSelectionSummary: string;
  };
}>();

const emit = defineEmits<{
  (e: 'update:pos', value: PartOfSpeech | 'all'): void;
  (e: "update:selectedCategories", value: string[]): void;
  (e: "update:selectedTags", value: string[]): void;
  (e: "set-difficulty", value: "all" | "easy" | "medium" | "hard"): void;
}>();

const isExpanded = ref(false);
const hasExpanded = ref(false);
const disclosure = ref<HTMLElement | null>(null);
const compositedMotion = ref(false);
const floatingDisclosure = ref(false);
let motionRun = 0;
let warmupIdle: number | undefined;
let warmupTimer: number | undefined;
let panelAnimation: Animation | undefined;
let resultsAnimations: Animation[] = [];
let motionOffset = 0;
let heightRange: { from: number; to: number } | undefined;
const contentId = 'vocabulary-advanced-filters-' + useId();
watch(isExpanded, expanded => { if (expanded) hasExpanded.value = true; }, { flush: 'sync' });
const categories = ref<Category[]>([]);
const availableTags = ref<Tag[]>([]);

const hasActiveFilters = computed(
  () =>
    props.selectedCategories.length > 0 ||
    props.selectedTags.length > 0 ||
    props.currentDifficulty !== "all" || props.currentPos !== 'all'
);

const activeFilterCount = computed(() => {
  let count = props.selectedCategories.length + props.selectedTags.length;
  if (props.currentDifficulty !== "all") count++;
  if (props.currentPos !== 'all') count++;
  return count;
});

const categoryOptions = computed(() => categories.value.map(c => ({ value: c.id, label: c.name, icon: c.icon || 'folder', color: c.color })));
const tagOptions = computed(() => availableTags.value.map(tag => ({ value: tag.name, label: '#' + tag.name, color: tag.color })));
function updateCategories(value: string | string[]) { if (Array.isArray(value)) emit("update:selectedCategories", value); }
function updateTags(value: string | string[]) { if (Array.isArray(value)) emit("update:selectedTags", value); }

const difficultyOptions = computed(() => [
  { value: "all" as const, label: props.labels.all },
  { value: "easy" as const, label: props.labels.easy },
  { value: "medium" as const, label: props.labels.medium },
  { value: "hard" as const, label: props.labels.hard },
]);

function getChipIcon(value: string): string {
  const icons: Record<string, string> = {
    all: "🎯",
    easy: "🌱",
    medium: "⚡",
    hard: "🔥",
  };
  return icons[value] || "📚";
}

// The list is deliberately not promoted as one enormous compositor layer.
// Animate only cards/batches which can actually be seen during this toggle.
function collectMovingResults(results: HTMLElement, travel: number) {
  const margin = Math.abs(travel) + 120;
  const near = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > -margin && r.top < window.innerHeight + margin;
  };
  const targets: HTMLElement[] = [];
  for (const child of Array.from(results.children) as HTMLElement[]) {
    if (child.hasAttribute('data-vocabulary-layout')) {
      for (const batch of Array.from(child.children) as HTMLElement[]) {
        if (batch.hasAttribute('data-vocab-far')) continue;
        for (const card of Array.from(batch.children) as HTMLElement[]) {
          if (card.classList.contains('vocabulary-scroll-card') && near(card)) targets.push(card);
        }
      }
    } else if (near(child)) {
      // Empty/loading states, pagination and tree results remain in flow.
      // For a large tree, move only its visible direct sections.
      if (child.offsetHeight > window.innerHeight * 2) {
        for (const section of Array.from(child.children) as HTMLElement[]) {
          if (near(section)) targets.push(section);
        }
      } else targets.push(child);
    }
  }
  return targets;
}

function clearMotion() {
  if (panelAnimation) {
    panelAnimation.onfinish = null;
    panelAnimation.cancel();
    panelAnimation = undefined;
  }
  for (const animation of resultsAnimations) animation.cancel();
  resultsAnimations = [];
  motionOffset = 0;
  heightRange = undefined;
  props.resultsMotionTarget?.removeAttribute('data-vocabulary-disclosure-motion');
}

async function setExpanded(expanded: boolean) {
  const run = ++motionRun;
  const panel = disclosure.value;
  const results = props.resultsMotionTarget;
  const useCompositor = Boolean(document.body.dataset.seasonalEvent) &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const surface = panel?.querySelector<HTMLElement>('.filters-disclosure__clip');

  if (!useCompositor || !panel || !results || !surface || typeof surface.animate !== 'function') {
    clearMotion();
    floatingDisclosure.value = false;
    compositedMotion.value = false;
    isExpanded.value = expanded;
    return;
  }

  const progress = panelAnimation?.effect?.getComputedTiming().progress;
  const inMotion = typeof progress === 'number' && !!heightRange;
  // Reversal begins at the actual visual position rather than snapping.
  const previousTop = results.getBoundingClientRect().top +
    (inMotion ? motionOffset * (1 - progress!) : 0);
  const shown = inMotion && heightRange
    ? heightRange.from + (heightRange.to - heightRange.from) * progress!
    : isExpanded.value ? panel.offsetHeight : 0;
  clearMotion();
  results.setAttribute('data-vocabulary-disclosure-motion', '');
  compositedMotion.value = true;
  floatingDisclosure.value = !expanded;
  isExpanded.value = expanded;
  await nextTick();
  if (run !== motionRun) return;

  // Commit the final layout once. The inner art moves behind a stationary
  // rectangular overflow clip; no animated clip-path, grid track, filter,
  // shadow or resize of the list is required on animation frames.
  const height = panel.offsetHeight;
  const delta = previousTop - results.getBoundingClientRect().top;
  if (!height) {
    floatingDisclosure.value = false;
    clearMotion();
    return;
  }

  const from = Math.min(height, Math.max(0, shown));
  const to = expanded ? height : 0;
  heightRange = { from, to };
  motionOffset = delta;
  const frame = (visible: number): Keyframe => ({
    transform: 'translate3d(0,' + (visible - height) + 'px,0)',
    opacity: Math.min(1, visible / height * 1.35),
  });
  const timing: KeyframeAnimationOptions = {
    duration: Math.max(100, (expanded ? 205 : 185) * Math.abs(to - from) / height),
    easing: 'cubic-bezier(.22,.61,.36,1)',
    fill: 'both',
  };
  panelAnimation = surface.animate([frame(from), frame(to)], timing);
  if (Math.abs(delta) > .5) {
    for (const target of collectMovingResults(results, delta)) {
      resultsAnimations.push(target.animate([
        { transform: 'translate3d(0,' + delta + 'px,0)' },
        { transform: 'translate3d(0,0,0)' },
      ], { ...timing, composite: 'add' }));
    }
  }
  panelAnimation.onfinish = async () => {
    if (run !== motionRun) return;
    floatingDisclosure.value = false;
    await nextTick();
    if (run !== motionRun) return;
    clearMotion();
    compositedMotion.value = false;
  };
}

function toggleExpanded() {
  void setExpanded(!isExpanded.value);
}

onBeforeUnmount(() => {
  ++motionRun;
  if (warmupIdle !== undefined) window.cancelIdleCallback(warmupIdle);
  if (warmupTimer !== undefined) window.clearTimeout(warmupTimer);
  clearMotion();
});

function clearAllFilters() {
  emit("update:selectedCategories", []);
  emit("update:selectedTags", []);
  emit("set-difficulty", "all");
  emit('update:pos', 'all');
}

async function loadCategories() {
  try {
    const response = await apiService.category.getAll();
    categories.value = Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error("Failed to load categories:", error);
  }
}

async function loadTags() {
  try {
    const response = await apiService.tag.getAll();
    availableTags.value = Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error("Failed to load tags:", error);
  }
}

onMounted(() => {
  loadCategories();
  loadTags();
  // Mount the closed, inert panel during idle time, rather than constructing
  // its select controls and artwork in the first user's click handler.
  const warm = () => { hasExpanded.value = true; };
  if (typeof window.requestIdleCallback === 'function') warmupIdle = window.requestIdleCallback(warm, { timeout: 800 });
  else warmupTimer = window.setTimeout(warm, 200);
});

// Auto-expand when filters are active
watch(hasActiveFilters, (hasFilters) => {
  if (hasFilters && !isExpanded.value) {
    void setExpanded(true);
  }
});
</script>

<style scoped>
.advanced-filters {
  position: relative;
  margin-top: 16px;
}

.filters-disclosure--floating {
  position: absolute;
  inset-inline: 0;
  top: 100%;
  z-index: 1;
  pointer-events: none;
}

.filters-content :deep([data-vocabulary-pos-filter] > button),
.filters-content :deep([data-vocabulary-category-filter] > button),
.filters-content :deep([data-vocabulary-tag-filter] > button) {
  border-radius: 10px 14px 10px 14px;
  background-color: var(--filter-hud-base);
  border-color: color-mix(in srgb, var(--filter-hud-metal) 52%, transparent);
}
.filters-content :deep(button[aria-haspopup='listbox']:hover),
.filters-content :deep(button[aria-haspopup='listbox'][aria-expanded='true']) {
  border-color: var(--filter-hud-accent);
}
@media (min-width: 640px) { .filters-content { padding: 20px 24px 24px; } }
/* Animate only the disclosure track; the glass surface keeps its natural height,
   padding and margins, including in translations and on narrow screens. */
.filters-disclosure {
  display: grid;
  grid-template-rows: 1fr;
}

.filters-disclosure__clip {
  display: flow-root;
  min-height: 0;
}
.filters-disclosure--composited {
  overflow: clip;
  overflow-clip-margin: 1px;
  isolation: isolate;
}
.filters-disclosure--composited .filters-disclosure__clip {
  will-change: transform, opacity;
}
.filters-disclosure--composited .filters-content {
  contain: layout paint;
  overflow-clip-margin: 12px;
}

@media (prefers-reduced-motion: no-preference) {
  .filters-content--enter-active,
  .filters-content--leave-active {
    transition: grid-template-rows 220ms cubic-bezier(.3,.55,.35,1);
  }

  .filters-content--enter-active .filters-disclosure__clip,
  .filters-content--leave-active .filters-disclosure__clip {
    overflow: clip;
  }

  .filters-content--enter-active .filters-content,
  .filters-content--leave-active .filters-content {
    transition: opacity 180ms ease-out;
  }

  .filters-content--enter-from,
  .filters-content--leave-to {
    grid-template-rows: 0fr;
  }

  .filters-content--enter-from .filters-content,
  .filters-content--leave-to .filters-content {
    opacity: 0;
  }
}

/* Filters Grid */
.filters-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
}

@media (min-width: 768px) {
  .filters-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Filter Group */
.filter-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.filter-group__header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-group__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
}

.filter-group__icon svg {
  width: 18px;
  height: 18px;
}

.filter-group__title {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: #374151;
}

.dark .filter-group__title {
  color: #e5e7eb;
}

/* Difficulty Filter Styles */
.filter-group--difficulty {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(99, 102, 241, 0.1);
}

.filter-group__icon--difficulty {
  background: linear-gradient(
    135deg,
    rgba(245, 158, 11, 0.15),
    rgba(239, 68, 68, 0.15)
  );
  color: #f59e0b;
}

.difficulty-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
}

.difficulty-chip {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 600;
  border: 2px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  background: #f3f4f6;
  color: #4b5563;
}

.dark .difficulty-chip {
  background: rgba(255, 255, 255, 0.05);
  color: #d1d5db;
}

.chip-icon {
  font-size: 16px;
  transition: transform 0.3s ease;
}

.chip-label {
  position: relative;
  z-index: 1;
}

.chip-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
}

/* Difficulty Chip Variants */
.difficulty-chip--all {
  border-color: rgba(99, 102, 241, 0.2);
}
.difficulty-chip--all:hover,
.difficulty-chip--all.difficulty-chip--active {
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: white;
  border-color: transparent;
  box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
}

.difficulty-chip--easy {
  border-color: rgba(34, 197, 94, 0.2);
}
.difficulty-chip--easy:hover,
.difficulty-chip--easy.difficulty-chip--active {
  background: linear-gradient(135deg, #22c55e, #4ade80);
  color: white;
  border-color: transparent;
  box-shadow: 0 4px 15px rgba(34, 197, 94, 0.4);
}

.difficulty-chip--medium {
  border-color: rgba(245, 158, 11, 0.2);
}
.difficulty-chip--medium:hover,
.difficulty-chip--medium.difficulty-chip--active {
  background: linear-gradient(135deg, #f59e0b, #fbbf24);
  color: white;
  border-color: transparent;
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.difficulty-chip--hard {
  border-color: rgba(239, 68, 68, 0.2);
}
.difficulty-chip--hard:hover,
.difficulty-chip--hard.difficulty-chip--active {
  background: linear-gradient(135deg, #ef4444, #f87171);
  color: white;
  border-color: transparent;
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
}

.difficulty-chip:hover .chip-icon,
.difficulty-chip--active .chip-icon {
  transform: scale(1.2) rotate(-5deg);
}

.difficulty-chip--active {
  transform: translateY(-2px);
}
/* Angular status plates retain the original semantic difficulty palette. */
.filter-group__icon { border-radius: 10px 13px 10px 13px; }
.filter-group--difficulty { border-bottom-color: color-mix(in srgb, var(--filter-hud-metal) 32%, transparent); }
.difficulty-chips { margin-top: 2px; }
.difficulty-chip {
  border-radius: 10px 14px 10px 14px;
  min-height: 42px;
  box-shadow: none;
  transition: transform .2s ease, color .2s ease;
}
.difficulty-chip--all { border-color: color-mix(in srgb, var(--filter-hud-accent) 35%, transparent); }
.difficulty-chip--all:hover, .difficulty-chip--all.difficulty-chip--active {
  background: var(--event-fill-gradient, linear-gradient(145deg, theme('colors.primary.700'), theme('colors.primary.500')));
}
.difficulty-chip:is(:hover,.difficulty-chip--active) { box-shadow: none; }
.difficulty-chip:focus-visible { outline: 2px solid var(--filter-hud-accent); outline-offset: 2px; }
@media (max-width: 479px) {
  .difficulty-chips { gap: 7px; }
  .difficulty-chip { flex: 1 0 calc(50% - 7px); justify-content: center; padding: 8px 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .difficulty-chip,.chip-icon,.chip-glow { transition: none; }
}

</style>
