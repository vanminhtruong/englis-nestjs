<template>
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="translate-y-full opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="translate-y-full opacity-0"
  >
    <div
      v-if="inline || selectedCount > 0" data-bulk-action-bar
      :data-testid="testIdPrefix ? testIdPrefix + '-bulk' : undefined"
      :class="inline ? 'relative w-full' : 'fixed bottom-4 left-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-[calc(100vw-1.5rem)] -translate-x-1/2 sm:bottom-6 sm:w-max'"
    >
      <div v-if="inline && labels.enterSelection" data-christmas-snow-bar="surface" class="bulk-manage">
        <div class="bulk-manage__header">
          <div class="bulk-manage__copy">
            <span v-if="selectionMode" class="bulk-manage__count"
              :data-testid="testIdPrefix ? testIdPrefix + '-selected-count' : undefined"
              :aria-label="labels.selected + ': ' + selectedCount" aria-live="polite">{{ selectedCount }}</span>
            <span v-else class="bulk-manage__count" aria-hidden="true">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="16" rx="2" /><path d="M9 9h6m-6 4h6m-6 4h3" /></svg>
            </span>
            <div class="min-w-0">
              <p class="bulk-manage__title">{{ selectionMode ? labels.selected : labels.title }}</p>
              <p class="bulk-manage__hint">{{ selectionMode ? labels.hint : labels.idleHint }}</p>
            </div>
          </div>
          <div class="bulk-manage__actions">
            <button v-if="!selectionMode" type="button" class="bulk-manage__button bulk-manage__button--enter"
              :data-testid="testIdPrefix ? testIdPrefix + '-enter-selection' : undefined"
              :disabled="isDeleting || disabled || selectPageDisabled" @click="$emit('enter-selection')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12 2 2 4.5-4.5"/></svg>
              {{ labels.enterSelection }}
            </button>
            <button v-else type="button" class="bulk-manage__button bulk-manage__button--enter"
              :data-testid="testIdPrefix ? testIdPrefix + '-exit-selection' : undefined"
              :disabled="isDeleting" @click="$emit('exit-selection')">
              {{ labels.exitSelection }}
            </button>
            <button v-if="labels.deleteAll" type="button" class="bulk-manage__button bulk-manage__button--quiet-danger"
              :disabled="isDeleting || disabled || deleteAllDisabled"
              :data-testid="testIdPrefix ? testIdPrefix + '-delete-all' : undefined"
              data-bulk-delete-all @click="$emit('delete-all')">
              {{ labels.deleteAll }}
            </button>
          </div>
        </div>
        <div v-if="selectionMode" class="bulk-manage__tools" :aria-label="labels.hint" role="group">
          <button type="button" class="bulk-manage__button"
            :disabled="isDeleting || disabled || selectPageDisabled" :aria-pressed="isAllSelected" :title="labels.pageScope"
            :data-testid="testIdPrefix ? testIdPrefix + '-select-page' : undefined"
            data-bulk-select-page @click="$emit('toggle-select-all')">
            {{ isAllSelected ? labels.deselectAll : labels.selectAll }}
          </button>
          <button type="button" class="bulk-manage__button"
            :disabled="isDeleting || disabled || !selectedCount"
            :data-testid="testIdPrefix ? testIdPrefix + '-clear-selection' : undefined"
            data-bulk-clear @click="$emit('clear-selection')">{{ labels.clear }}</button>
          <button type="button" class="bulk-manage__button bulk-manage__button--danger"
            :disabled="isDeleting || disabled || !selectedCount"
            :data-testid="testIdPrefix ? testIdPrefix + '-delete-selected' : undefined"
            data-bulk-delete @click="$emit('delete-selected')">{{ isDeleting ? labels.processing : labels.delete }}</button>
        </div>
      </div>
      <div v-else
        data-christmas-snow-bar="surface"
        class="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-black sm:p-4 xl:flex-row xl:items-center xl:gap-4"
        :class="inline ? 'shadow-sm' : 'shadow-2xl'"
      >
        <!-- Summary is kept separate from action buttons so neither gets squeezed. -->
        <div class="flex min-w-0 items-center gap-3 xl:shrink-0">
          <div
            :data-testid="testIdPrefix ? testIdPrefix + '-selected-count' : undefined"
            :aria-label="labels.selected + ': ' + selectedCount" aria-live="polite"
            class="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-primary-500 to-secondary-500 px-2 text-base font-bold tabular-nums text-white"
          >
            {{ selectedCount }}
          </div>
          <div class="min-w-0">
            <p class="text-sm font-semibold leading-5 text-gray-900 dark:text-white">
              {{ labels.selected }}
            </p>
            <p class="text-xs leading-5 text-gray-500 dark:text-white/50">
              {{ labels.hint }}
            </p>
          </div>
        </div>

        <div class="h-px w-full shrink-0 bg-gray-200 dark:bg-white/10 xl:h-10 xl:w-px"></div>

        <div class="grid grid-cols-2 gap-2 xl:flex xl:flex-nowrap xl:items-center">
          <slot name="actions" />

          <button
            type="button"
            :disabled="isDeleting || disabled || !selectedCount"
            :data-testid="testIdPrefix ? testIdPrefix + '-delete-selected' : undefined"
            data-bulk-delete @click="$emit('delete-selected')"
            class="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20 sm:px-4 sm:text-sm"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v7m4-7v7" />
            </svg>
            {{ isDeleting ? labels.processing : labels.delete }}
          </button>

          <button
            type="button"
            :disabled="isDeleting || disabled || selectPageDisabled"
            :aria-pressed="isAllSelected"
            :data-testid="testIdPrefix ? testIdPrefix + '-select-page' : undefined"
            data-bulk-select-page @click="$emit('toggle-select-all')"
            class="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-gray-100 px-3 py-2.5 text-xs font-semibold text-gray-800 transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 sm:px-4 sm:text-sm"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m9 11 3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            {{ isAllSelected ? labels.deselectAll : labels.selectAll }}
          </button>

          <button
            type="button"
            :disabled="isDeleting || disabled || !selectedCount"
            :data-testid="testIdPrefix ? testIdPrefix + '-clear-selection' : undefined"
            data-bulk-clear @click="$emit('clear-selection')"
            class="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-gray-100 px-3 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-200 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:text-white/70 dark:hover:bg-white/20 dark:hover:text-red-400"
            :class="!inline ? 'sm:w-11 sm:px-0' : undefined"
            :title="labels.clear"
            :aria-label="labels.clear"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
            <span :class="!inline ? 'sm:sr-only' : undefined">{{ labels.clear }}</span>
          </button>

          <button v-if="labels.deleteAll" type="button"
            :disabled="isDeleting || disabled || deleteAllDisabled"
            :data-testid="testIdPrefix ? testIdPrefix + '-delete-all' : undefined"
            data-bulk-delete-all @click="$emit('delete-all')"
            class="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/30 dark:bg-white/5 dark:text-red-300 dark:hover:bg-red-500/10 sm:px-4 sm:text-sm"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />
            </svg>
            {{ labels.deleteAll }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">




defineProps<{
  selectedCount: number;
  isAllSelected: boolean;
  isDeleting: boolean;
  selectPageDisabled?: boolean;
  disabled?: boolean;
  inline?: boolean;
  selectionMode?: boolean;
  deleteAllDisabled?: boolean;
  testIdPrefix?: string;
  labels: {
    selected: string; hint: string; processing: string; delete: string;
    selectAll: string; deselectAll: string; clear: string; deleteAll?: string;
    enterSelection?: string; exitSelection?: string; title?: string; idleHint?: string; pageScope?: string;
  };
}>();

defineEmits<{
  "add-to-tab": [];
  "delete-selected": [];
  "delete-all": [];
  "toggle-select-all": [];
  "clear-selection": [];
  "enter-selection": [];
  "exit-selection": [];
}>();
</script>

<style scoped>
.bulk-manage {
  --bulk-line: var(--normal-line, rgb(128 128 128 / .23));
  --bulk-accent: var(--seasonal-accent, var(--normal-focus, rgb(var(--app-primary-500))));
  border: 1px solid var(--bulk-line);
  @apply rounded-2xl bg-white p-3.5 text-gray-900 dark:bg-black dark:text-white sm:p-4;
}
.bulk-manage__header {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .9rem 1.25rem;
}
.bulk-manage__copy { min-width: 0; display: flex; flex: 1 1 17rem; align-items: center; gap: .7rem; }
.bulk-manage__count {
  display: grid; flex: none; min-width: 2.65rem; min-height: 2.65rem; padding: .25rem .5rem; place-items: center;
  border: 1px solid var(--bulk-line); border-radius: .8rem;
  background: color-mix(in srgb,var(--bulk-accent) 12%,transparent);
  font-size: 1rem; font-weight: 800; font-variant-numeric: tabular-nums;
}
.bulk-manage__title { margin: 0; font-size: 1rem; font-weight: 750; line-height: 1.4; overflow-wrap: anywhere; }
.bulk-manage__hint { margin: .15rem 0 0; font-size: 14px; line-height: 1.42; @apply text-gray-600 dark:text-gray-300; }
.bulk-manage__actions, .bulk-manage__tools { display: grid; gap: .55rem; grid-template-columns: repeat(auto-fit,minmax(min(100%,9rem),1fr)); }
.bulk-manage__actions { flex: 1 1 17rem; }
.bulk-manage__tools { margin-top: .8rem; padding-top: .8rem; border-top: 1px solid var(--bulk-line); }
.bulk-manage__button {
  min-height: 44px; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: .42rem;
  padding: .6rem .8rem; border: 1px solid var(--bulk-line); border-radius: .72rem;
  font-size: 14px; font-weight: 700; line-height: 1.35; white-space: normal; text-align: center;
  transition: background-color .15s,border-color .15s;
  @apply bg-gray-50 hover:bg-gray-100 dark:bg-white/5 dark:hover:bg-white/10;
}
.bulk-manage__button svg { flex: none; }
.bulk-manage__button--enter {
  background: color-mix(in srgb,var(--bulk-accent) 12%,transparent);
}
.bulk-manage__button--enter:hover:not(:disabled) {
  background: color-mix(in srgb,var(--bulk-accent) 19%,transparent);
}
.bulk-manage__button--quiet-danger { @apply bg-transparent text-red-700 hover:bg-red-50 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-500/10; }
.bulk-manage__button--danger { @apply border-red-200 bg-red-50 text-red-800 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200 dark:hover:bg-red-500/20; }
.bulk-manage__button:disabled { opacity: .48; cursor: not-allowed; }
.bulk-manage__button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
@media (max-width: 340px) { .bulk-manage .bulk-manage__actions, .bulk-manage .bulk-manage__tools { grid-template-columns: minmax(0,1fr); } }
@media (min-width: 768px) {
  .bulk-manage__actions, .bulk-manage__tools { display: flex; gap: .65rem; flex-wrap: wrap; }
  .bulk-manage__actions { flex: 0 1 auto; justify-content: end; }
  .bulk-manage__button { flex: 0 0 auto; padding: .6rem 1rem; }
}
@media (prefers-reduced-motion: reduce) { .bulk-manage__button { transition: none; } }
</style>
