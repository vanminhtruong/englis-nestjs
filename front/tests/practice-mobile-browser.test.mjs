import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {dirname, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
test('practice modes accept continuous mobile input and touch actions in Chromium', {timeout:110000}, () => {
  execFileSync(process.execPath, ['tests/responsive-audit.mjs','--practice-mobile-only','--widths='+(process.env.PRACTICE_AUDIT_WIDTHS||'390'),'--height=800','--theme='+(process.env.PRACTICE_AUDIT_THEME||'light'),'--locale=en'], {cwd:root,stdio:'inherit',timeout:105000,windowsHide:true})
})
