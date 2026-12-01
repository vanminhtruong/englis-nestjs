import type { ComputedRef, InjectionKey } from 'vue'
import type { SeasonalEvent } from './seasonalCalendar'

type Motion = 'snow' | 'spark' | 'petal' | 'float' | 'confetti' | 'bat'

interface SeasonalDecor {
  action: string
  ornament: string
  particles: Motion
  glyphs: readonly string[]
  motifs: readonly string[]
}

export const seasonalDecor = {
  newYear: { action: '🎆', ornament: '✦', particles: 'confetti', glyphs: ['✦', '▰', '✧'], motifs: ["🎆","🎇","🥂","🎉","🎊","🕛","✨"] },
  tet: { action: '🧧', ornament: '🏮', particles: 'float', glyphs: ['🏮', '✿', '◇'], motifs: ["🧧","🏮","🌸","🌼","🍊","🐉","🧨"] },
  womensDay: { action: '🌷', ornament: '🌸', particles: 'petal', glyphs: ['✿', '❀', '✦'], motifs: ["💐","🌷","🌹","🎀","🦋","🌸","💝"] },
  hungKings: { action: '◈', ornament: '❋', particles: 'float', glyphs: ['◇', '✧', '❋'], motifs: ["🥁","⛰️","🌾","🏛️","🪷","🕊️","🌿"] },
  aprilMay: { action: '★', ornament: '🪷', particles: 'confetti', glyphs: ['★', '▰', '✦'], motifs: ["🇻🇳","🕊️","⭐","🪷","🌾","🎊","🌿"] },
  nationalDay: { action: '🇻🇳', ornament: '✦', particles: 'spark', glyphs: ['★', '✧', '✦'], motifs: ["🇻🇳","⭐","🕊️","🎈","🎆","🪷","🎊"] },
  midAutumn: { action: '🏮', ornament: '🌙', particles: 'float', glyphs: ['✧', '☾', '★'], motifs: ["🏮","🌕","🐇","🥮","⭐","🐉","☁️"] },
  vietnamWomensDay: { action: '🪷', ornament: '🌸', particles: 'petal', glyphs: ['❀', '✿', '◇'], motifs: ["🪷","🌷","🌸","💐","🎁","🦋","🎀"] },
  halloween: { action: '🎃', ornament: '🦇', particles: 'bat', glyphs: ['🦇', '✧', '✦'], motifs: ["🎃","👻","🦇","🕸️","🕷️","🧙","🍬"] },
  teachersDay: { action: '📚', ornament: '✎', particles: 'float', glyphs: ['◇', '✦', '✎'], motifs: ["📚","✏️","💐","🍎","🎓","📖","🖋️"] },
  christmas: { action: '🎅', ornament: '🎄', particles: 'snow', glyphs: ['❄', '•', '❅'], motifs: ["🎅","🎄","🎁","🦌","🧦","🔔","⛄","🛷","🍭","❄️"] },
} as const satisfies Record<SeasonalEvent['id'], SeasonalDecor>

const illustrations = import.meta.glob('../assets/seasonal/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

export function seasonalIllustration(id: SeasonalEvent['id']): string | undefined {
  return illustrations[`../assets/seasonal/${id}.webp`]
}

interface SeasonalUiArtwork {
  navigation?: string
  menu?: string
  brand?: string
  actions?: string
  spinner?: string
  newsletter?: { email: string; arrow: string; badge: string }
  footerMenu?: string
  languageSelection?: { src: string; position: string }
}

export const seasonalUiArtworkKey: InjectionKey<ComputedRef<SeasonalUiArtwork | undefined>> =
  Symbol('seasonal UI artwork')

const headerIcons = import.meta.glob('../assets/seasonal/header/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

const brandArtwork = import.meta.glob('../assets/seasonal/brand/*-brand.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

const actionArtwork = import.meta.glob('../assets/seasonal/actions/*-actions.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

const spinnerArtwork = import.meta.glob('../assets/seasonal/spinners/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

// Choose a distinct silhouette from each event's existing motif strip.
const languageSelectionMotif = {
  newYear: 0, // Fireworks
  tet: 0, // Red envelope
  womensDay: 0, // Bouquet
  hungKings: 0, // Drum
  aprilMay: 1, // Dove
  nationalDay: 0, // Flag
  midAutumn: 0, // Lantern
  vietnamWomensDay: 0, // Lotus
  halloween: 0, // Pumpkin
  teachersDay: 0, // Books
  christmas: 1, // Fir tree
} satisfies Record<SeasonalEvent['id'], number>

const footerMenuArtwork = import.meta.glob('../assets/seasonal/footer-menu/*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>

const newsletterArtwork = import.meta.glob('../assets/seasonal/newsletter/*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>

function seasonalNewsletter(id: SeasonalEvent['id']) {
  const email = newsletterArtwork[`../assets/seasonal/newsletter/${id}-email.webp`]
  const arrow = newsletterArtwork[`../assets/seasonal/newsletter/${id}-arrow.webp`]
  const badge = newsletterArtwork[`../assets/seasonal/newsletter/${id}-badge.webp`]
  return email && arrow && badge ? { email, arrow, badge } : undefined
}

export function seasonalUiArtwork(id: SeasonalEvent['id']): SeasonalUiArtwork {
  const motif = seasonalMotifArtwork(id)
  const position = languageSelectionMotif[id] * 100 / Math.max(1, seasonalDecor[id].motifs.length - 1)
  return {
    navigation: headerIcons[`../assets/seasonal/header/${id}-header.webp`],
    menu: headerIcons[`../assets/seasonal/header/${id}-menu.webp`],
    brand: brandArtwork[`../assets/seasonal/brand/${id}-brand.webp`],
    actions: actionArtwork[`../assets/seasonal/actions/${id}-actions.webp`],
    newsletter: seasonalNewsletter(id),
    footerMenu: footerMenuArtwork[`../assets/seasonal/footer-menu/${id}.webp`],
    spinner: spinnerArtwork[`../assets/seasonal/spinners/${id}.webp`],
    languageSelection: motif ? { src: motif, position: `${position}% center` } : undefined,
  }
}

const motifArtwork = import.meta.glob('../assets/seasonal/motifs/*-motifs.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

export function seasonalMotifArtwork(id: SeasonalEvent['id']): string | undefined {
  return motifArtwork[`../assets/seasonal/motifs/${id}-motifs.webp`]
}

const hangingArtwork = import.meta.glob('../assets/seasonal/hanging/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

export function seasonalHangingArtwork(id: SeasonalEvent['id']): string | undefined {
  return hangingArtwork[`../assets/seasonal/hanging/${id}.webp`]
}

const frames = import.meta.glob('../assets/seasonal/*-frame.svg', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

// Realistic frame assets are separate from the original vector fallback.
const photoFrames = import.meta.glob('../assets/seasonal/photo-frames/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

const organicFrames = import.meta.glob('../assets/seasonal/organic-frames/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

const decoratedFrames = import.meta.glob('../assets/seasonal/decorated-frames/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

function photoFrame(id: SeasonalEvent['id'], variant: string): string | undefined {
  const artworkId = id === 'vietnamWomensDay' ? 'womensDay' : id
  return decoratedFrames[`../assets/seasonal/decorated-frames/${id}-${variant}.webp`]
    ?? organicFrames[`../assets/seasonal/organic-frames/${artworkId}-${variant}.webp`]
    ?? photoFrames[`../assets/seasonal/photo-frames/${id}-${variant}.webp`]
}

export function seasonalBottomFrame(id: SeasonalEvent['id']): string | undefined {
  return photoFrame(id, 'frame-bottom') ?? seasonalFrame(id)
}

export function seasonalFrame(id: SeasonalEvent['id']): string | undefined {
  return photoFrame(id, 'frame') ?? frames[`../assets/seasonal/${id}-frame.svg`]
}

export function seasonalCornerFrame(id: SeasonalEvent['id']): string | undefined {
  return photoFrame(id, 'corners')
}

// Dedicated SVG tiles allow Chrome Android to paint each vertical rail with
// repeat-y directly; no viewport-sized rotated pseudo-element is required.
const verticalFrames = import.meta.glob('../assets/seasonal/*-frame-{left,right}.svg', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>

export function seasonalVerticalFrame(id: SeasonalEvent['id'], side: 'left' | 'right'): string | undefined {
  return photoFrame(id, `frame-${side}`) ?? verticalFrames[`../assets/seasonal/${id}-frame-${side}.svg`]
}

export function seasonalScene(id: SeasonalEvent['id']): string | undefined {
  return illustrations[`../assets/seasonal/${id}-scene.webp`]
}
