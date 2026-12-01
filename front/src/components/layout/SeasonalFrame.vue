<template>
  <div class="seasonal-frame app-visible-viewport" aria-hidden="true">
    <div class="seasonal-frame-edge seasonal-frame-top"></div>
    <div class="seasonal-frame-edge seasonal-frame-right"></div>
    <div class="seasonal-frame-edge seasonal-frame-bottom"></div>
    <div class="seasonal-frame-edge seasonal-frame-left"></div>
    <template v-if="cornerArtwork">
      <div
        v-for="corner in corners"
        :key="corner"
        class="seasonal-frame-corner"
        :class="'seasonal-frame-corner--' + corner"
        :style="{ backgroundImage: 'url(' + cornerArtwork + ')' }"
      ></div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { seasonalCornerFrame } from '../../utils/seasonalDecor'
import type { SeasonalEvent } from '../../utils/seasonalCalendar'

const props = defineProps<{ eventId: SeasonalEvent['id'] }>()
const cornerArtwork = computed(() => seasonalCornerFrame(props.eventId))
const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const
</script>
