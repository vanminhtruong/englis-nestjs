// Native top-layer dialogs must remain open (and the page inert) until
// their exit animation finishes. The CSS duration is the single source
// of truth; reduced motion resolves immediately.
const pending = new WeakMap<HTMLDialogElement, Promise<void>>()

export function animateNativeModalExit(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open || !dialog.isConnected) return Promise.resolve()
  const existing = pending.get(dialog)
  if (existing) return existing

  dialog.setAttribute('data-app-modal-closing', '')
  const animation = dialog.getAnimations().find(
    (item): item is CSSAnimation => item instanceof CSSAnimation && item.animationName === 'app-modal-fall',
  )
  if (!animation) {
    dialog.removeAttribute('data-app-modal-closing')
    return Promise.resolve()
  }

  const endTime = animation.effect?.getComputedTiming().endTime
  const duration = typeof endTime === 'number' ? endTime : 220
  const motion = new Promise<void>((resolve) => {
    // The safety deadline also handles a suspended document or an animation
    // cancelled by route teardown. Never leave a native dialog stuck open.
    const timer = window.setTimeout(resolve, Math.min(1000, duration + 80))
    const finish = () => { window.clearTimeout(timer); resolve() }
    void animation.finished.then(finish, finish)
  }).finally(() => {
    pending.delete(dialog)
    dialog.removeAttribute('data-app-modal-closing')
  })
  pending.set(dialog, motion)
  return motion
}

export function cancelNativeModalExit(dialog: HTMLDialogElement) {
  dialog.removeAttribute('data-app-modal-closing')
}
