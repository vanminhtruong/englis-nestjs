<template>
  <div class="grid" :class="layoutClasses" :data-vocabulary-layout="layout" :data-vocabulary-dense="dense || undefined">
    <div v-for="(batch, index) in batches" :key="index" v-vocabulary-batch="batch" data-vocabulary-batch>
      <slot :items="batch" />
    </div>
  </div>
</template>

<script setup lang="ts" generic="T">
import { computed } from 'vue'
import { vVocabularyBatch } from '@/directives/vocabularyBatch'

const props = defineProps<{ items: readonly T[]; layout: 'grid' | 'list' | 'compact'; dense?: boolean }>()
defineSlots<{ default(props: { items: readonly T[] }): unknown }>()

const layoutClasses = computed(() => ({
  grid: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6',
  list: 'grid-cols-1 gap-4',
  compact: 'grid-cols-1 gap-2',
}[props.layout]))

// Keep the tuned 12-item grouping and its four-accent order.
const batches = computed(() => {
  const result: T[][] = []
  for (let start = 0; start < props.items.length; start += 12) {
    result.push(props.items.slice(start, start + 12))
  }
  return result
})
</script>

<style>
[data-vocabulary-batch] { display: contents; }
@media (min-width: 1024px) {
  [data-seasonal-event='christmas'] [data-vocabulary-batch] {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: inherit;
    gap: inherit;
  }
  [data-seasonal-event='christmas'] [data-vocabulary-batch][data-vocab-far]:not(:focus-within):not(:has(.fixed, [aria-expanded='true'])) {
    content-visibility: auto;
  }
  [data-seasonal-event='christmas'] [data-vocabulary-dense] > [data-vocabulary-batch][data-vocab-far]:not(:focus-within):not(:has(.fixed, [aria-expanded='true'])) {
    opacity: 0;
  }
}
@media print {
  [data-vocabulary-batch] { display: contents !important; content-visibility: visible !important; }
}
</style>
