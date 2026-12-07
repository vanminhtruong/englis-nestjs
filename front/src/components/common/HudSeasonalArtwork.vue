<template>
  <span class="hud-snow-pattern" aria-hidden="true">
    <img v-if="artwork && artwork.event === activeEvent?.id && failedUrl !== artwork.url"
      :class="'hud-' + artwork.event + '-scene'" :src="artwork.url"
      :data-hud-scene-mode="artwork.mode" data-hud-scene-cache
      alt="" draggable="false" decoding="async" @error="onSceneError" />
    <HudHalloweenScene v-else-if="activeEvent?.id === 'halloween'" />
    <HudChristmasScene v-else-if="activeEvent?.id === 'christmas'" />
  </span>
</template>
<script setup lang="ts">
import { inject, ref } from 'vue'
import { useHudSceneArtwork } from '../../utils/hudSceneCache'
import { seasonalActiveEventKey } from '../../composables/useSeasonalCalendar'
import HudHalloweenScene from './HudHalloweenScene.vue'
import HudChristmasScene from './HudChristmasScene.vue'
const activeEvent = inject(seasonalActiveEventKey, undefined)
const artwork = useHudSceneArtwork()
const failedUrl = ref('')
function onSceneError(event: Event) {
  failedUrl.value = (event.currentTarget as HTMLImageElement).getAttribute('src') || ''
}
</script>
