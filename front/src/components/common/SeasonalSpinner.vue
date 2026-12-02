<template>
  <div
    class="app-spinner"
    :class="{ 'app-spinner--with-artwork': artworkReady, 'app-spinner--pending': spinnerPending }"
    aria-hidden="true"
  >
    <slot v-if="!artworkReady && !spinnerPending" />
    <img
      v-if="artwork"
      :key="artwork"
      :src="artwork"
      :class="{ 'app-spinner__artwork--ready': artworkReady }"
      class="app-spinner__artwork"
      alt=""
      width="192"
      height="192"
      decoding="async"
      fetchpriority="high"
      @load="onImageLoad"
      @error="onImageError"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { seasonalLoadingPendingKey } from '../../composables/useSeasonalCalendar'
import { seasonalUiArtworkKey } from '../../utils/seasonalDecor'

const themeArtwork = inject(seasonalUiArtworkKey)
const artwork = computed(() => themeArtwork?.value?.spinner)
const themePending = inject(seasonalLoadingPendingKey)
const loadedArtwork = ref<string>()
const failedArtwork = ref<string>()
const artworkReady = computed(() => !!artwork.value && loadedArtwork.value === artwork.value)
const spinnerPending = computed(() => !!themePending?.value
  || (!!artwork.value && !artworkReady.value && failedArtwork.value !== artwork.value))

watch(artwork, () => {
  loadedArtwork.value = undefined
  failedArtwork.value = undefined
}, { flush: 'sync' })

function onImageLoad(event: Event) {
  const src = (event.currentTarget as HTMLImageElement).getAttribute('src')
  if (src === artwork.value) loadedArtwork.value = src
}

function onImageError(event: Event) {
  const src = (event.currentTarget as HTMLImageElement).getAttribute('src')
  if (src === artwork.value) failedArtwork.value = src
}
</script>

<style scoped>
.app-spinner {
  position: relative;
}

.app-spinner--pending {
  visibility: hidden;
  animation: none;
}

.app-spinner--with-artwork {
  border-width: 0;
  animation: seasonal-loading-spin 1.8s linear infinite;
}

.app-spinner__artwork {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  visibility: hidden;
  pointer-events: none;
}

.app-spinner__artwork--ready {
  visibility: visible;
}

@keyframes seasonal-loading-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .app-spinner--with-artwork {
    animation: none;
  }
}
</style>
