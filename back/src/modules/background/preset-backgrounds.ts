// Preset URLs are stored in vocabulary records and in older browser preferences.
export const repairedPresets = [
  {
    name: 'LA Arts District',
    url: '/preset-backgrounds/la-arts-district.webp',
    photoIds: ['1460881680093-7f08e0e78c2f'],
  },
  {
    name: 'Bukchon Hanok',
    url: '/preset-backgrounds/bukchon-hanok.webp',
    photoIds: ['1534274988757-a28bf1a57c17', '1555834290-6b4aca55719f'],
  },
  {
    name: 'NYC Night Rain',
    url: '/preset-backgrounds/nyc-night-rain.webp',
    photoIds: ['1517911041065-4c8c3e6e5a5a'],
  },
  {
    name: 'Gingerbread House',
    url: '/preset-backgrounds/gingerbread-house.webp',
    photoIds: ['1512389142860-9c449e58a814'],
  },
  {
    name: 'Easter Garden',
    url: '/preset-backgrounds/easter-garden.webp',
    photoIds: ['1455659817273-f96807779a8a', '1462275646964-a0e3571f4f7d'],
  },
  {
    name: 'Christmas Candles',
    url: '/preset-backgrounds/christmas-candles.webp',
    photoIds: ['1512389142860-9c449e58a814'],
  },
];

export function legacyPresetUrl(photoId: string): string {
  return `https://images.unsplash.com/photo-${photoId}?w=1920&q=80`;
}

const replacements = new Map<string, string>();
for (const preset of repairedPresets) {
  for (const id of preset.photoIds) {
    const oldUrl = legacyPresetUrl(id);
    // Gingerbread House was the final catalog entry for its shared candle URL.
    if (!replacements.has(oldUrl)) replacements.set(oldUrl, preset.url);
  }
}

export function normalizePresetUrl<T extends string | null | undefined>(value: T): T | string {
  return typeof value === 'string' ? replacements.get(value) ?? value : value;
}
