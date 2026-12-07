import { h, render, shallowRef, computed, onMounted, onBeforeUnmount } from 'vue'
import HudChristmasScene from '../components/common/HudChristmasScene.vue'
import HudHalloweenScene from '../components/common/HudHalloweenScene.vue'

type SceneEvent = 'christmas' | 'halloween'
type SceneMode = 'dark' | 'light'
type SceneArtwork = { event: SceneEvent; mode: SceneMode; url: string }

/**
 * Retain the authored Vue/SVG as the single source of truth. Each event/mode
 * is serialized to a self-contained vector resource once, with the app's
 * actual theme tokens. The browser can decode and reuse the same resource
 * in all HUD controls instead of retaining hundreds of duplicate SVG nodes.
 * No canvas, rasterization, polling, resize listener or per-frame lighting.
 */
const cache = new Map<string, SceneArtwork>()
const current = shallowRef<SceneArtwork>()
let subscribers = 0
let observer: MutationObserver | undefined
let queued = false

function sceneFor(event: SceneEvent, mode: SceneMode): SceneArtwork {
  const key = event + ':' + mode
  const existing = cache.get(key)
  if (existing) return existing

  const host = document.createElement('div')
  render(h(event === 'christmas' ? HudChristmasScene : HudHalloweenScene), host)
  try {
    const svg = host.querySelector('svg')
    if (!svg) throw new Error('HUD scene did not render')
    const clone = svg.cloneNode(true) as SVGSVGElement
    const prefix = event === 'christmas' ? 'xc' : 'hh'
    const inactive = mode === 'dark' ? '.' + prefix + '-day' : '.' + prefix + '-night'
    clone.querySelectorAll(inactive).forEach(el => el.remove())
    if (mode === 'light') clone.querySelectorAll('.hh-pumpkin-glow').forEach(el => el.remove())

    // These custom properties are defined on the body by hud-seasonal.css,
    // and resolve the existing seasonal palette as well as its lighting tokens.
    const palette = getComputedStyle(document.body)
    const xml = new XMLSerializer().serializeToString(clone)
    const names = new Set(Array.from(xml.matchAll(/var\((--[a-z0-9-]+)\)/g), m => m[1]!))
    for (const name of names) {
      const value = palette.getPropertyValue(name).trim()
      if (!value) throw new Error('Missing HUD scene token: ' + name)
      clone.style.setProperty(name, value)
    }
    clone.querySelector('.' + prefix + '-cast-shadows')?.setAttribute('opacity', mode === 'dark' ? '.92' : '.76')
    clone.setAttribute('width', '480')
    clone.setAttribute('height', '112')
    clone.removeAttribute('class')
    clone.removeAttribute('aria-hidden')
    clone.removeAttribute('focusable')
    const content = new XMLSerializer().serializeToString(clone)
    const artwork: SceneArtwork = { event, mode, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(content) }
    cache.set(key, artwork)
    return artwork
  } finally {
    render(null, host)
  }
}

function refresh() {
  const event = document.body.dataset.seasonalEvent
  if (event !== 'christmas' && event !== 'halloween') {
    current.value = undefined
    return
  }
  const mode = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  if (current.value?.event === event && current.value.mode === mode) return
  try {
    current.value = sceneFor(event, mode)
  } catch {
    // Keep the authored inline vector as a safe fallback if a token is absent
    // or the application is still applying its theme.
    current.value = undefined
  }
}

function scheduleRefresh() {
  if (queued) return
  queued = true
  queueMicrotask(() => {
    queued = false
    if (subscribers) refresh()
  })
}

export function useHudSceneArtwork() {
  onMounted(() => {
    subscribers++
    if (subscribers === 1) {
      observer = new MutationObserver(scheduleRefresh)
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
      observer.observe(document.body, { attributes: true, attributeFilter: ['data-seasonal-event', 'data-seasonal-tone'] })
    }
    refresh()
  })
  onBeforeUnmount(() => {
    subscribers--
    if (subscribers === 0) {
      observer?.disconnect()
      observer = undefined
      current.value = undefined
    }
  })
  return computed(() => current.value)
}
