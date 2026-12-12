import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('Home hero copy over optional pattern in real SPA on desktop and mobile', { timeout: 110000 }, () => {
  execFileSync(process.execPath, [
    fileURLToPath(new URL('./responsive-audit.mjs', import.meta.url)),
    '--home-hero-contrast', '--routes=/', '--widths=1280,390', '--theme=both', '--locale=en'
  ], { stdio: 'inherit', timeout: 105000 })
})
