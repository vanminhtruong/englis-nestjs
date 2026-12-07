<template>
  <span class="hud-snow-pattern" aria-hidden="true">
    <img v-if="artwork && artwork.event === activeEvent?.id && failedUrl !== artwork.url"
      :class="'hud-' + artwork.event + '-scene'" :src="artwork.url"
      :srcset="textureSource"
      :data-hud-scene-mode="artwork.mode" data-hud-scene-cache
      alt="" draggable="false" decoding="async" @error="onSceneError" />
    <HudHalloweenScene v-else-if="activeEvent?.id === 'halloween'" />
    <HudChristmasScene v-else-if="activeEvent?.id === 'christmas'" />
  </span>
</template>
<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { useHudSceneArtwork } from '../../utils/hudSceneCache'
import { seasonalActiveEventKey } from '../../composables/useSeasonalCalendar'
import HudHalloweenScene from './HudHalloweenScene.vue'
import HudChristmasScene from './HudChristmasScene.vue'
const activeEvent = inject(seasonalActiveEventKey, undefined)
const artwork = useHudSceneArtwork()
const failedUrl = ref('')
const failedTexture = ref('')
const textureSource = computed(() => {
  const url = artwork.value?.textureUrl
  return url && failedTexture.value !== url && window.matchMedia('(max-resolution: 4dppx)').matches ? url + ' 1x' : undefined
})
function onSceneError(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  if (image.currentSrc && image.currentSrc === artwork.value?.textureUrl) {
    failedTexture.value = image.currentSrc
    return
  }
  failedUrl.value = image.getAttribute('src') || ''
}
</script>
