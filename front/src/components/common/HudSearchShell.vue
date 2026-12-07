<template>
  <div class="hud-search-field search-wrapper" :class="{ 'hud-search-field--compact': compact, 'hud-search-field--clearable': clearable }" :data-christmas-snow-bar="vocabulary ? undefined : 'field'">
  <span class="search-bezel" aria-hidden="true">
    <span class="search-face"><HudSeasonalArtwork /></span>
    <span class="search-glint"></span>
  </span>
  <div class="search-icon" aria-hidden="true">
    <!-- Search Icon -->
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="11" cy="11" r="8"></circle>
      <path d="m21 21-4.3-4.3"></path>
    </svg>
  </div>
    <slot />
    <slot name="clear" />
  </div>
</template>

<script setup lang="ts">
import HudSeasonalArtwork from "./HudSeasonalArtwork.vue";
/** Native input slots preserve existing v-model, refs, composition and keyboard handling. */
defineProps<{ compact?: boolean; clearable?: boolean; vocabulary?: boolean }>()
</script>

<style src="../../styles/hud-search.css"></style>
