import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('Typography across all primary routes, mobile dark theme and actual multilingual glyphs', { timeout: 110000 }, () => {
  execFileSync(process.execPath, [
    fileURLToPath(new URL('./responsive-audit.mjs', import.meta.url)),
    '--typography-only', '--widths=390', '--theme=dark', '--locale=vi'
  ], { stdio: 'inherit', timeout: 105000 })
})
