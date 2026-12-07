<template>
  <div class="mb-6 flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
    <h1 class="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent">{{ title }}</h1>
    <div data-christmas-snow-bar="field" class="inline-flex max-w-full min-w-0">
    <div data-vocabulary-layout-toggle role="group" :aria-label="t('vocabulary.tree.layout')" class="inline-flex max-w-full items-stretch overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-white/5">
      <button v-for="option in layouts" :key="option.mode" type="button"
        class="flex min-h-10 min-w-0 items-center justify-center gap-1.5 px-2 py-2 text-xs font-semibold transition-colors sm:gap-2 sm:px-3 sm:text-sm"
        :class="layoutMode === option.mode
          ? 'bg-gradient-to-r from-primary-500 to-secondary-500 text-white shadow-lg shadow-primary-500/30'
          : 'text-black hover:bg-primary-50 dark:text-white dark:hover:bg-white/10'"
        :aria-pressed="layoutMode === option.mode" :disabled="isPersistingLayout" :title="t('vocabulary.' + option.mode + 'View')"
        @click="emit('change:layout', option.mode)">
        <svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="option.path"/></svg>
        <span>{{ t('vocabulary.' + option.mode + 'View') }}</span>
      </button>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { VocabularyLayout } from '@/stores/auth.store'

defineProps<{ title: string; layoutMode: VocabularyLayout; isPersistingLayout: boolean }>()
const emit = defineEmits<{ 'change:layout': [mode: VocabularyLayout] }>()
const { t } = useI18n()
const layouts = [
  { mode: 'grid', path: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' },
  { mode: 'list', path: 'M4 6h16M4 12h16M4 18h16' },
  { mode: 'tree', path: 'M5 4v13a2 2 0 0 0 2 2h6M5 8h8M13 5h7v6h-7zM13 16h7v6h-7z' },
] as const
</script>

<style scoped>
[data-seasonal-event] [data-vocabulary-layout-toggle] { border-color:var(--event-line); }
[data-seasonal-event] [data-vocabulary-layout-toggle] button[aria-pressed="true"] { background:linear-gradient(115deg,var(--event-solid),var(--event-solid-hover)); box-shadow:none; color:var(--event-on-solid,white); }
[data-seasonal-event] [data-vocabulary-layout-toggle] button[aria-pressed="false"]:hover { background:var(--event-hover); color:var(--seasonal-ink); }
[data-seasonal-event] [data-vocabulary-layout-toggle] button:focus-visible { outline:2px solid var(--seasonal-ink); outline-offset:-3px; }
</style>
