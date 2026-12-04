import { seasonalArtworkUrls } from './seasonalArtworkUrls'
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

export function seasonalIllustration(id: SeasonalEvent['id']): string | undefined {
  return seasonalArtworkUrls[`../assets/seasonal/${id}.webp`]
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

function seasonalNewsletter(id: SeasonalEvent['id']) {
  const email = seasonalArtworkUrls[`../assets/seasonal/newsletter/${id}-email.webp`]
  const arrow = seasonalArtworkUrls[`../assets/seasonal/newsletter/${id}-arrow.webp`]
  const badge = seasonalArtworkUrls[`../assets/seasonal/newsletter/${id}-badge.webp`]
  return email && arrow && badge ? { email, arrow, badge } : undefined
}

export function seasonalUiArtwork(id: SeasonalEvent['id']): SeasonalUiArtwork {
  const motif = seasonalMotifArtwork(id)
  const position = languageSelectionMotif[id] * 100 / Math.max(1, seasonalDecor[id].motifs.length - 1)
  return {
    navigation: seasonalArtworkUrls[`../assets/seasonal/header/${id}-header.webp`],
    menu: seasonalArtworkUrls[`../assets/seasonal/header/${id}-menu.webp`],
    brand: seasonalArtworkUrls[`../assets/seasonal/brand/${id}-brand.webp`],
    actions: seasonalArtworkUrls[`../assets/seasonal/actions/${id}-actions.webp`],
    newsletter: seasonalNewsletter(id),
    footerMenu: seasonalArtworkUrls[`../assets/seasonal/footer-menu/${id}.webp`],
    spinner: seasonalArtworkUrls[`../assets/seasonal/spinners/${id}.webp`],
    languageSelection: motif ? { src: motif, position: `${position}% center` } : undefined,
  }
}

export function seasonalMotifArtwork(id: SeasonalEvent['id']): string | undefined {
  return seasonalArtworkUrls[`../assets/seasonal/motifs/${id}-motifs.webp`]
}

export function seasonalHangingArtwork(id: SeasonalEvent['id']): string | undefined {
  return seasonalArtworkUrls[`../assets/seasonal/hanging/${id}.webp`]
}

// Realistic frame assets are separate from the original vector fallback.
function photoFrame(id: SeasonalEvent['id'], variant: string): string | undefined {
  const artworkId = id === 'vietnamWomensDay' ? 'womensDay' : id
  return seasonalArtworkUrls[`../assets/seasonal/decorated-frames/${id}-${variant}.webp`]
    ?? seasonalArtworkUrls[`../assets/seasonal/organic-frames/${artworkId}-${variant}.webp`]
    ?? seasonalArtworkUrls[`../assets/seasonal/photo-frames/${id}-${variant}.webp`]
}

export function seasonalBottomFrame(id: SeasonalEvent['id']): string | undefined {
  return photoFrame(id, 'frame-bottom') ?? seasonalFrame(id)
}

export function seasonalFrame(id: SeasonalEvent['id']): string | undefined {
  return photoFrame(id, 'frame') ?? seasonalArtworkUrls[`../assets/seasonal/${id}-frame.svg`]
}

export function seasonalCornerFrame(id: SeasonalEvent['id']): string | undefined {
  return photoFrame(id, 'corners')
}

// Dedicated SVG tiles allow Chrome Android to paint each vertical rail with
// repeat-y directly; no viewport-sized rotated pseudo-element is required.
export function seasonalVerticalFrame(id: SeasonalEvent['id'], side: 'left' | 'right'): string | undefined {
  return photoFrame(id, `frame-${side}`) ?? seasonalArtworkUrls[`../assets/seasonal/${id}-frame-${side}.svg`]
}

export function seasonalScene(id: SeasonalEvent['id']): string | undefined {
  return seasonalArtworkUrls[`../assets/seasonal/${id}-scene.webp`]
}
