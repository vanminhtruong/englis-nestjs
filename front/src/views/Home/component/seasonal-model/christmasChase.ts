export const CHRISTMAS_LAMPS = 47
export const CHASE_STEP_MS = 340
export const BLINK_PERIOD_MS = 1460
export type ChristmasLightMode = 'steady'|'chase'|'blink'

export interface ChaseCue {
  order: number
  gain: number
}

const ease = (value:number) => {
  const t = Math.max(0, Math.min(1, value))
  return t*t*(3-2*t)
}

// One source at a time. A brief dark pause between lamps separates the pulses;
// the soft rise and fall preserve the feeling of a physical set of lights.
export function christmasCue(elapsed:number): ChaseCue {
  const slot=Math.floor(elapsed/CHASE_STEP_MS)
  const phase=elapsed-slot*CHASE_STEP_MS
  const gain=ease(phase/52)*ease((CHASE_STEP_MS-77-phase)/84)
  return {order:slot%CHRISTMAS_LAMPS+1,gain}
}

export const nextChristmasMode = (mode:ChristmasLightMode):ChristmasLightMode =>
  mode==='steady' ? 'chase' : mode==='chase' ? 'blink' : 'steady'

export const christmasCycle = (mode:ChristmasLightMode) =>
  mode==='chase' ? CHASE_STEP_MS*CHRISTMAS_LAMPS : BLINK_PERIOD_MS

export function lightsCue(mode:ChristmasLightMode,elapsed:number):ChaseCue|undefined {
  if(mode==='steady') return undefined
  if(mode==='chase') return christmasCue(elapsed)
  const phase=elapsed%BLINK_PERIOD_MS
  // All fairy bulbs share one pulse, below one flash per second. The topper
  // is a separate, steady source. Negative order means the whole string.
  return {order:-1,gain:ease(phase/226)*ease((1080-phase)/304)}
}
