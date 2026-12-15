<template>
  <div
    class="auth-layout flex min-w-0 items-center justify-center bg-gradient-to-br from-primary-50 via-white to-secondary-50 p-3 py-6 dark:from-black dark:via-black dark:to-black sm:p-4"
    :class="{ 'auth-layout--seasonal': event && !recovery, 'auth-layout--recovery': recovery }"
    :data-auth-season="event?.id"
  >
    <div v-if="recovery && event" class="auth-recovery-landscape" aria-hidden="true">
      <img v-if="scene" :key="scene" :src="scene" alt="" width="900" height="375" decoding="async" draggable="false" />
      <div class="auth-recovery-vignette"></div>
    </div>
    <div class="auth-shell w-full max-w-md">
      <div v-if="recovery && event" class="auth-recovery-occasion">
        <img v-if="emblem" :src="emblem" alt="" width="44" height="44" decoding="async" draggable="false" />
        <div>
          <p class="auth-recovery-occasion-title">{{ t(`seasonalThemes.events.${event.id}.title`) }}</p>
          <p class="auth-recovery-occasion-date">{{ dateLabel }}</p>
        </div>
      </div>
      <aside v-if="event && !recovery" v-scroll-reveal.surface class="auth-holiday" :aria-label="t(`seasonalThemes.events.${event.id}.title`)">
        <div class="auth-holiday-frame auth-holiday-frame--top" aria-hidden="true"></div>
        <div class="auth-holiday-copy">
          <div class="auth-holiday-emblem" v-scroll-reveal aria-hidden="true">
            <img v-if="emblem" :src="emblem" alt="" width="80" height="80" decoding="async" draggable="false" />
            <span v-else>{{ event.symbol }}</span>
          </div>
          <span v-scroll-reveal class="auth-holiday-date">{{ dateLabel }}</span>
          <p v-scroll-reveal class="auth-holiday-title">{{ t(`seasonalThemes.events.${event.id}.title`) }}</p>
          <p v-scroll-reveal class="auth-holiday-message">{{ t(`seasonalThemes.events.${event.id}.message`) }}</p>
        </div>
        <div v-if="scene" v-scroll-reveal class="auth-holiday-photo" aria-hidden="true">
          <img :key="scene" :src="scene" alt="" width="900" height="375" decoding="async" draggable="false" />
        </div>
        <div class="auth-holiday-frame auth-holiday-frame--bottom" aria-hidden="true"></div>
      </aside>
      <div
        class="auth-card min-w-0 rounded-2xl bg-white p-5 shadow-2xl backdrop-blur-lg dark:bg-white/5 min-[380px]:p-6 sm:rounded-3xl sm:p-8"
      >
        <slot></slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { useI18n } from 'vue-i18n'
import { seasonalActiveEventKey } from '@/composables/useSeasonalCalendar'
import { formatSeasonalDates } from '@/utils/seasonalCalendar'
import { seasonalIllustration, seasonalScene, seasonalUiArtwork } from '@/utils/seasonalDecor'

const props = defineProps<{ seasonal?: boolean; recovery?: boolean }>()
const { t, locale } = useI18n()
const activeEvent = inject(seasonalActiveEventKey, undefined)
// The parent layout owns preview priority, real-event activation and theme tokens.
const event = computed(() => props.seasonal || props.recovery ? activeEvent?.value : undefined)
const scene = computed(() => event.value
  ? seasonalScene(event.value.id) ?? seasonalIllustration(event.value.id)
  : undefined)
const emblem = computed(() => event.value ? seasonalUiArtwork(event.value.id).brand : undefined)
const dateLabel = computed(() => event.value ? formatSeasonalDates(event.value, locale.value) : '')
</script>

<style scoped>
/* A centered form must not jump when the mobile browser toolbar retracts.
   Content remains free to grow and scroll when the keyboard is open. */
.auth-layout {
  min-height: 100vh;
  min-height: 100svh;
}
/* Opt-in auth routes only. Reuse the active event palette and photo frames. */
.auth-layout--seasonal {
  --auth-surface: theme('colors.white');
  --auth-accent: var(--seasonal-accent);
  --auth-highlight: var(--seasonal-highlight);
  --auth-ink: var(--seasonal-ink);
  min-height: 0;
  padding: clamp(1.25rem, 4vw, 4rem) max(calc(var(--frame-side, 0px) + 8px), 1rem);
  background: transparent;
}
/* Vue scoped CSS requires the entire ancestor selector inside :global(). */
:global(.dark .auth-layout--seasonal) {
  --auth-surface: color-mix(in srgb, theme('colors.black') 95%, theme('colors.white'));
}
.auth-layout--seasonal .auth-shell {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
  align-items: stretch;
  max-width: 70rem;
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--event-line);
  border-radius: 1.75rem;
  background: var(--auth-surface);
  box-shadow: 0 24px 64px -24px color-mix(in srgb, var(--auth-accent) 40%, transparent),
    0 8px 24px -14px theme('colors.black');
}
.auth-holiday {
  isolation: isolate;
  position: relative;
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: clamp(1rem, 2.5vw, 2rem);
  padding: 3rem clamp(1.2rem, 3vw, 2.5rem);
  text-align: center;
  color: var(--auth-ink);
  background:
    radial-gradient(ellipse at 15% 12%, color-mix(in srgb, var(--auth-highlight) 24%, transparent), transparent 55%),
    radial-gradient(ellipse at 85% 85%, color-mix(in srgb, var(--auth-accent) 22%, transparent), transparent 65%),
    var(--seasonal-pattern),
    var(--auth-surface);
  background-size: auto, auto, 180px 180px, auto;
}
.auth-holiday-frame {
  position: absolute;
  z-index: 2;
  left: 0;
  right: 0;
  height: 1.65rem;
  pointer-events: none;
  background-size: auto 100%;
  background-repeat: repeat-x;
}
.auth-holiday-frame--top { top: 0; background-image: var(--seasonal-frame-art); }
.auth-holiday-frame--bottom { bottom: 0; background-image: var(--seasonal-frame-bottom-art); background-position: bottom; }
.auth-holiday-copy {
  display: grid;
  justify-items: center;
  gap: .65rem;
  width: 100%;
}
.auth-holiday-emblem {
  display: grid;
  place-items: center;
  width: 5.5rem;
  height: 5.5rem;
  border-radius: 50%;
  font-size: 2.6rem;
  background: var(--auth-surface);
  box-shadow: 0 0 0 1px var(--event-line), 0 0 0 6px var(--event-hover),
    0 8px 24px var(--event-glow);
}
.auth-holiday-emblem img { width: 80%; height: 80%; object-fit: contain; }
.auth-holiday-date {
  margin-top: .65rem;
  padding: .25rem .8rem;
  border: 1px solid var(--event-line);
  border-radius: 999px;
  background: var(--auth-surface);
  font-size: .75rem;
  font-weight: 700;
  letter-spacing: .035em;
}
.auth-holiday-title {
  font-size: clamp(1.65rem, 3.3vw, 3rem);
  line-height: 1.12;
  letter-spacing: -.035em;
  font-weight: 800;
  text-wrap: balance;
}
.auth-holiday-message {
  @apply text-gray-700 dark:text-gray-300;
  max-width: 38ch;
  line-height: 1.6;
  font-size: .95rem;
}
.auth-holiday-photo {
  position: relative;
  width: 100%;
  aspect-ratio: 12 / 5;
  overflow: hidden;
  border: 1px solid var(--event-line);
  border-radius: 1.2rem;
  background: var(--auth-surface);
  box-shadow: 0 12px 28px -12px color-mix(in srgb, var(--auth-accent) 40%, transparent);
}
.auth-holiday-photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
/* The same photographic assets remain visible at night without a bright panel. */
:global(.dark .auth-layout--seasonal .auth-holiday-photo img) {
  filter: brightness(.76);
}
:global(.dark .auth-layout--seasonal .auth-holiday) {
  background:
    radial-gradient(ellipse at 15% 12%, color-mix(in srgb, var(--auth-highlight) 9%, transparent), transparent 55%),
    radial-gradient(ellipse at 85% 85%, color-mix(in srgb, var(--auth-accent) 16%, transparent), transparent 65%),
    var(--seasonal-pattern),
    var(--auth-surface);
  background-size: auto, auto, 180px 180px, auto;
}
.auth-layout--seasonal .auth-card {
  position: relative;
  min-width: 0;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(1.25rem, 3vw, 2.65rem);
  border-radius: 0;
  border-left: 1px solid var(--event-line);
  background: var(--auth-surface);
  box-shadow: none;
  backdrop-filter: none;
}
.auth-layout--seasonal .auth-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--auth-accent), var(--auth-highlight), var(--auth-accent));
  pointer-events: none;
}
.auth-layout--seasonal .auth-card :deep(h1) {
  background-image: var(--event-title-gradient, linear-gradient(115deg, var(--auth-ink), var(--auth-accent)));
}
.auth-layout--seasonal .auth-card :deep(h1::after) { content: none !important; }
.auth-layout--seasonal .auth-card :deep(a) { color: var(--auth-ink); }
.auth-layout--seasonal .auth-card :deep(a:hover) { color: var(--auth-accent); }
.auth-layout--seasonal .auth-card :deep(input:not([type='checkbox']):focus) {
  border-color: var(--auth-accent);
  --tw-ring-color: var(--auth-accent);
}
.auth-layout--seasonal .auth-card :deep([class~='group/field']:focus-within > div > div:first-child) {
  color: var(--auth-accent);
}
.auth-layout--seasonal .auth-card :deep(input[type='checkbox'] + label > div) {
  border-color: var(--event-line);
}
.auth-layout--seasonal .auth-card :deep(input[type='checkbox']:checked + label > div) {
  background: var(--event-fill-gradient, var(--event-solid));
  border-color: transparent;
}
.auth-layout--seasonal .auth-card :deep(input[type='checkbox']:focus-visible + label > div) {
  outline: 2px solid var(--auth-accent);
  outline-offset: 2px;
}
.auth-layout--seasonal .auth-card :deep(.relative.my-6 span) { background-color: var(--auth-surface); }
/* Google sign-in button follows the active holiday palette. */
.auth-layout--seasonal .auth-card :deep(.google-login-btn) {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-height: 3.1rem;
  color: #fff;
  font-weight: 700;
  letter-spacing: .01em;
  text-shadow: 0 1px 2px color-mix(in srgb, theme('colors.black') 45%, transparent);
  border: 1px solid color-mix(in srgb, var(--auth-highlight) 70%, transparent);
  background-color: var(--event-solid, var(--auth-accent));
  background-image: var(--event-fill-gradient,
    linear-gradient(115deg,
      color-mix(in srgb, var(--auth-accent) 82%, theme('colors.gray.950')),
      color-mix(in srgb, var(--auth-highlight) 55%, theme('colors.gray.900'))));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, theme('colors.white') 38%, transparent),
    inset 0 -2px 0 color-mix(in srgb, theme('colors.black') 22%, transparent),
    0 0 0 3px color-mix(in srgb, var(--auth-accent) 14%, transparent),
    0 10px 26px -10px color-mix(in srgb, var(--auth-accent) 80%, transparent);
  transition: transform .2s ease, box-shadow .25s ease, filter .2s ease;
}
/* Light sweep that glides across the button on hover/focus. */
.auth-layout--seasonal .auth-card :deep(.google-login-btn::before) {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(105deg, transparent 35%,
    color-mix(in srgb, theme('colors.white') 38%, transparent) 50%, transparent 65%);
  background-size: 260% 100%;
  background-position: 160% 0;
  transition: background-position .85s ease;
}
/* Holiday ornaments flank the label on the right. */
.auth-layout--seasonal .auth-card :deep(.google-login-btn::after) {
  content: var(--seasonal-ornament-mark, '✦') " " var(--seasonal-action-mark, '✦') / '';
  position: absolute;
  right: .9rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: .9rem;
  line-height: 1;
  letter-spacing: .15em;
  text-shadow: none;
  pointer-events: none;
}
/* Keep Google's four-colour logo legible on the festive fill. */
.auth-layout--seasonal .auth-card :deep(.google-login-btn svg) {
  box-sizing: content-box;
  width: 1.15rem;
  height: 1.15rem;
  padding: .3rem;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--auth-highlight) 75%, transparent),
    0 3px 8px color-mix(in srgb, theme('colors.black') 28%, transparent);
}
.auth-layout--seasonal .auth-card :deep(.google-login-btn:is(:hover, :focus-visible)) {
  transform: translateY(-2px);
  filter: saturate(1.12) brightness(1.06);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, theme('colors.white') 45%, transparent),
    inset 0 -2px 0 color-mix(in srgb, theme('colors.black') 22%, transparent),
    0 0 0 4px color-mix(in srgb, var(--auth-accent) 24%, transparent),
    0 14px 32px -10px color-mix(in srgb, var(--auth-accent) 90%, transparent);
}
.auth-layout--seasonal .auth-card :deep(.google-login-btn:is(:hover, :focus-visible)::before) {
  background-position: -60% 0;
}
.auth-layout--seasonal .auth-card :deep(.google-login-btn:active) { transform: translateY(0); }
.auth-layout--seasonal .auth-card :deep(.google-login-btn:focus-visible) {
  outline: 2px solid var(--auth-ink);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  .auth-layout--seasonal .auth-card :deep(.google-login-btn),
  .auth-layout--seasonal .auth-card :deep(.google-login-btn::before) { transition: none; }
  .auth-layout--seasonal .auth-card :deep(.google-login-btn:is(:hover, :focus-visible)) { transform: none; }
}
@media (max-width: 767px) {
  .auth-layout--seasonal .auth-shell {
    max-width: 34rem;
    grid-template-columns: minmax(0, 1fr);
    border-radius: 1.25rem;
  }
  .auth-holiday { gap: .65rem; padding: 1.4rem .8rem 1.15rem; }
  .auth-holiday-copy {
    grid-template-columns: 2.8rem minmax(0, 1fr);
    text-align: left;
    align-items: center;
    justify-items: start;
    gap: .2rem .7rem;
  }
  .auth-holiday-emblem {
    grid-row: 1 / 3;
    width: 2.8rem;
    height: 2.8rem;
    font-size: 1.5rem;
    box-shadow: 0 0 0 1px var(--event-line);
  }
  .auth-holiday-date { margin: 0; padding: .1rem .45rem; font-size: .65rem; }
  .auth-holiday-title { font-size: clamp(1.05rem, 4.5vw, 1.5rem); }
  .auth-holiday-message { display: none; }
  .auth-holiday-photo { max-height: 10rem; border-radius: .8rem; }
  .auth-holiday-frame { height: .95rem; }
  .auth-layout--seasonal .auth-card { border-left: 0; border-top: 1px solid var(--event-line); }
}
/* Recovery: a single centered card, with a cinematic scene behind it.
   Only the recovery variant receives these styles. */
.auth-layout--recovery {
  --recovery-base: theme('colors.white');
  --recovery-surface: theme('colors.white');
  --recovery-accent: var(--seasonal-accent, theme('colors.primary.600'));
  --recovery-highlight: var(--seasonal-highlight, theme('colors.secondary.500'));
  --recovery-ink: var(--seasonal-ink, theme('colors.primary.800'));
  --recovery-border: var(--event-line, theme('colors.gray.200'));
  --recovery-photo-brightness: 1;
  position: relative;
  isolation: isolate;
  min-height: 0;
  padding: clamp(2rem, 5vw, 4.5rem) max(calc(var(--frame-side, 0px) + 8px), 1rem);
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 0, color-mix(in srgb, var(--recovery-accent) 9%, transparent), transparent 65%), var(--recovery-base);
}
:global(.dark .auth-layout--recovery) {
  --recovery-base: theme('colors.black');
  --recovery-surface: color-mix(in srgb, theme('colors.black') 95%, theme('colors.white'));
  --recovery-ink: var(--seasonal-ink, theme('colors.primary.200'));
  --recovery-border: var(--event-line, theme('colors.gray.800'));
  --recovery-photo-brightness: .58;
}
.auth-recovery-landscape {
  position: absolute;
  z-index: -1;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  contain: paint;
}
.auth-recovery-landscape > img {
  display: block;
  width: 100%;
  height: clamp(23rem, 52vw, 40rem);
  object-fit: cover;
  object-position: center 45%;
  filter: brightness(var(--recovery-photo-brightness));
}
.auth-recovery-vignette {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to bottom, color-mix(in srgb, var(--recovery-base) 18%, transparent), transparent 18%, var(--recovery-base) min(40rem, max(23rem, 52vw))),
    radial-gradient(ellipse at center, transparent 20%, color-mix(in srgb, var(--recovery-base) 24%, transparent) 100%);
}
.auth-layout--recovery .auth-shell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .9rem;
  max-width: 30rem;
  min-width: 0;
}
.auth-recovery-occasion {
  display: flex;
  align-items: center;
  gap: .75rem;
  max-width: 100%;
  padding: .5rem 1rem .5rem .65rem;
  border-radius: 999px;
  background: var(--recovery-surface);
  color: var(--recovery-ink);
  border: 1px solid var(--recovery-border);
  box-shadow: 0 6px 24px -10px theme('colors.black');
}
.auth-recovery-occasion img { width: 2.6rem; height: 2.6rem; flex-shrink: 0; object-fit: contain; }
.auth-recovery-occasion-title { font-weight: 750; font-size: .875rem; line-height: 1.3; }
.auth-recovery-occasion-date { font-size: .7rem; opacity: .8; line-height: 1.3; }
.auth-layout--recovery .auth-card {
  position: relative;
  width: 100%;
  min-width: 0;
  border: 1px solid var(--recovery-border);
  border-radius: 1.65rem;
  padding: clamp(1.15rem, 4vw, 2.25rem);
  padding-top: clamp(1.65rem, 4vw, 2.5rem);
  background: var(--recovery-surface);
  box-shadow: 0 22px 64px -25px color-mix(in srgb, var(--recovery-accent) 36%, transparent), 0 12px 35px -24px theme('colors.black');
  backdrop-filter: none;
}
.auth-layout--recovery .auth-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 12%;
  right: 12%;
  height: 3px;
  border-radius: 0 0 1rem 1rem;
  pointer-events: none;
  background: linear-gradient(90deg, transparent, var(--recovery-accent), var(--recovery-highlight), transparent);
}
.auth-layout--recovery[data-auth-season] .auth-card :deep(h1) {
  background-image: var(--event-title-gradient, linear-gradient(115deg, var(--recovery-ink), var(--recovery-accent)));
}
.auth-layout--recovery[data-auth-season] .auth-card :deep(h1::after) { content: none !important; }
.auth-layout--recovery[data-auth-season] .auth-card :deep(input:focus) {
  border-color: var(--recovery-accent);
  --tw-ring-color: var(--recovery-accent);
}
@media (max-width: 639px) {
  .auth-layout--recovery { padding-block: 1.5rem 2rem; }
  .auth-recovery-landscape > img { height: 22rem; }
  .auth-recovery-vignette {
    background: linear-gradient(to bottom, color-mix(in srgb, var(--recovery-base) 15%, transparent), transparent 18%, var(--recovery-base) 22rem);
  }
  .auth-layout--recovery .auth-card { border-radius: 1.2rem; }
  .auth-recovery-occasion { padding: .35rem .75rem .35rem .5rem; }
  .auth-recovery-occasion img { width: 2rem; height: 2rem; }
}
</style>
