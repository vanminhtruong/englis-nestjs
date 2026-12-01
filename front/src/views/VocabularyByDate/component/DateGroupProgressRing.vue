<template>
  <button
    ref="trigger"
    type="button"
    v-bind="$attrs"
    class="date-group-progress-tone grid h-[44px] w-[44px] shrink-0 place-items-center rounded-full transition-[background-color] motion-reduce:transition-none hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-primary-500 dark:hover:bg-white/10"
    :class="tone"
    :data-date-progress-level="progress.level"
    :aria-label="t('vocabularyByDate.progress.accessible', { count: progress.count, target: progress.target, level })"
    :aria-expanded="visible"
    :aria-controls="visible ? panelId : undefined"
    @pointerenter="enter"
    @pointerleave="leave"
    @focus="focus"
    @blur="dismiss"
    @click.stop="toggle"
  >
    <svg class="h-10 w-10 -rotate-90" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="17" stroke="currentColor" stroke-width="3" opacity=".24" />
      <circle
        v-if="progress.percent > 0"
        cx="20" cy="20" r="17" pathLength="100"
        stroke="currentColor" stroke-width="3" stroke-linecap="round"
        :stroke-dasharray="progress.percent + ' 100'"
      />
    </svg>
    <span class="pointer-events-none absolute text-[10px] font-bold tabular-nums" aria-hidden="true">
      {{ progress.count > progress.target ? progress.target + '+' : progress.count + '/' + progress.target }}
    </span>
  </button>

  <Teleport to="body">
    <div
      v-if="visible"
      :id="panelId"
      :style="{ top: top + 'px', left: left + 'px' }"
      class="date-group-progress-panel fixed z-[9990] w-[240px] max-w-[calc(100vw-24px)] rounded-xl border border-black/10 bg-white px-4 py-3 text-start text-sm text-black shadow-xl dark:border-white/15 dark:bg-zinc-900 dark:text-white"
      @pointerenter="cancelLeave"
      @pointerleave="leave"
    >
      <p class="font-bold">{{ t('vocabularyByDate.progress.title') }}</p>
      <div class="mt-1 flex flex-wrap items-baseline justify-between gap-x-2">
        <span class="date-group-progress-tone font-semibold" :class="tone" :data-date-progress-level="progress.level">{{ level }}</span>
        <span class="font-semibold tabular-nums">{{ t('vocabularyByDate.progress.total', { count: progress.count }) }}</span>
      </div>
      <p class="mt-1 text-xs leading-relaxed text-black/70 dark:text-white/70">
        {{ t('vocabularyByDate.progress.hint', { minimum: progress.minimum, target: progress.target }) }}
      </p>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { DateGroupProgress } from '../interface/vocabulary-by-date.interface';

defineOptions({ inheritAttrs: false });

const { t } = useI18n();
const props = defineProps<{ progress: DateGroupProgress }>();
const trigger = ref<HTMLButtonElement>();
const panelId = useId();
const visible = ref(false);
const pinned = ref(false);
const top = ref(0);
const left = ref(0);
let leaveTimer: ReturnType<typeof setTimeout> | undefined;

const level = computed(() => t('vocabularyByDate.progress.' + props.progress.level));
const tone = computed(() => ({
  starting: 'text-amber-700 dark:text-amber-400',
  minimum: 'text-primary-700 dark:text-primary-300',
  target: 'text-green-700 dark:text-green-400',
  above: 'text-secondary-700 dark:text-secondary-300',
})[props.progress.level]);

function open() {
  const rect = trigger.value?.getBoundingClientRect();
  if (!rect) return;
  cancelLeave();
  const width = Math.min(240, window.innerWidth - 24);
  left.value = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
  top.value = rect.bottom + 4;
  visible.value = true;
  void repositionAboveIfNeeded(rect.top);
}

async function repositionAboveIfNeeded(triggerTop: number) {
  await nextTick();
  if (!visible.value) return;
  const panel = document.getElementById(panelId);
  if (panel && top.value + panel.offsetHeight > window.innerHeight - 8) {
    top.value = Math.max(8, triggerTop - panel.offsetHeight - 4);
  }
}

function cancelLeave() {
  clearTimeout(leaveTimer);
}

function dismiss() {
  cancelLeave();
  visible.value = false;
  pinned.value = false;
}

function enter(event: PointerEvent) {
  if (event.pointerType === 'mouse') open();
}

function focus(event: FocusEvent) {
  if ((event.currentTarget as HTMLElement).matches(':focus-visible')) open();
}

function leave() {
  if (!pinned.value && !trigger.value?.matches(':focus-visible')) {
    cancelLeave();
    leaveTimer = setTimeout(dismiss, 160);
  }
}

function toggle() {
  if (pinned.value) return dismiss();
  pinned.value = true;
  open();
}

function clickOutside(event: PointerEvent) {
  const target = event.target as Node | null;
  if (!trigger.value?.contains(target) && !document.getElementById(panelId)?.contains(target)) dismiss();
}

function pressEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') dismiss();
}

watch(visible, (shown, _, onCleanup) => {
  if (!shown) return;
  document.addEventListener('pointerdown', clickOutside);
  document.addEventListener('keydown', pressEscape);
  window.addEventListener('scroll', dismiss, true);
  window.addEventListener('resize', dismiss);
  onCleanup(() => {
    document.removeEventListener('pointerdown', clickOutside);
    document.removeEventListener('keydown', pressEscape);
    window.removeEventListener('scroll', dismiss, true);
    window.removeEventListener('resize', dismiss);
  });
});
onBeforeUnmount(cancelLeave);
</script>

<style>
/* These variables come from the same event palette as the header and scrollbar. */
body[data-seasonal-tone] .date-group-progress-tone {
  --date-progress-accent: var(--seasonal-accent);
  --date-progress-ink: theme('colors.black');
  color: color-mix(in srgb, var(--date-progress-accent) 58%, var(--date-progress-ink));
}
.dark body[data-seasonal-tone] .date-group-progress-tone {
  --date-progress-ink: theme('colors.white');
}
body[data-seasonal-tone] .date-group-progress-tone[data-date-progress-level='starting'] {
  --date-progress-accent: var(--seasonal-ink);
}
body[data-seasonal-tone] .date-group-progress-tone[data-date-progress-level='minimum'] {
  --date-progress-accent: var(--seasonal-highlight);
}
body[data-seasonal-tone] .date-group-progress-tone[data-date-progress-level='above'] {
  --date-progress-accent: var(--seasonal-fir, color-mix(in srgb, var(--seasonal-accent), var(--seasonal-highlight)));
}
body[data-seasonal-tone] .date-group-progress-panel {
  border-color: color-mix(in srgb, var(--seasonal-accent) 30%, transparent);
  background-color: color-mix(in srgb, var(--seasonal-accent) var(--seasonal-wash), theme('colors.white'));
}
.dark body[data-seasonal-tone] .date-group-progress-panel {
  background-color: color-mix(in srgb, var(--seasonal-accent) var(--seasonal-wash), theme('colors.zinc.900'));
}
</style>

