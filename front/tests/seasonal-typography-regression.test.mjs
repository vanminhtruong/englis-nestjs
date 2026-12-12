import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const audit=fileURLToPath(new URL('./responsive-audit.mjs',import.meta.url))
test('Seasonal typography, real Vietnamese glyphs, previews and reset',{timeout:110000},()=>{
  const theme=process.env.SEASONAL_FONT_THEME||'dark'
  const width=process.env.SEASONAL_FONT_WIDTH||'1280'
  const routes=process.env.SEASONAL_FONT_ROUTES||'/about'
  try{
    console.log(execFileSync(process.execPath,[audit,'--seasonal-font-only','--theme='+theme,'--widths='+width,'--locale=vi','--routes='+routes],{encoding:'utf8',timeout:105000,stdio:['ignore','pipe','pipe']}))
  }catch(error){console.error(error.stdout||'',error.stderr||'');throw error}
})
