/**
 * Preserve the existing seasonal SVG artwork while making native vertical
 * repeat tiles. A vertical background avoids a viewport-height, 90deg-rotated
 * pseudo-element that may lose painted pixels while Chrome Android scrolls.
 *
 * Run: node scripts/generate-seasonal-frame-rails.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'seasonal')
const sources = readdirSync(directory).filter(name => /^[\w-]+-frame\.svg$/.test(name))

if (!sources.length) throw new Error('No seasonal frame SVG assets found')

for (const source of sources) {
  const svg = readFileSync(join(directory, source), 'utf8').trim()
  const match = svg.match(/^<svg\b[^>]*\bviewBox="0 0 240 32"[^>]*>([\s\S]*)<\/svg>$/)
  if (!match) throw new Error('Unexpected frame dimensions or SVG structure: ' + source)
  const artwork = match[1]
  for (const [side, rotation] of [
    ['left', 'translate(0 240) rotate(-90)'],
    ['right', 'translate(32 0) rotate(90)'],
  ]) {
    const output = source.replace(/\.svg$/, '-' + side + '.svg')
    const rotatedSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="240" viewBox="0 0 32 240">' +
      '<g transform="' + rotation + '">' + artwork + '</g></svg>\n'
    writeFileSync(join(directory, output), rotatedSvg, 'utf8')
  }
}

console.log('Generated ' + sources.length * 2 + ' exact vertical SVG frame tiles')
