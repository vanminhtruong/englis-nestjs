<template>
  <div
    class="app-spinner"
    :class="{ 'app-spinner--with-artwork': artworkReady }"
    aria-hidden="true"
  >
    <slot v-if="!artworkReady" />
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
      @load="onImageLoad"
      @error="onImageError"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { seasonalUiArtworkKey } from '../../utils/seasonalDecor'

const themeArtwork = inject(seasonalUiArtworkKey)
const artwork = computed(() => themeArtwork?.value?.spinner)
const loadedArtwork = ref<string>()
const artworkReady = computed(() => !!artwork.value && loadedArtwork.value === artwork.value)

function onImageLoad(event: Event) {
  const src = (event.currentTarget as HTMLImageElement).getAttribute('src')
  if (src === artwork.value) loadedArtwork.value = src
}

function onImageError(event: Event) {
  const src = (event.currentTarget as HTMLImageElement).getAttribute('src')
  if (src === artwork.value) loadedArtwork.value = undefined
}
</script>

<style scoped>
.app-spinner {
  position: relative;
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
