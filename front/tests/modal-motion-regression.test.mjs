import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const audit=fileURLToPath(new URL('./responsive-audit.mjs',import.meta.url))
for (const [theme,width] of [['light','1280'],['dark','1280']].filter(([theme])=>!process.env.MODAL_QA_THEME||process.env.MODAL_QA_THEME===theme)) test(theme+' '+width+' palette and shared modal motion',{timeout:100000},()=>{
  try {
    console.log(execFileSync(process.execPath,[audit,'--modal-motion-only','--theme='+theme,'--widths='+width],{encoding:'utf8',timeout:95000,stdio:['ignore','pipe','pipe']}))
  } catch(error) {
    console.error(error.stdout||'',error.stderr||'');throw error
  }
})
