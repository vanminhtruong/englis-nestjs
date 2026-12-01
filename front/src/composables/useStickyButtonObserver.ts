import { ref, onMounted, onBeforeUnmount, watch, type Ref } from 'vue'

// Track the original create action, not the entire (potentially tall) filter
// panel. The sticky header obscures content before it leaves the viewport.
export function useStickyButtonObserver(targetRef: Ref<HTMLElement | null>) {
  const showStickyAddButton = ref(false)
  const controlsAbove = ref(false)
  let frame = 0
  let observer: ResizeObserver | undefined
  let header: HTMLElement | null = null
  let visibility: IntersectionObserver | undefined
  let farAbove = false
  let resumeScrollY = Infinity
  // Keep using the exact header and button geometry near the transition.
  const observationMargin = 128

  function update() {
    frame = 0
    const controls = targetRef.value
    if (!controls) {
      showStickyAddButton.value = false
      controlsAbove.value = false
      return
    }
    const nextHeader = document.querySelector<HTMLElement>('.seasonal-header')
    if (nextHeader !== header) {
      if (header) observer?.unobserve(header)
      header = nextHeader
      if (header) observer?.observe(header)
    }
    const top = Math.max(0, header?.getBoundingClientRect().bottom ?? 0, window.visualViewport?.offsetTop ?? 0)
    const action = controls.querySelector<HTMLElement>('[data-sticky-source]') ?? controls
    const controlRect = controls.getBoundingClientRect()
    const actionRect = action === controls ? controlRect : action.getBoundingClientRect()
    controlsAbove.value = controlRect.bottom <= top
    const mobile = window.innerWidth < 768
    const viewportBottom = (window.visualViewport?.offsetTop ?? 0) + (window.visualViewport?.height ?? window.innerHeight)
    const distance = window.scrollY
    resumeScrollY = distance + Math.max(controlRect.bottom, actionRect.bottom) + observationMargin
    const actionHidden = actionRect.bottom <= top || (mobile && actionRect.top >= viewportBottom)
    // If the original button is outside the usable viewport, show the
    // replacement promptly after a short mobile scroll.
    showStickyAddButton.value = distance > (mobile ? 24 : 0) && actionRect.height > 0 && actionHidden
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  function onScroll() {
    // Once both original controls are far above, their geometry cannot affect
    // this scroll frame. Resume near them; resize/viewport observers still
    // refresh immediately when the layout changes, regardless of theme.
    if (
      farAbove && controlsAbove.value && showStickyAddButton.value &&
      window.scrollY > resumeScrollY
    ) return
    queue()
  }
  watch(targetRef, (next, previous) => {
    farAbove = false
    if (previous) {
      observer?.unobserve(previous)
      visibility?.unobserve(previous)
    }
    if (next) {
      observer?.observe(next)
      visibility?.observe(next)
    }
    queue()
  }, { flush: 'post' })
  onMounted(() => {
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(queue)
      if (targetRef.value) observer.observe(targetRef.value)
      observer.observe(document.body)
    }
    if (typeof IntersectionObserver !== 'undefined') {
      visibility = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.target !== targetRef.value) continue
          farAbove = !entry.isIntersecting &&
            entry.boundingClientRect.bottom < (entry.rootBounds?.top ?? 0)
          queue()
        }
      }, { rootMargin: `${observationMargin}px 0px 0px` })
      if (targetRef.value) visibility.observe(targetRef.value)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', queue, { passive: true })
    window.visualViewport?.addEventListener('resize', queue)
    window.visualViewport?.addEventListener('scroll', queue)
    queue()
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', queue)
    window.visualViewport?.removeEventListener('resize', queue)
    window.visualViewport?.removeEventListener('scroll', queue)
    observer?.disconnect()
    visibility?.disconnect()
    if (frame) cancelAnimationFrame(frame)
  })
  return { showStickyAddButton, controlsAbove }
}
