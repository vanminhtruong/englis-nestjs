import { onBeforeUnmount, onMounted, watch } from 'vue'

export type StormDistance = 'near' | 'far'

// Sound is scheduled from the cloud animation, so a paused sky never drifts from its thunder.
export function useStormThunder(isMoving: () => boolean) {
  let context: AudioContext | undefined
  let noise: AudioBuffer | undefined
  let motion: MediaQueryList | undefined
  const voices = new Map<AudioBufferSourceNode, GainNode>()

  function unlock(event: Event) {
    if (!event.isTrusted || !isMoving() || document.hidden || motion?.matches) return
    const AudioClass = window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioClass) return
    try {
      context ??= new AudioClass()
      if (context.state !== 'running') void context.resume().catch(() => {})
    } catch { /* The cloud flashes also work in browsers with audio disabled. */ }
  }

  function stopThunder() {
    if (!context) return
    const now = context.currentTime
    for (const [source, gain] of voices) {
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, .012)
      source.stop(now + .05)
    }
  }

  function playThunder(distance: StormDistance) {
    if (!context || context.state !== 'running' || !isMoving() || document.hidden || motion?.matches) return
    if (!noise) {
      // A short, reusable low-frequency noise bed. Each roll has its own echo envelope.
      noise = context.createBuffer(1, 64000, 16000)
      const samples = noise.getChannelData(0)
      let body = 0
      for (let i = 0; i < samples.length; i++) {
        const air = Math.random() * 2 - 1
        body = .968 * body + .032 * air
        samples[i] = 3.4 * body + .16 * air
      }
    }

    const near = distance === 'near'
    const start = context.currentTime + (near ? .85 : 1.65) + Math.random() * .3
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = noise
    source.playbackRate.value = (near ? 1 : .87) + Math.random() * .08
    filter.type = 'lowpass'
    filter.Q.value = .55
    filter.frequency.setValueAtTime(near ? 920 : 410, start)
    filter.frequency.exponentialRampToValueAtTime(near ? 185 : 125, start + 3.3)

    const level = near ? .42 : .28
    const envelope = gain.gain
    envelope.setValueAtTime(0, start)
    envelope.linearRampToValueAtTime(level, start + (near ? .09 : .28))
    envelope.exponentialRampToValueAtTime(level * .33, start + .52)
    envelope.linearRampToValueAtTime(level * .74, start + .83)
    envelope.exponentialRampToValueAtTime(level * .21, start + 1.45)
    envelope.linearRampToValueAtTime(level * .38, start + 1.8)
    envelope.exponentialRampToValueAtTime(.0001, start + 3.45)

    source.connect(filter).connect(gain).connect(context.destination)
    voices.set(source, gain)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
    source.start(start)
    source.stop(start + 3.5)
  }

  watch(isMoving, moving => { if (!moving) stopThunder() })
  onMounted(() => {
    motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', stopThunder)
    document.addEventListener('pointerup', unlock, true)
    document.addEventListener('keydown', unlock, true)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('pointerup', unlock, true)
    document.removeEventListener('keydown', unlock, true)
    motion?.removeEventListener('change', stopThunder)
    stopThunder()
    if (context) void context.close().catch(() => {})
  })
  return playThunder
}
