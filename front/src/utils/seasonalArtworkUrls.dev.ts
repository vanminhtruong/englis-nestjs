// Vite can serve source artwork directly. Asking for glob keys builds one inventory
// without issuing a JavaScript import request for every event's image on a local F5.
const files = Object.keys(import.meta.glob('../assets/seasonal/**/*.{svg,webp}'))
export const seasonalArtworkUrls:Record<string,string> = Object.fromEntries(
  files.map(file => [file, import.meta.env.BASE_URL + 'src/' + file.slice(3)]),
)
