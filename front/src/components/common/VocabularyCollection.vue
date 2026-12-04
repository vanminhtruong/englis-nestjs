<template>
  <div class="grid" :class="layoutClasses" :data-vocabulary-layout="layout" :data-vocabulary-dense="dense || undefined">
    <div v-for="(batch, index) in batches" :key="index" v-vocabulary-batch="batch" data-vocabulary-batch>
      <slot :items="batch" />
    </div>
  </div>
</template>

<script setup lang="ts" generic="T">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { vVocabularyBatch } from '@/directives/vocabularyBatch'

const props = defineProps<{ items: readonly T[]; layout: 'grid' | 'list' | 'compact'; dense?: boolean; progressive?: boolean; active?: boolean }>()
defineSlots<{ default(props: { items: readonly T[] }): unknown }>()

const layoutClasses = computed(() => ({
  grid: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6',
  list: 'grid-cols-1 gap-4',
  compact: 'grid-cols-1 gap-2',
}[props.layout]))

// The date disclosure mounts enough for the first screen immediately, then
// schedules the remaining cards separately from the opening animation.
const visible = ref(8)
let delay = 0
let frame = 0
function stopWork() {
  if (delay) window.clearTimeout(delay)
  if (frame) window.cancelAnimationFrame(frame)
  delay = frame = 0
}
function schedule() {
  stopWork()
  if (!props.progressive || props.active === false || visible.value >= props.items.length) return
  const advance = () => {
    frame = 0
    visible.value += 8
    if (visible.value < props.items.length) {
      frame = window.requestAnimationFrame(() => { frame = window.requestAnimationFrame(advance) })
    }
  }
  delay = window.setTimeout(() => {
    delay = 0
    frame = window.requestAnimationFrame(advance)
  }, 175)
}
watch(() => [props.progressive, props.active, props.items.length], schedule, { immediate: true })
onBeforeUnmount(stopWork)

const batches = computed(() => {
  const result: T[][] = []
  // Preserve the 12-card batches on other pages and four-accent order.
  const size = props.progressive ? 8 : 12
  const end = props.progressive ? Math.min(props.items.length, visible.value) : props.items.length
  for (let start = 0; start < end; start += size) {
    result.push(props.items.slice(start, Math.min(end, start + size)))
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
