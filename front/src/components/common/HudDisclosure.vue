<template>
  <div ref="host" class="hud-disclosure-host">
    <div ref="panel" v-show="open || floating" :id="id" :role="labelledby ? 'region' : undefined"
      :aria-labelledby="labelledby" :hidden="!open && !floating" :inert="!open"
      :aria-hidden="!open || undefined" class="hud-disclosure"
      :class="{ 'hud-disclosure--floating': floating }">
      <div ref="surface" class="hud-disclosure__surface">
        <slot v-if="visited" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ open: boolean; id?: string; labelledby?: string }>()
const host = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const surface = ref<HTMLElement | null>(null)
const visited = ref(props.open)
const floating = ref(false)
let run = 0
let animation: Animation | undefined
let followers: Animation[] = []
let warmup: number | undefined
let timer: number | undefined
let range: { from: number; to: number } | undefined

function clear() {
  if (animation) { animation.onfinish = null; animation.cancel(); animation = undefined }
  followers.forEach(item => item.cancel())
  followers = []
  range = undefined
  panel.value?.removeAttribute('data-hud-disclosure-motion')
}

function nearbyFollowers() {
  const el = host.value
  const scope = el?.closest('[data-hud-motion-scope]')
  if (!el || !scope) return []
  // Only the nearby independent cards/toolbar need to move. Never animate a
  // long results container or any ancestor of the panel.
  return Array.from(scope.querySelectorAll<HTMLElement>('[data-hud-motion-follow],[data-reveal-paint-card]'))
    .filter(node => !el.contains(node) && !node.contains(el) &&
      Boolean(el.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING))
    .map(node => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({rect}) => rect.height > 0 && rect.bottom > -200 && rect.top < window.innerHeight + 600)
}

watch(() => props.open, async (open, previous) => {
  const id = ++run
  const p = panel.value, inner = surface.value
  const motion = !!document.body.dataset.seasonalEvent && !!p && !!inner &&
    typeof inner.animate === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const progress = animation?.effect?.getComputedTiming().progress
  const from = range && typeof progress === 'number' ? range.from + (range.to-range.from)*progress : previous ? 1 : 0
  const positions = motion ? nearbyFollowers() : []
  clear()
  if (open) visited.value = true
  if (!motion || !p || !inner) { floating.value = false; return }
  floating.value = !open
  p.setAttribute('data-hud-disclosure-motion', '')
  await nextTick()
  if (id !== run) return
  const height = inner.offsetHeight
  if (!height) { floating.value = false; clear(); return }
  const to = open ? 1 : 0
  range = { from, to }
  const timing: KeyframeAnimationOptions = {
    duration: Math.max(95, (open ? 205 : 185) * Math.abs(to - from)),
    easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both',
  }
  const frame = (value: number): Keyframe => ({
    transform: 'translate3d(0,' + ((value - 1)*height) + 'px,0)',
    opacity: Math.min(1, value * 1.35),
  })
  animation = inner.animate([frame(from), frame(to)], timing)
  // Batch reads before writes to avoid layout thrashing on opening or reversal.
  const deltas = positions.filter(({node}) => node.isConnected)
    .map(({node,rect}) => ({node,delta:rect.top-node.getBoundingClientRect().top}))
  for (const {node,delta} of deltas) {
    if (Math.abs(delta) < .5) continue
    followers.push(node.animate([
      {transform:'translate3d(0,'+delta+'px,0)'},{transform:'translate3d(0,0,0)'},
    ], {...timing, composite:'add'}))
  }
  animation.onfinish = async () => {
    if (run !== id) return
    floating.value = false
    await nextTick()
    if (run === id) clear()
  }
})

onMounted(() => {
  const warm = () => { visited.value = true }
  if (typeof window.requestIdleCallback === 'function') warmup = window.requestIdleCallback(warm, {timeout: 1000})
  else timer = window.setTimeout(warm, 250)
})
onBeforeUnmount(() => {
  ++run
  if (warmup !== undefined) window.cancelIdleCallback(warmup)
  if (timer !== undefined) window.clearTimeout(timer)
  clear()
})
</script>

<style scoped>
.hud-disclosure-host { position: relative; min-width: 0; }
.hud-disclosure { display: flow-root; }
.hud-disclosure[hidden] { display: none; }
.hud-disclosure__surface { display: flow-root; min-width: 0; }
.hud-disclosure--floating { position: absolute; inset-inline: 0; top: 0; z-index: 2; pointer-events: none; }
.hud-disclosure[data-hud-disclosure-motion] { overflow: clip; overflow-anchor: none; isolation: isolate; }
.hud-disclosure[data-hud-disclosure-motion] .hud-disclosure__surface { will-change: transform, opacity; }
</style>
