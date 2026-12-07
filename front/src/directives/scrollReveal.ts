import type { Directive } from 'vue'
import { joinVocabularyBatch } from './vocabularyBatch'

type State = {
  observed: boolean
  outside: boolean
  animation?: Animation
  paint: boolean
  surface: boolean
  disclosure: boolean
  list: boolean
  intersecting: boolean
  nearViewport: boolean
  batchPrewarm: boolean
  responsiveSeasonal: boolean
  footer: boolean
  batchMode?: 'near' | 'far'
  leaveBatch?: () => void
  entered?: boolean
  contentWidth?: number
  contentHeight?: number
  reservedHeight?: number
  focus: () => void
  blur: (event: FocusEvent) => void
}
const states = new WeakMap<HTMLElement, State>()
let observer: IntersectionObserver | undefined
let sizes: ResizeObserver | undefined
let paintObserver: IntersectionObserver | undefined
const paintBuffer = 320
const listStagger = 32
const listMaxDelay = 96
let count = 0
const distance = 88
const duration = 780
const stagger = 150
const maxDelay = 650
let lastStart = -Infinity
let desktop: MediaQueryList | undefined
let reducedMotion: MediaQueryList | undefined
const reduced = () => (reducedMotion ??= window.matchMedia('(prefers-reduced-motion: reduce)')).matches
const outsideViewport = (rect: DOMRectReadOnly) =>
  rect.bottom <= 0 || rect.top >= document.documentElement.clientHeight ||
  rect.right <= 0 || rect.left >= document.documentElement.clientWidth

function measureContentHeight(el: HTMLElement, rect: DOMRectReadOnly) {
  const style = getComputedStyle(el)
  const insets = [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth]
    .reduce((sum, value) => sum + (parseFloat(value) || 0), 0)
  return Math.max(0, rect.height - insets)
}

function observeListSize(el: HTMLElement) {
  if (typeof ResizeObserver === 'undefined') return
  sizes ??= new ResizeObserver(entries => {
    for (const entry of entries) {
      const el = entry.target as HTMLElement
      const state = states.get(el)
      if (!state || state.batchMode) continue
      const size = entry.contentBoxSize?.[0]
      const width = size?.inlineSize ?? entry.contentRect.width
      const height = size?.blockSize ?? entry.contentRect.height
      if (!state.outside || state.nearViewport || !el.hasAttribute('data-reveal-paint')) {
        state.contentWidth = width
        state.contentHeight = height
        if (state.outside && !state.nearViewport) updateListPaint(el, state)
      } else if (state.contentWidth !== undefined && state.contentWidth !== width) {
        // A different column width can change wrapping and grid row height.
        // Let CSS size that row naturally again before reserving its height.
        state.contentWidth = width
        state.contentHeight = undefined
        state.entered = false
        delete el.dataset.revealPaint
      }
    }
  })
  sizes.observe(el)
}

// Keep nearby cards fully laid out before they enter the viewport. Only far
// offscreen cards use intrinsic sizing, so scrolling doesn't repeatedly swap
// paint containment at the visible boundary (or clip an open card's popup).
function updateListPaint(el: HTMLElement, state: State) {
  if (!state.paint || state.batchMode) return
  const waitForEntry = !state.entered && (!document.body.dataset.seasonalEvent ||
    !(desktop ??= window.matchMedia('(min-width: 1024px)')).matches)
  if (state.nearViewport || !state.outside || waitForEntry || !state.contentHeight ||
      el.contains(document.activeElement)) {
    if (el.hasAttribute('data-reveal-paint')) delete el.dataset.revealPaint
    return
  }
  const height = state.contentHeight
  if (state.reservedHeight !== height) {
    state.reservedHeight = height
    el.style.setProperty('--reveal-intrinsic-block', height + 'px')
  }
  if (!el.hasAttribute('data-reveal-paint')) el.dataset.revealPaint = ''
}

function observeListPaint(el: HTMLElement) {
  paintObserver ??= new IntersectionObserver(entries => {
    for (const entry of entries) {
      const target = entry.target as HTMLElement
      const state = states.get(target)
      if (!state || (state.batchMode && (state.batchMode === 'far' || !state.batchPrewarm))) continue
      state.nearViewport = entry.isIntersecting
      target.toggleAttribute('data-reveal-near', entry.isIntersecting)
      updateListPaint(target, state)
    }
  }, { rootMargin: paintBuffer + 'px 0px', threshold: 0 })
  paintObserver.observe(el)
}

function hide(el: HTMLElement, state: State, rect?: DOMRectReadOnly) {
  if (state.outside) return
  state.animation?.cancel()
  state.animation = undefined
  // The same proximity/size observers now prepare all paintable cards.
  // No synchronous computed-style read or layout resize at the visible edge.
  if (state.paint && !state.list && typeof ResizeObserver === 'undefined' && rect && rect.height > 0) {
    state.contentHeight = measureContentHeight(el, rect)
    state.nearViewport = false
  }
  state.outside = true
  el.dataset.scrollReveal = 'outside'
  if (state.paint) updateListPaint(el, state)
}

function show(el: HTMLElement, state: State, animate: boolean, delay = 0) {
  const wasOutside = state.outside
  const firstEntry = !state.observed
  if (!wasOutside && state.observed && animate) return
  state.outside = false
  state.entered = true
  if (state.paint && el.hasAttribute('data-reveal-paint')) delete el.dataset.revealPaint
  state.animation?.cancel()
  state.animation = undefined
  if (!animate || (!wasOutside && !firstEntry) || reduced() || typeof el.animate !== 'function') {
    el.dataset.scrollReveal = 'visible'
    return
  }
  // Disable existing CSS transitions only during entry. Individual translate
  // composes with the component's own transform (e.g. hover effects).
  el.dataset.scrollReveal = 'entering'
  const seasonalList = state.responsiveSeasonal && Boolean(document.body.dataset.seasonalEvent)
  // Regular page sections keep their rise/fade too, but release their
  // animation layers sooner when a holiday is rendering alongside them.
  const seasonalPage = Boolean(document.body.dataset.seasonalEvent) && !!el.closest('.seasonal-content')
  const travel = seasonalList ? 48 : seasonalPage ? 64 : distance
  const frames: Keyframe[] = state.surface
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [{ opacity: 0, translate: '0 ' + travel + 'px' }, { opacity: 1, translate: '0 0px' }]
  // A surface reveals the enclosing border/background without translating its
  // independently animated children or shifting their intersection geometry.
  const animation = el.animate(frames, { duration: state.surface ? (seasonalList ? 340 : 480) : seasonalList ? 420 : seasonalPage ? 560 : duration, delay, easing: 'cubic-bezier(.25,.32,.38,1)', fill: 'both' })
  state.animation = animation
  animation.onfinish = () => {
    if (states.get(el) !== state || state.animation !== animation) return
    state.animation = undefined
    el.dataset.scrollReveal = 'visible'
    animation.cancel()
    if (state.list || state.footer) {
      // A rise can move a card out of the viewport before it finishes.
      // Refresh an ambiguous intersection through the browser's next
      // observer delivery, without forcing a layout here.
      if (state.batchMode !== 'far' && !state.intersecting && !el.contains(document.activeElement)) {
        observer?.unobserve(el)
        observer?.observe(el)
      }
      return
    }
    // Translation can briefly move a newly intersecting element below the
    // viewport. Recheck the resting geometry, not the animated position.
    const rect = el.getBoundingClientRect()
    if (!el.contains(document.activeElement) && outsideViewport(rect)) hide(el, state, rect)
  }
}

export function settleDisclosureReveals(container: HTMLElement) {
  for (const element of container.querySelectorAll<HTMLElement>('[data-scroll-reveal="entering"]')) {
    const state = states.get(element)
    if (state?.disclosure) show(element, state, false)
  }
}

function sharedObserver() {
  observer ??= new IntersectionObserver(entries => {
    const entering: { el: HTMLElement; state: State; rect: DOMRectReadOnly }[] = []
    const motionEnabled = !reduced()
    for (const entry of entries) {
      const el = entry.target as HTMLElement
      const state = states.get(el)
      if (!state) continue
      const focused = el.contains(document.activeElement)
      if (state.batchMode === 'far' && !focused) continue
      state.intersecting = entry.isIntersecting
      if (entry.isIntersecting || focused) {
        // A disclosure already animates entry; don't also start a staggered
        // rise for each visible row. Normal scroll entry resumes right after.
        if ((state.disclosure && el.closest('[data-date-disclosure-motion],[data-tree-disclosure-motion]')) ||
            (state.responsiveSeasonal && el.closest('[data-vocabulary-disclosure-motion],[data-hud-disclosure-motion]'))) {
          show(el, state, false)
          state.observed = true
          continue
        }
        if (!focused && motionEnabled && (state.outside || !state.observed) && typeof el.animate === 'function') {
          entering.push({ el, state, rect: entry.boundingClientRect })
          continue
        }
        // Keep an already running reveal intact on observer callbacks caused
        // by its own movement. Focus must always reveal the control instantly.
        show(el, state, !focused)
      } else if (!state.animation) {
        hide(el, state, entry.boundingClientRect)
      } else {
        const r = entry.boundingClientRect
        const h = entry.rootBounds?.height ?? document.documentElement.clientHeight
        if (r.bottom < -distance - 16 || r.top > h + distance + 16) hide(el, state, r)
      }
      state.observed = true
    }
    // One shared stagger for each batch of entering blocks. Sort by visual
    // row, then left-to-right. A bounded queue prevents slow reveals when
    // rapidly scrolling a large grid or navigating to another page.
    entering.sort((a, b) => {
      if (a.el.contains(b.el)) return -1
      if (b.el.contains(a.el)) return 1
      const row = Math.round(a.rect.top / 12) - Math.round(b.rect.top / 12)
      return row || a.rect.left - b.rect.left || a.rect.top - b.rect.top
    })
    if (entering.length) {
      const now = performance.now()
      // Dense lists do not compete with headers/footers for the long stagger
      // queue. Preserve the existing reveal curve and travel distance.
      let listIndex = 0
      let otherIndex = 0
      const isListMotion = (state: State) => state.list || (state.responsiveSeasonal && Boolean(document.body.dataset.seasonalEvent))
      const otherCount = entering.filter(item => !isListMotion(item.state)).length
      const firstDelay = Math.min(220, Math.max(0, lastStart + stagger - now))
      const step = Math.min(stagger, (maxDelay - firstDelay) / Math.max(1, otherCount - 1))
      entering.forEach(({ el, state }) => {
        const quick = state.responsiveSeasonal && Boolean(document.body.dataset.seasonalEvent)
        const delay = isListMotion(state) ? Math.min(listIndex++ * (quick ? 18 : listStagger), quick ? 48 : listMaxDelay) : firstDelay + otherIndex++ * step
        show(el, state, true, delay)
        state.observed = true
        if (!isListMotion(state)) lastStart = now + delay
      })
    }
  }, { rootMargin: '0px', threshold: 0 })
  return observer
}

function observeCard(el: HTMLElement, state: State, mode: 'individual' | 'near' | 'far') {
  if (mode === 'individual') {
    state.batchMode = undefined
    state.nearViewport = true
    observeListSize(el)
    // A mode change needs a fresh proximity result even if the old
    // subscription was already outside the preparation margin.
    paintObserver?.unobserve(el)
    observeListPaint(el)
    sharedObserver().observe(el)
    return
  }
  if (!state.batchMode) {
    sizes?.unobserve(el)
    delete el.dataset.revealPaint
  }
  state.batchMode = mode
  if (mode === 'far') {
    paintObserver?.unobserve(el)
    state.nearViewport = false
    delete el.dataset.revealNear
    observer?.unobserve(el)
    if (!el.contains(document.activeElement)) hide(el, state)
  } else {
    // Prepare nearby grid tiles without retaining an entire batch of layers.
    // Single-column lists keep their existing batch path: extra layers did
    // not improve their scrolling in the browser comparison.
    if (state.batchPrewarm) {
      observeListPaint(el)
    } else {
      paintObserver?.unobserve(el)
      delete el.dataset.revealNear
    }
    // Keep observing settled cards while their batch is near so a full exit
    // rearms the reveal, including when only one row moves offscreen.
    sharedObserver().observe(el)
  }
}

export const vScrollReveal: Directive<HTMLElement> = {
  mounted(el, binding) {
    if (binding.value === false || typeof IntersectionObserver === 'undefined') return
    const state: State = {
      observed: false,
      outside: false,
      paint: !!binding.modifiers.paint,
      surface: !!binding.modifiers.surface,
      disclosure: !!binding.modifiers.disclosure,
      list: !!binding.modifiers.list,
      intersecting: false,
      nearViewport: true,
      footer: !!binding.modifiers.footer,
      responsiveSeasonal: !!binding.modifiers.footer || !!binding.modifiers.list || !!binding.modifiers.paint ||
        el.classList.contains('vocabulary-controls') || el.hasAttribute('data-hud-motion-controls'),
      batchPrewarm: !!binding.modifiers.paint &&
        el.parentElement?.parentElement?.dataset.vocabularyLayout === 'grid',
      focus: () => show(el, state, false),
      blur: (event) => {
        if (!(event.relatedTarget instanceof Node) || !el.contains(event.relatedTarget)) {
          const rect = el.getBoundingClientRect()
          if (outsideViewport(rect)) hide(el, state, rect)
        }
      },
    }
    states.set(el, state)
    if (binding.value === 'immediate-if-visible' && !outsideViewport(el.getBoundingClientRect())) {
      state.observed = true
      show(el, state, false)
    } else el.dataset.scrollReveal = 'pending'
    if (state.list) {
      el.dataset.revealList = ''
      if (state.paint) {
        el.dataset.revealPaintList = ''
        state.leaveBatch = joinVocabularyBatch(el, mode => observeCard(el, state, mode))
        if (!state.leaveBatch) observeCard(el, state, 'individual')
      }
    }
    if (state.paint && !state.list) {
      observeListSize(el)
      observeListPaint(el)
      // Footer blocks reuse offscreen sizing without being treated as dense
      // vocabulary cards by hover/prewarming rules.
      if (!state.footer) el.dataset.revealPaintCard = ''
      else el.dataset.footerPaint = ''
    }
    el.addEventListener('focusin', state.focus)
    el.addEventListener('focusout', state.blur)
    count++
    if (!state.list || !state.paint) sharedObserver().observe(el)
  },
  updated(el, binding) {
    if (binding.value !== 'immediate-if-visible' || binding.oldValue === binding.value) return
    const state = states.get(el)
    if (state && !outsideViewport(el.getBoundingClientRect())) {
      state.observed = true
      show(el, state, false)
    }
  },
  beforeUnmount(el) {
    const state = states.get(el)
    if (!state) return
    state.animation?.cancel()
    el.removeEventListener('focusin', state.focus)
    el.removeEventListener('focusout', state.blur)
    observer?.unobserve(el)
    state.leaveBatch?.()
    if (state.paint) {
      sizes?.unobserve(el)
      paintObserver?.unobserve(el)
    }
    states.delete(el)
    delete el.dataset.scrollReveal
    delete el.dataset.revealPaint
    delete el.dataset.revealList
    delete el.dataset.revealNear
    delete el.dataset.revealPaintList
    delete el.dataset.revealPaintCard
    delete el.dataset.footerPaint
    el.style.removeProperty('--reveal-intrinsic-block')
    if (--count === 0) {
      observer?.disconnect()
      observer = undefined
      sizes?.disconnect()
      sizes = undefined
      paintObserver?.disconnect()
      paintObserver = undefined
      lastStart = -Infinity
    }
  },
}
