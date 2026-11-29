import type { Directive } from 'vue'

type Mode = 'individual' | 'near' | 'far'
type Listener = (mode: Mode) => void
interface Batch {
  listeners: Set<Listener>
  mode?: Mode
  near?: boolean
  width?: number
  height: number
  reservedHeight?: number
}

const batches = new WeakMap<HTMLElement, Batch>()
let bounds: IntersectionObserver | undefined
let sizes: ResizeObserver | undefined

function getBatch(el: HTMLElement) {
  let batch = batches.get(el)
  if (!batch) {
    batch = { listeners: new Set(), height: 0 }
    batches.set(el, batch)
  }
  return batch
}

function sync(el: HTMLElement, batch: Batch) {
  if (batch.width === undefined || (batch.width > 0 && batch.near === undefined)) return
  // Outside desktop Christmas the wrapper uses display:contents and has no box.
  const mode = !batch.width || !batch.height ? 'individual' : batch.near ? 'near' : 'far'
  if (mode === 'far') {
    if (batch.reservedHeight !== batch.height) {
      batch.reservedHeight = batch.height
      el.style.containIntrinsicBlockSize = `auto ${batch.height}px`
    }
    if (!el.hasAttribute('data-vocab-far')) el.setAttribute('data-vocab-far', '')
  } else {
    if (el.hasAttribute('data-vocab-far')) el.removeAttribute('data-vocab-far')
  }
  if (mode === batch.mode) return
  batch.mode = mode
  batch.listeners.forEach(notify => notify(mode))
}

export function joinVocabularyBatch(card: HTMLElement, notify: Listener) {
  const parent = card.parentElement
  if (!parent?.hasAttribute('data-vocabulary-batch')) return
  const batch = getBatch(parent)
  batch.listeners.add(notify)
  if (batch.mode) notify(batch.mode)
  return () => batch.listeners.delete(notify)
}

function invalidate(el: HTMLElement) {
  // Allow a differently wrapped or edited group to establish its natural
  // height before the browser can use its previous intrinsic size again.
  if (!el.hasAttribute('data-vocab-far')) return
  el.removeAttribute('data-vocab-far')
  sizes?.unobserve(el)
  sizes?.observe(el)
}

export const vVocabularyBatch: Directive<HTMLElement, readonly unknown[]> = {
  mounted(el) {
    const batch = getBatch(el)
    if (typeof IntersectionObserver === 'undefined' || typeof ResizeObserver === 'undefined') {
      batch.width = 0
      sync(el, batch)
      return
    }
    const onBounds: IntersectionObserverCallback = entries => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement
        const batch = batches.get(target)
        if (!batch) continue
        batch.near = entry.isIntersecting
        sync(target, batch)
      }
    }
    const observer = bounds ??= new IntersectionObserver(onBounds, { rootMargin: '640px 0px' })
    sizes ??= new ResizeObserver(entries => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement
        const batch = batches.get(target)
        if (!batch) continue
        const { width, height } = entry.contentRect
        const staleWidth = batch.width !== width && target.hasAttribute('data-vocab-far')
        batch.width = width
        batch.height = height
        sync(target, batch)
        if (staleWidth) invalidate(target)
      }
    })
    observer.observe(el)
    sizes.observe(el)
  },
  updated(el, { value, oldValue }) {
    if (value !== oldValue) invalidate(el)
  },
  beforeUnmount(el) {
    bounds?.unobserve(el)
    sizes?.unobserve(el)
    batches.delete(el)
  },
}
