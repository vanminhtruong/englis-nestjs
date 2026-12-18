export const vocabularyAuditPinId = 'vocabulary-audit' as const

export const accountLinks = [
  { to: '/profile', label: 'profile', icon: 'profile', path: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM6 20a6 6 0 0 1 12 0' },
  { to: '/voice-settings', label: 'voiceSettings', icon: 'voice', path: 'M5 3v18m14-18v18M8 5h8v4H8zM8 11h8v4H8zM8 17h3v4H8z' },
  { to: '/favorites', label: 'favorites', icon: 'favorite', path: 'm12 2 3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01z' },
  { to: '/forgotten-words', label: 'forgottenWords', icon: 'review', path: 'M4 4h11a3 3 0 0 1 3 3v3M4 4v15a2 2 0 0 0 2 2h5M4 17h7m3-3a4 4 0 1 1-1 4m1-7v3h3' },
  { to: '/history', label: 'history', icon: 'history', path: 'M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z' },
  { to: '/learning-progress', label: 'learningProgress', icon: 'progress', path: 'M22 12h-4l-3 9L9 3l-3 9H2' },
  { to: '/history/vocabulary', label: vocabularyAuditPinId, icon: 'history', path: 'M4 5v5h5M4.4 10a8.5 8.5 0 1 1 .4 5M12 8v5l3 2' },
] as const

export type LinkId = typeof accountLinks[number]['label']
const defaults = {
  home: ['profile', 'favorites'],
  account: ['profile', 'voiceSettings'],
  vocabulary: ['favorites', 'forgottenWords'],
  practice: ['forgottenWords', 'learningProgress'],
  activity: ['learningProgress', 'history'],
} as const satisfies Record<string, readonly LinkId[]>
type Context = keyof typeof defaults
export type Choice = { from: Context; to: LinkId }
export const historyLimit = 24
export const pinSlots = [0, 1] as const
export type PinSlot = typeof pinSlots[number]
export type PinSlots = [LinkId | null, LinkId | null]

export interface Shortcuts {
  pinned: PinSlots
  recent: Choice[]
  home: Context
}

export function menuContext(path: string): Context {
  switch (path.split('/')[1]) {
    case 'practice': case 'srs': return 'practice'
    case 'vocabulary': case 'categories': case 'tags': case 'favorites': case 'forgotten-words': return 'vocabulary'
    case 'history': case 'learning-progress': return 'activity'
    case 'profile': case 'voice-settings': return 'account'
    default: return 'home'
  }
}

function isLink(value: unknown): value is LinkId {
  return accountLinks.some(item => item.label === value)
}

function isContext(value: unknown): value is Context {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(defaults, value)
}

export function normalizePins(value: unknown): PinSlots {
  // Legacy arrays and a single legacy pin keep their original slot order.
  const values = Array.isArray(value) ? value : [value]
  const first = isLink(values[0]) ? values[0] : null
  const second = isLink(values[1]) && values[1] !== first ? values[1] : null
  return [first, second]
}

// Keep the existing wire format for zero/one pins. A leading null explicitly
// reserves slot 1 for an automatic suggestion when slot 2 is pinned.
export function serializePins(pins: PinSlots): (LinkId | null)[] {
  return pins[1] !== null ? [...pins] : pins[0] !== null ? [pins[0]] : []
}

export function toggleShortcutPin(pins: PinSlots, id: LinkId, slot: PinSlot): PinSlots {
  const next: PinSlots = [...pins]
  const other: PinSlot = slot === 0 ? 1 : 0
  if (next[slot] === id) {
    next[slot] = null
  } else if (next[other] === id) {
    // Move to an empty slot or exchange two occupied slots.
    next[other] = next[slot]
    next[slot] = id
  } else {
    next[slot] = id
  }
  return next
}

export function decodeShortcuts(raw: string | null): Shortcuts {
  const empty: Shortcuts = { pinned: [null, null], recent: [], home: 'home' }
  if (!raw) return empty
  try {
    const value = JSON.parse(raw)
    if (!value || typeof value !== 'object') return empty
    // The previous menu saved the last expanded section. Use it for cold-start suggestions.
    const home = value.home ?? value.open
    return {
      home: isContext(home) ? home : 'home',
      pinned: normalizePins(value.pinned),
      recent: Array.isArray(value.recent)
        ? value.recent.slice(0, historyLimit).filter((entry: Choice | null) => entry && isContext(entry.from) && isLink(entry.to))
        : [],
    }
  } catch { return empty }
}

export function pickShortcuts(state: Shortcuts, path: string) {
  const context = menuContext(path)
  const preferred = defaults[context === 'home' ? state.home : context]
  const current = path.replace(/\/+$/, '')
  // Vocabulary audit only enters the collapsed menu when explicitly pinned.
  const candidates = accountLinks.filter(link => link.to !== current && link.label !== vocabularyAuditPinId)
  // Context defaults break ties. More recent selections carry more weight within the bounded history.
  const order = [...new Set<LinkId>([...preferred, ...accountLinks.map(link => link.label)])]
  candidates.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label))
  const scores = candidates.map(link => {
    let count = 0, overall = 0, contextual = 0
    state.recent.forEach((choice, index) => {
      if (choice.to !== link.label) return
      const weight = historyLimit - index
      count++
      overall += weight
      if (choice.from === context) contextual += weight
    })
    return { link, count, overall, contextual }
  })
  const pinned = normalizePins(state.pinned)
  const available = scores.filter(item => !pinned.includes(item.link.label))
  const habit = available.filter(item => item.count >= 2).sort((a, b) => b.overall - a.overall)[0]
  const first = accountLinks.find(link => link.label === pinned[0]) ?? habit?.link ?? available[0]!.link
  const second = accountLinks.find(link => link.label === pinned[1]) ??
    available.filter(item => item.link !== first).sort((a, b) => b.contextual - a.contextual)[0]!.link
  return [first, second]
}
