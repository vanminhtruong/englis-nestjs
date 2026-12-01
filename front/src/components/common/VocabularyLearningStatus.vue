<template>
  <span class="learning-status-anchor">
    <button
      ref="anchor"
      type="button"
      class="learning-status-ring"
      :class="{ 'on-image': onImage, 'is-compact': compact }"
      :data-state="entry.status?.state ?? 'unknown'"
      :data-grade="overallGrade.level"
      :aria-label="label"
      :aria-describedby="open ? tooltipId : undefined"
      :aria-expanded="open"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @focus="show"
      @blur="onPointerLeave"
      @click.stop="onClick"
      @keydown.esc.stop.prevent="hide"
    >
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="14.8" class="ring-track" />
        <circle v-if="entry.status && entry.status.score > 0" cx="18" cy="18" r="14.8" class="ring-value"
          pathLength="100" :stroke-dasharray="entry.status.score + ' 100'" transform="rotate(-90 18 18)" />
      </svg>
      <span class="ring-number">{{ entry.status ? formatScore(entry.status.score) + '%' : entry.loading ? '…' : '!' }}</span>
      <span v-if="entry.status?.state === 'review'" class="ring-alert" aria-hidden="true">!</span>
    </button>
    <Teleport to="body">
      <div v-if="open" :id="tooltipId" ref="panel" role="tooltip"
        class="learning-status-tooltip"
        :style="{ left: position.left + 'px', top: position.top + 'px', visibility: position.ready ? 'visible' : 'hidden' }"
        @pointerenter="cancelHide" @pointerleave="onPointerLeave" @click.stop>
        <div v-if="!entry.status" class="tooltip-empty">
          <strong>{{ labels.title }}</strong>
          <p>{{ entry.loading ? labels.loading : labels.failed }}</p>
          <small v-if="entry.failed">{{ labels.retry }}</small>
        </div>
        <template v-else>
          <div class="tooltip-heading">
            <div class="tooltip-heading-text">
              <span class="tooltip-eyebrow">{{ labels.overview }}</span>
              <strong class="tooltip-word" :title="word">{{ word }}</strong>
              <span class="overall-grade" :data-grade="overallGrade.level">{{ labels[overallGrade.key] }}</span>
            </div>
            <div class="hero-gauge">
              <svg viewBox="0 0 60 60" aria-hidden="true">
                <circle class="hero-track" cx="30" cy="30" r="25" />
                <circle v-if="entry.status.score > 0" class="hero-value" cx="30" cy="30" r="25"
                  pathLength="100" :stroke-dasharray="entry.status.score + ' 100'" transform="rotate(-90 30 30)" />
              </svg>
              <div class="tooltip-score">{{ formatScore(entry.status.score) }}<small>%</small></div>
            </div>
          </div>

          <div class="tooltip-scroll scrollbar-custom">
            <div v-if="entry.failed" class="tooltip-error">{{ labels.failed }} · {{ labels.retry }}</div>
            <div class="summary-grid">
              <div class="summary-cell practice-summary">
                <span class="summary-title">{{ labels.practice }}</span>
                <div class="summary-value"><strong>{{ formatScore(entry.status.practiceScore) }}%</strong><span>{{ labels[practiceGrade.key] }}</span></div>
                <div class="summary-track" aria-hidden="true"><span :style="{ width: entry.status.practiceScore + '%' }"></span></div>
              </div>
              <div class="summary-cell smart-summary">
                <span class="summary-title">{{ labels.smart }}</span>
                <div class="summary-value"><strong>{{ formatScore(entry.status.smart.score) }}%</strong><span>{{ labels[smartGrade.key] }}</span></div>
                <div class="summary-track" aria-hidden="true"><span :style="{ width: entry.status.smart.score + '%' }"></span></div>
              </div>
            </div>

            <div v-if="entry.status.practiceWrong !== undefined" class="error-evidence" data-practice-errors>
              <span>{{ labels.wrong }}: <b>{{ entry.status.practiceWrong }}</b>/{{ entry.status.practiceAttempts }}</span>
              <span>{{ labels.penalty }}: <b>−{{ formatScore(entry.status.errorPenalty ?? 0) }}</b> {{ labels.points }}</span>
            </div>
            <section class="tooltip-section">
              <div class="tooltip-section-title">
                <strong>{{ labels.skills }}</strong>
                <span class="section-counter">{{ entry.status.achievedSkills }}/{{ entry.status.totalSkills }}</span>
              </div>
              <div class="skills-list">
                <div v-for="skill in visibleSkills" :key="skill.key" class="skill-row" :data-skill="skill.key" :data-state="skill.state">
                  <span class="skill-icon" aria-hidden="true">{{ skill.state === 'achieved' ? '✓' : skill.state === 'learning' ? '◐' : '–' }}</span>
                  <div class="skill-line">
                    <span class="skill-name">{{ labels[skill.key] }}</span>
                    <span class="skill-result">{{ labels[skill.state] }}<template v-if="!skill.applicable"> · {{ labels.noImage }}</template></span>
                  </div>
                  <div v-if="skill.applicable" class="skill-detail">
                    <span class="skill-count" :aria-label="labels.correct + ' ' + skill.correct + '/' + skill.attempts + ', ' + formatScore(skill.score) + '%'">{{ skill.correct }}/{{ skill.attempts }} <b>{{ formatScore(skill.score) }}%</b></span>
                    <div class="skill-track" aria-hidden="true"><span :style="{ width: skill.score + '%' }"></span></div>
                  </div>
                </div>
              </div>
            </section>

            <section class="tooltip-section smart-section">
              <div class="tooltip-section-title"><strong>{{ labels.smart }}</strong><span class="section-counter">{{ entry.status.smart.attempts }} {{ labels.attempts.toLocaleLowerCase(locale) }}</span></div>
              <div class="rating-grid">
                <span v-for="rating in ratings" :key="rating" :data-rating="rating"><strong>{{ entry.status.smart[rating] }}</strong>{{ labels[rating] }}</span>
              </div>
              <div class="forgot-row">
                <span class="forgot-total"><span>{{ labels.forgot }}</span><strong>{{ entry.status.smart.forgotten }}</strong></span>
                <small>{{ labels.scheduledForgot }}: {{ entry.status.smart.scheduledForgotten }} · {{ labels.extraForgot }}: {{ entry.status.smart.extraForgotten }}</small>
                <small v-if="entry.status.smart.lastRating">{{ labels.last }}: {{ labels[entry.status.smart.lastRating] }}</small>
              </div>
            </section>
            <p class="formula" :title="labels.explanation">{{ labels.formula }}</p>
            <span class="sr-only">{{ labels.explanation }}</span>
          </div>

          <div class="assessment" :data-grade="overallGrade.level">
            <div class="assessment-line"><strong>{{ labels.assessment }}</strong><strong class="final-grade">{{ labels[overallGrade.key] }}</strong></div>
            <div class="grade-scale" aria-hidden="true">
              <span v-for="level in 5" :key="level" :class="{ filled: level <= overallGrade.level, current: level === overallGrade.level }"></span>
            </div>
            <div v-if="entry.status.state === 'review'" class="review-note"><span aria-hidden="true">!</span>{{ labels.review }}</div>
          </div>
        </template>
      </div>
    </Teleport>
  </span>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useVocabularyLearningStatus } from '../../composables/useVocabularyLearningStatus'
import { vocabularyLearningGrade, vocabularyLearningStatusLabels } from './vocabularyLearningStatusLabels'
const props = withDefaults(defineProps<{ vocabularyId: string; word?: string; onImage?: boolean; compact?: boolean }>(), { word: '', onImage: false, compact: false })
const { locale } = useI18n({ useScope: 'global' })
const labels = computed(() => vocabularyLearningStatusLabels(locale.value))
const formatScore = (score: number) => String(Math.round(score))
const { entry, refresh } = useVocabularyLearningStatus(computed(() => props.vocabularyId))
const visibleSkills = computed(() => entry.value.status?.skills.filter(skill => skill.key !== 'listening' || skill.applicable) ?? [])
const ratings = ['again', 'hard', 'good', 'easy'] as const
const overallGrade = computed(() => vocabularyLearningGrade(entry.value.status?.score ?? 0,
  !!entry.value.status && entry.value.status.state !== 'untrained'))
const practiceGrade = computed(() => vocabularyLearningGrade(entry.value.status?.practiceScore ?? 0,
  !!entry.value.status?.skills.some(skill => skill.applicable && skill.attempts > 0)))
const smartGrade = computed(() => vocabularyLearningGrade(entry.value.status?.smart.score ?? 0,
  (entry.value.status?.smart.attempts ?? 0) > 0))
const label = computed(() => entry.value.status ?
  labels.value.title + ': ' + labels.value[overallGrade.value.key] + ' ' + formatScore(entry.value.status.score) + '%' +
    (entry.value.status.state === 'review' ? ', ' + labels.value.review : '') :
  labels.value.title + ': ' + (entry.value.loading ? labels.value.loading : labels.value.failed))
const tooltipId = 'vocabulary-learning-' + useId()
const anchor = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLDivElement | null>(null)
const open = ref(false)
const position = ref({ left: 0, top: 0, ready: false })
let hideTimer: ReturnType<typeof setTimeout> | undefined
let pinned = false
let frame = 0
function cancelHide() { clearTimeout(hideTimer); hideTimer = undefined }
async function place() {
  await nextTick()
  if (!open.value || !anchor.value || !panel.value) return
  const a = anchor.value.getBoundingClientRect(), p = panel.value.getBoundingClientRect()
  const margin = 12, gap = 8
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = window.innerHeight
  if (a.bottom <= 0 || a.top >= viewportHeight || a.right <= 0 || a.left >= viewportWidth) { hide(); return }
  let left = Math.max(margin, Math.min(a.left + a.width / 2 - p.width / 2, viewportWidth - p.width - margin))
  const below = a.bottom + gap
  const above = a.top - gap - p.height
  let top = below + p.height <= viewportHeight - margin ? below : above >= margin ? above :
    Math.max(margin, Math.min(below, viewportHeight - p.height - margin))
  // Tall tooltips on desktop may fit better beside the ring than over it.
  if (below + p.height > viewportHeight - margin && above < margin) {
    if (a.right + gap + p.width <= viewportWidth - margin || a.left - gap - p.width >= margin) {
      left = a.right + gap + p.width <= viewportWidth - margin ? a.right + gap : a.left - gap - p.width
      top = Math.max(margin, Math.min(a.top, viewportHeight - p.height - margin))
    }
  }
  position.value = { left: Math.round(left), top: Math.round(top), ready: true }
}
function reposition() {
  if (!open.value || frame) return
  frame = requestAnimationFrame(() => { frame = 0; void place() })
}
function show() {
  cancelHide()
  if (open.value) return
  position.value = { left: 0, top: 0, ready: false }
  open.value = true
  void place()
}
function hide() {
  cancelHide()
  pinned = false
  open.value = false
}
function onPointerEnter(event: PointerEvent) { if (event.pointerType !== 'touch') show() }
function onPointerLeave() {
  if (pinned) return
  cancelHide()
  hideTimer = setTimeout(hide, 180)
}
function onClick() {
  if (entry.value.failed) refresh()
  if (pinned) { hide(); return }
  pinned = true
  show()
}
function outside(event: PointerEvent) {
  if (!anchor.value?.contains(event.target as Node) && !panel.value?.contains(event.target as Node)) hide()
}
function onScroll(event: Event) {
  if (event.target instanceof Node && panel.value?.contains(event.target)) return
  reposition()
}
function onEscape(event: KeyboardEvent) { if (event.key === 'Escape') hide() }
function removeListeners() {
  window.removeEventListener('resize', reposition)
  window.removeEventListener('scroll', onScroll, true)
  document.removeEventListener('pointerdown', outside, true)
  document.removeEventListener('keydown', onEscape)
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}
watch(open, value => {
  if (value) {
    window.addEventListener('resize', reposition, { passive: true })
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', onEscape)
  } else removeListeners()
})
watch([entry, locale], () => { if (open.value) reposition() })
watch(() => props.vocabularyId, hide)
onBeforeUnmount(() => { cancelHide(); removeListeners() })
</script>

<style scoped>
/* The app owns these palettes, including teleported overlays. No independent
   semantic blue/green/red palette: state is conveyed by labels and symbols. */
.learning-status-anchor,
.learning-status-tooltip {
  --ls-base: theme('colors.white');
  --ls-ink: theme('colors.black');
  --ls-shadow: 0 12px 32px rgb(0 0 0 / .13), 0 2px 8px rgb(0 0 0 / .06);
  --ls-accent: var(--seasonal-accent, var(--ls-ink));
  --ls-highlight: var(--seasonal-highlight, var(--ls-ink));
  --ls-wash: var(--seasonal-wash, 0%);
  --ls-surface: color-mix(in srgb, var(--ls-accent) var(--ls-wash), var(--ls-base));
  --ls-muted: color-mix(in srgb, var(--ls-ink) 68%, var(--ls-surface));
  --ls-tone: color-mix(in srgb, var(--ls-accent) 44%, var(--ls-ink));
  --ls-fill: color-mix(in srgb, var(--ls-accent) 80%, var(--ls-ink));
  --ls-line: color-mix(in srgb, var(--ls-accent) 20%, var(--ls-surface));
  --ls-soft: color-mix(in srgb, var(--ls-accent) 6%, var(--ls-surface));
  --ls-track: color-mix(in srgb, var(--ls-ink) 10%, var(--ls-surface));
}
:global(.dark .learning-status-anchor),
:global(.dark .learning-status-tooltip) {
  --ls-base: theme('colors.zinc.900');
  --ls-ink: theme('colors.white');
  --ls-shadow: 0 12px 36px rgb(0 0 0 / .48);
}
.learning-status-anchor { display: inline-flex; flex: none; vertical-align: middle; line-height: 1; }
.learning-status-ring {
  position: relative; display: inline-grid; place-items: center; width: 34px; height: 34px;
  flex: none; padding: 0; border: 0; border-radius: 50%;
  background: var(--ls-soft); color: var(--ls-tone);
  cursor: help; outline-offset: 2px; touch-action: manipulation;
}
.learning-status-ring.is-compact { width: 24px; height: 24px; }
.learning-status-ring.is-compact .ring-number { font-size: 7.5px; letter-spacing: -.4px; }
.learning-status-ring.is-compact .ring-alert { width: 9px; height: 9px; font-size: 7px; }
.learning-status-ring.on-image { background: var(--ls-surface); }
.learning-status-ring[data-state="untrained"], .learning-status-ring[data-state="unknown"] { color: var(--ls-muted); }
.learning-status-ring:hover, .learning-status-ring:focus-visible { background: color-mix(in srgb, var(--ls-accent) 11%, var(--ls-surface)); }
.learning-status-ring:focus-visible { outline: 2px solid var(--ls-tone); }
.learning-status-ring svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke-width: 2.6; pointer-events: none; }
.ring-track { stroke: var(--ls-track); }
.ring-value { stroke: var(--ls-fill); stroke-linecap: round; }
.ring-number { font-size: 9px; font-weight: 750; font-variant-numeric: tabular-nums; letter-spacing: -.35px; }
.ring-alert {
  position: absolute; right: -1px; top: -1px; width: 11px; height: 11px;
  display: grid; place-items: center; border: 1px solid var(--ls-surface); border-radius: 50%;
  color: var(--ls-base); background: var(--ls-tone); font-size: 8px; font-weight: 800; line-height: 1;
}
/* Reuse the four event accents already assigned to the app's practice cards.
   Christmas also inherits its mode-aware fir, gold and teal ornaments. */
.learning-status-tooltip {
  --panel-a: var(--practice-one, var(--ls-accent));
  --panel-b: var(--seasonal-fir, var(--practice-two, var(--ls-highlight)));
  --panel-c: var(--seasonal-gold, var(--practice-three, var(--ls-highlight)));
  --panel-d: var(--seasonal-teal, var(--practice-four, var(--ls-accent)));
  --panel-outline: color-mix(in srgb, var(--panel-a) 17%, var(--ls-base));
  --panel-palette: linear-gradient(110deg,var(--panel-a),var(--panel-c),var(--panel-b),var(--panel-d));
  --panel-text: color-mix(in srgb,var(--panel-a) 44%,var(--ls-ink));
  position: fixed; z-index: 1200; box-sizing: border-box; width: 320px;
  max-width: calc(100vw - 24px); max-height: min(calc(100vh - 24px), 530px); max-height: min(calc(100dvh - 24px), 530px);
  display: flex; flex-direction: column; overflow: hidden;
  border: 1px solid var(--panel-outline); border-radius: 19px;
  background: var(--ls-base); color: var(--ls-ink); box-shadow: var(--ls-shadow);
  font-family: inherit; font-size: 12px; line-height: 1.35; text-align: start;
}
.learning-status-tooltip::before { content: ''; display: block; height: 4px; flex: none; background: var(--panel-palette); }
.tooltip-heading {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex: none;
  padding: 10px 14px 9px; border-bottom: 1px solid var(--panel-outline);
  background: linear-gradient(120deg,
    color-mix(in srgb, var(--panel-a) 9%, var(--ls-base)),
    color-mix(in srgb, var(--panel-c) 7%, var(--ls-base)) 50%,
    color-mix(in srgb, var(--panel-b) 10%, var(--ls-base)));
}
.tooltip-heading-text { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; }
.tooltip-eyebrow { font-size: 10px; font-weight: 650; color: var(--ls-muted); }
.tooltip-word { font-size: 16px; font-weight: 750; overflow-wrap: anywhere; max-width: 100%; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.overall-grade { color: var(--panel-text); font-size: 11px; font-weight: 750; }
.hero-gauge { position: relative; flex: none; display: grid; place-items: center; width: 58px; height: 58px; }
.hero-gauge svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke-width: 4; }
.hero-track { stroke: color-mix(in srgb,var(--panel-b) 20%,var(--ls-base)); }
.hero-value { stroke: var(--panel-b); stroke-linecap: round; }
.tooltip-score { color: var(--panel-text); font-size: 19px; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -.6px; }
.tooltip-score small { font-size: 9px; margin-inline-start: 1px; letter-spacing: 0; }
/* The app's shared scrollbar.css owns size, colors, gradient and hover.
   Never set scrollbar-width here: Chromium would drop its themed pseudo-elements. */
.tooltip-scroll { min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding: 10px 12px 8px; }
.error-evidence { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px; margin-top: 6px; padding: 5px 8px; border-radius: 7px; font-size: 10px; color: var(--ls-muted); background: color-mix(in srgb,var(--panel-a) 6%,var(--ls-base)); font-variant-numeric: tabular-nums; }
.error-evidence b { color: var(--panel-text); }
.summary-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 7px; }
.summary-cell { --cell-color: var(--panel-a); min-width: 0; padding: 8px 9px; border: 1px solid color-mix(in srgb,var(--cell-color) 18%,var(--ls-base)); border-radius: 11px; background: color-mix(in srgb,var(--cell-color) 7%,var(--ls-base)); }
.smart-summary { --cell-color: var(--panel-b); }
.summary-title { display: block; font-size: 10px; font-weight: 600; color: var(--ls-muted); }
.summary-value { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 5px; margin-top: 3px; color: color-mix(in srgb,var(--cell-color) 44%,var(--ls-ink)); }
.summary-value strong { font-size: 18px; line-height: 1.1; font-weight: 780; font-variant-numeric: tabular-nums; }
.summary-value span { font-size: 10px; font-weight: 650; overflow-wrap: anywhere; }
.summary-track, .skill-track { height: 3px; border-radius: 5px; background: color-mix(in srgb,var(--cell-color,var(--skill-color)) 15%,var(--ls-base)); overflow: hidden; }
.summary-track { margin-top: 6px; }
.summary-track span, .skill-track span { display: block; height: 100%; border-radius: inherit; background: color-mix(in srgb,var(--cell-color,var(--skill-color)) 77%,var(--ls-ink)); }
.tooltip-section { margin-top: 10px; }
.tooltip-section-title { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; padding-bottom: 5px; font-size: 11px; font-weight: 750; }
.section-counter { color: var(--ls-muted); font-size: 10px; font-weight: 650; font-variant-numeric: tabular-nums; flex: none; }
.skills-list { border: 1px solid var(--panel-outline); border-radius: 11px; overflow: hidden; }
.skill-row { --skill-color: var(--panel-a); display: grid; grid-template-columns: 20px minmax(0,1fr) 76px; align-items: center; gap: 6px; padding: 5px 7px; min-height: 32px; }
.skill-row + .skill-row { border-top: 1px solid color-mix(in srgb,var(--ls-ink) 7%,var(--ls-base)); }
.skill-row[data-skill="typing"], .skill-row[data-skill="snake"] { --skill-color: var(--panel-b); }
.skill-row[data-skill="pronunciation"], .skill-row[data-skill="image_guess"] { --skill-color: var(--panel-c); }
.skill-row[data-skill="ball_shooting"], .skill-row[data-skill="listening"] { --skill-color: var(--panel-d); }
.skill-icon { display: grid; place-items: center; width: 19px; height: 19px; border-radius: 6px; font-size: 11px; font-weight: 800; background: color-mix(in srgb,var(--skill-color) 12%,var(--ls-base)); color: color-mix(in srgb,var(--skill-color) 44%,var(--ls-ink)); }
.skill-row:is([data-state="untrained"],[data-state="unavailable"]) .skill-icon { background: color-mix(in srgb,var(--ls-ink) 6%,var(--ls-base)); color: var(--ls-muted); }
.skill-line { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.skill-name { font-size: 11px; font-weight: 650; overflow-wrap: anywhere; line-height: 1.25; }
.skill-result { font-size: 10px; color: var(--ls-muted); overflow-wrap: anywhere; line-height: 1.25; }
.skill-row[data-state="achieved"] .skill-result { color: color-mix(in srgb,var(--skill-color) 44%,var(--ls-ink)); font-weight: 650; }
.skill-row[data-state="unavailable"] .skill-line { grid-column: 2 / -1; }
.skill-detail { display: grid; min-width: 0; gap: 4px; }
.skill-count { display: flex; align-items: baseline; justify-content: space-between; gap: 3px; color: var(--ls-muted); font-size: 10px; font-variant-numeric: tabular-nums; }
.skill-count b { color: color-mix(in srgb,var(--skill-color) 44%,var(--ls-ink)); font-weight: 700; }
.rating-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 5px; }
.rating-grid > span { --rating-color: var(--panel-a); display: flex; flex-direction: column; align-items: center; gap: 1px; min-width: 0; padding: 5px 2px; border-radius: 8px; background: color-mix(in srgb,var(--rating-color) 9%,var(--ls-base)); color: var(--ls-muted); font-size: 10px; text-align: center; overflow-wrap: anywhere; }
.rating-grid [data-rating="hard"] { --rating-color: var(--panel-c); }
.rating-grid [data-rating="good"] { --rating-color: var(--panel-b); }
.rating-grid [data-rating="easy"] { --rating-color: var(--panel-d); }
.rating-grid strong { color: color-mix(in srgb,var(--rating-color) 46%,var(--ls-ink)); font-size: 15px; line-height: 1.1; font-weight: 750; font-variant-numeric: tabular-nums; }
.forgot-row { display: grid; gap: 2px; padding: 6px 8px; margin-top: 6px; border-radius: 8px; background: color-mix(in srgb,var(--panel-a) 5%,var(--ls-base)); }
.forgot-total { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 11px; font-weight: 650; }
.forgot-total strong { color: var(--panel-text); font-size: 14px; font-weight: 800; font-variant-numeric: tabular-nums; }
.forgot-row small { color: var(--ls-muted); font-size: 10px; overflow-wrap: anywhere; }
.assessment { flex: none; padding: 9px 13px 11px; border-top: 1px solid var(--panel-outline); background: linear-gradient(110deg,color-mix(in srgb,var(--panel-b) 8%,var(--ls-base)),color-mix(in srgb,var(--panel-d) 7%,var(--ls-base))); }
.assessment-line { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; font-size: 11px; }
.final-grade { color: color-mix(in srgb,var(--panel-b) 44%,var(--ls-ink)); font-size: 12px; font-weight: 800; text-align: end; }
.grade-scale { display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 4px; margin-top: 6px; }
.grade-scale span { --step: var(--panel-a); height: 4px; border-radius: 4px; background: color-mix(in srgb,var(--ls-ink) 12%,var(--ls-base)); }
.grade-scale span:nth-child(2) { --step: var(--panel-c); }
.grade-scale span:nth-child(3) { --step: var(--panel-b); }
.grade-scale span:nth-child(4) { --step: var(--panel-d); }
.grade-scale span:nth-child(5) { --step: var(--panel-b); }
.grade-scale .filled { background: color-mix(in srgb,var(--step) 80%,var(--ls-ink)); }
.grade-scale .current { background: var(--step); }
.review-note { display: flex; align-items: center; gap: 4px; margin-top: 5px; color: var(--panel-text); font-size: 10px; font-weight: 650; }
.review-note > span { display: inline-grid; width: 11px; height: 11px; place-items: center; border: 1px solid currentColor; border-radius: 50%; font-size: 8px; line-height: 1; }
.formula { color: var(--ls-muted); font-size: 10px; line-height: 1.4; margin: 6px 0 0; }
.tooltip-empty { padding: 13px; }
.tooltip-empty p { margin: 5px 0 0; color: var(--ls-muted); }
.tooltip-error { margin: 0 0 6px; color: var(--panel-text); font-size: 10px; }
@media (max-width: 340px) {
  .tooltip-heading { padding: 8px 11px; }
  .tooltip-scroll { padding-inline: 8px; }
  .summary-cell { padding: 6px; }
  .skill-row { grid-template-columns: 18px minmax(0,1fr) 68px; padding-inline: 5px; gap: 4px; }
  .skill-icon { width: 17px; height: 17px; }
}
@media (max-height: 360px) {
  .tooltip-heading { padding-block: 5px; }
  .hero-gauge { width: 44px; height: 44px; }
  .assessment { padding-block: 5px; }
}
</style>
