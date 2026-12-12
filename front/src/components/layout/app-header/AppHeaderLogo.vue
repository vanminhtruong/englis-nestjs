<template>
  <div class="min-w-0 shrink-0">
    <RouterLink
      to="/"
      :aria-label="brandName"
      class="app-brand-link group flex min-w-0 items-center gap-2 transition-transform hover:scale-[1.02] sm:gap-3" :class="{ 'app-brand-footer': footer }"
    >
      <div
        class="seasonal-brand-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white sm:h-10 sm:w-10"
        :class="{
          'seasonal-brand-mark--footer-art': footer && brandArtwork,
        }"
        :data-seasonal-brand-loaded="artworkReady || undefined"
        aria-hidden="true"
      >
        <svg
          v-if="!artworkReady"
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
          />
        </svg>
        <img
          v-if="brandArtwork"
          :key="brandArtwork"
          :src="brandArtwork"
          :class="{ 'is-ready': artworkReady }"
          class="seasonal-brand-art"
          alt=""
          width="192"
          height="192"
          decoding="async"
          @load="markArtworkReady"
        />
        <img
          v-if="accessoryArtwork"
          :key="accessoryArtwork"
          :src="accessoryArtwork"
          :data-seasonal-brand-accessory="seasonalEventId"
          class="seasonal-brand-accessory"
          alt=""
          width="116"
          height="95"
          decoding="async"
          draggable="false"
        />
      </div>
      <span v-if="!footer" class="seasonal-brand-short seasonal-brand-name bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-base font-bold text-transparent min-[340px]:hidden">VM</span>
      <div class="min-w-0 seasonal-brand-full" :class="footer ? 'flex flex-wrap' : 'hidden min-[340px]:flex'">
        <span
          v-for="(part, index) in wordmarkParts"
          :key="index"
          class="seasonal-brand-name inline-block text-lg font-bold min-[420px]:text-2xl bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent"
          :class="{ 'char-animate': animateWordmark }"
          :style="animateWordmark ? { animationDelay: `${index * 0.1}s` } : undefined"
        >{{ part === " " ? "\u00a0" : part }}</span>
      </div>
    </RouterLink>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { seasonalUiArtworkKey } from "../../../utils/seasonalDecor";

import type { SeasonalEvent } from "../../../utils/seasonalCalendar";

const props = defineProps<{ footer?: boolean; seasonalEventId?: SeasonalEvent["id"] }>();
const accessories = import.meta.glob("../../../assets/seasonal/header-accessories/*.webp", {
  eager: true, import: "default", query: "?url&no-inline",
}) as Record<string, string>;
const accessoryArtwork = computed(() => {
  const id = props.seasonalEventId;
  if (props.footer || !id) return undefined;
  return accessories["../../../assets/seasonal/header-accessories/" + id + ".webp"];
});
const { t } = useI18n();
const artwork = inject(seasonalUiArtworkKey);
const brandArtwork = computed(() => artwork?.value?.brand);
const loadedSource = ref<string>();
const artworkReady = computed(() => !!brandArtwork.value && brandArtwork.value === loadedSource.value);
const brandName = computed(() => t("common.appName"));
const animateWordmark = computed(() => !props.footer || !brandArtwork.value);
// Keep connected calligraphic lettering intact during Tet. The same
// existing wordmark animation plays on the full word instead of each letter.
const wordmarkParts = computed(() => animateWordmark.value && props.seasonalEventId !== "tet" ? brandName.value.split("") : [brandName.value]);

function markArtworkReady(event: Event) {
  loadedSource.value = (event.currentTarget as HTMLImageElement).getAttribute("src") ?? undefined;
}
</script>

<style scoped>
.seasonal-brand-mark {
  position: relative;
}

.seasonal-brand-mark[data-seasonal-brand-loaded] {
  background-image: none;
}

.app-brand-footer .seasonal-brand-mark--footer-art {
  width: 3rem;
  height: 3rem;
}

@media (min-width: 640px) {
  .app-brand-footer .seasonal-brand-mark--footer-art {
    width: 3.5rem;
    height: 3.5rem;
  }
}

.seasonal-brand-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  visibility: hidden;
  pointer-events: none;
}

.seasonal-brand-accessory {
  position: absolute;
  z-index: 1;
  inset-inline: 0;
  inset-block-end: 72%;
  margin-inline: auto;
  inline-size: 76%;
  block-size: 55%;
  object-fit: contain;
  object-position: center bottom;
  pointer-events: none;
}

.seasonal-brand-accessory[data-seasonal-brand-accessory="christmas"] {
  /* The brim spans about 75% of the image; the rest is the pom-pom. */
  inset-inline: 1% auto;
  inset-block: -11px auto;
  margin: 0;
  inline-size: 130%;
  block-size: calc(11px + 14%);
  object-fit: fill;
}

.seasonal-brand-art.is-ready {
  visibility: visible;
}

.char-animate {
  animation: scale-char 3s infinite ease-in-out;
  transform-origin: center;
  display: inline-block;
  white-space: pre;
}

@media (prefers-reduced-motion: reduce) {
  .char-animate {
    animation: none;
  }
}

@keyframes scale-char {
  0%,
  20%,
  100% {
    transform: scale(1);
    opacity: 1;
  }
  10% {
    transform: scale(1.2);
    opacity: 0.7;
  }
}
</style>
