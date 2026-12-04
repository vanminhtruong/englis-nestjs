// Vite resolves these files to their content-hashed URLs in the published build.
export const seasonalArtworkUrls = import.meta.glob<string>([
  '../assets/seasonal/*.webp',
  '../assets/seasonal/header/*.webp',
  '../assets/seasonal/brand/*-brand.webp',
  '../assets/seasonal/actions/*-actions.webp',
  '../assets/seasonal/spinners/*.webp',
  '../assets/seasonal/footer-menu/*.webp',
  '../assets/seasonal/newsletter/*.webp',
  '../assets/seasonal/motifs/*-motifs.webp',
  '../assets/seasonal/hanging/*.webp',
  '../assets/seasonal/*-frame.svg',
  '../assets/seasonal/photo-frames/*.webp',
  '../assets/seasonal/organic-frames/*.webp',
  '../assets/seasonal/decorated-frames/*.webp',
  '../assets/seasonal/*-frame-{left,right}.svg',
], { eager: true, import: 'default', query: '?url' })
