<template>
    <button type="button" :aria-expanded="expanded" :aria-controls="controls" class="filters-toggle hud-filter-toggle"
    :class="{ 'filters-toggle--active': !!count, 'hud-filter-toggle--compact': compact }" @click="$emit('toggle')">
      <span class="filter-hud-frame" aria-hidden="true">
        <span class="filter-hud-frame__bevel"></span>
        <span class="filter-hud-frame__face">
          <HudFilterArtwork />
        </span>
        <span class="filter-hud-frame__track"></span>
      </span>
      <span class="filters-toggle__icon" aria-hidden="true">
        <slot name="icon">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 5h18M3 12h18M3 19h18" stroke-width="1.5" opacity=".75"/>
          <rect x="7" y="3" width="4" height="4" rx=".6" fill="var(--filter-hud-icon-face)" />
          <rect x="14" y="10" width="4" height="4" rx=".6" fill="var(--filter-hud-icon-face)" />
          <rect x="9" y="17" width="4" height="4" rx=".6" fill="var(--filter-hud-icon-face)" />
        </svg>
        </slot>
      </span>
      <span class="filters-toggle__label">{{ label }}<span v-if="summary" class="hud-filter-summary" :title="summary">{{ summary }}</span></span>
      <span v-if="count" class="filters-toggle__badge">
        {{ count }}
      </span>
      <span class="filter-hud-spine" aria-hidden="true"><span></span><i></i><span></span></span>
      <span class="filter-hud-signal" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="filter-hud-hinge" aria-hidden="true">
      <svg
        class="filters-toggle__arrow"
        :class="{ 'filters-toggle__arrow--rotated': expanded }"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="m5 9 7 7 7-7" />
      </svg>
      </span>
    </button>
</template>
<script setup lang="ts">
import HudFilterArtwork from './HudFilterArtwork.vue'
defineProps<{ expanded: boolean; label: string; controls?: string; count?: number; compact?: boolean; summary?: string }>()
defineEmits<{ toggle: [] }>()
</script>
<style src="../../styles/hud-filter.css"></style>
