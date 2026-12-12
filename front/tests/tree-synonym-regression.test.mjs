import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('vocabulary tree synonym synchronization in the real SPA on desktop and mobile', { timeout: 110000 }, () => {
  execFileSync(process.execPath, [
    fileURLToPath(new URL('./responsive-audit.mjs', import.meta.url)),
    '--tree-synonym-only', '--widths=1280,390', '--theme=both', '--locale=en'
  ], { stdio: 'inherit', timeout: 105000 })
})
