<template>
  <div :data-testid="'vocabulary-audit-image-' + side" :data-state="state" class="audit-image-content">
    <p v-if="state === 'loading'" class="audit-image-status" role="status">{{ loadingLabel }}</p>
    <p v-else-if="state === 'none'" class="audit-image-status">{{ noneLabel }}</p>
    <p v-else-if="state === 'unavailable'" class="audit-image-status">{{ unavailableLabel }}</p>
    <button v-else-if="src" ref="trigger" type="button" class="audit-thumbnail" :aria-label="zoomLabel" @click="zoomOpen = true">
      <img :src="src" :alt="alt" referrerpolicy="no-referrer" decoding="async" @error="imageFailed" />
      <span class="audit-zoom-glyph" aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4m-9.5-13v7m-3.5-3.5h7"/></svg>
      </span>
    </button>
    <VocabularyImageViewer v-if="zoomOpen && src" :visible="true" :src="src" :alt="alt" :title="zoomLabel" referrer-policy="no-referrer" @close="closeZoom" />
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, ref, watch } from 'vue'
import { getVocabularyAuditImage } from '../service/vocabularyAudit.service'
import { auditImageSource } from '../utils/vocabularyAuditMedia'
import type { VocabularyAuditImage, VocabularyAuditImageSide } from '../interface/vocabularyAudit'

const VocabularyImageViewer = defineAsyncComponent(() => import('../../../components/common/VocabularyImageViewer.vue'))
const props = defineProps<{
  historyId: string
  side: VocabularyAuditImageSide
  value: unknown
  preview?: VocabularyAuditImage | null
  alt: string
  zoomLabel: string
  loadingLabel: string
  noneLabel: string
  unavailableLabel: string
}>()
const src = ref('')
const state = ref<'none' | 'loading' | 'unavailable' | 'ready'>('none')
const zoomOpen = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)

watch(() => [props.preview, props.value, props.historyId, props.side] as const, async ([preview, value, id, side], _, onCleanup) => {
  const request = new AbortController()
  let objectUrl: string | undefined
  onCleanup(() => {
    request.abort()
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  })
  src.value = ''
  zoomOpen.value = false
  if (preview === null || (preview === undefined && (value == null || value === false || value === ''))) {
    state.value = 'none'
    return
  }
  if (!preview || preview.kind === 'unknown') {
    state.value = 'unavailable'
    return
  }
  const source = auditImageSource(preview, id, side)
  if (!source) {
    state.value = 'unavailable'
    return
  }
  if (source.kind === 'remote') {
    src.value = source.url
    state.value = 'ready'
    return
  }
  state.value = 'loading'
  try {
    const blob = await getVocabularyAuditImage(source.url, request.signal)
    if (request.signal.aborted) return
    if (!blob.size || !blob.type.startsWith('image/')) {
      state.value = 'unavailable'
      return
    }
    objectUrl = URL.createObjectURL(blob)
    src.value = objectUrl
    state.value = 'ready'
  } catch {
    if (!request.signal.aborted) state.value = 'unavailable'
  }
}, { immediate: true })

function imageFailed() {
  state.value = 'unavailable'
  src.value = ''
  zoomOpen.value = false
}
function closeZoom() {
  zoomOpen.value = false
  trigger.value?.focus({ preventScroll: true })
}
</script>

<style scoped>
.audit-image-content { min-width: 0; margin-top: .3rem; }
.audit-image-status { @apply text-sm text-gray-600 dark:text-gray-300; margin: .2rem 0; min-height: 1.25rem; white-space: normal; }
.audit-thumbnail {
  position: relative; display: grid; place-items: center; width: 100%; min-width: 0; max-width: 23rem;
  overflow: hidden; border-radius: .65rem; border: 1px solid var(--normal-line, rgb(128 128 128 / .3));
  @apply bg-white dark:bg-black/30;
}
.audit-thumbnail img { display: block; object-fit: contain; width: 100%; height: clamp(5.5rem, 22vw, 9.5rem); }
.audit-thumbnail:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.audit-zoom-glyph {
  position: absolute; inset-inline-end: .35rem; bottom: .35rem; display: grid; place-items: center; border-radius: .55rem;
  width: 1.75rem; height: 1.75rem; @apply bg-black/80 text-white;
}
</style>
