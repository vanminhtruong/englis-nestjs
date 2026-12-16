// Verify the actual computed colors of both seasonal auth routes in a fresh browser.
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const chrome=['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
assert(chrome && globalThis.WebSocket,'Chrome/Edge and Node 22+ required')
const base='http://127.0.0.1:5251', debug='http://127.0.0.1:9461'
const temp=mkdtempSync(resolve(tmpdir(),'auth-theme-audit-')), children=[], pending=new Map()
let ws,seq=0
const pause=ms=>new Promise(r=>setTimeout(r,ms))
async function ready(url){for(let i=0;i<180;i++){try{if((await fetch(url)).ok)return}catch{}await pause(100)}throw Error('Local test unavailable')}
function send(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('Browser timeout: '+method))},15000)
    pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}})
    ws.send(JSON.stringify({id,method,params}))
  })
}
async function ev(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text)
  return r.result?.value
}
try{
  children.push(spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5251','--strictPort'],{cwd:root,windowsHide:true,stdio:'ignore'}))
  await ready(base)
  children.push(spawn(chrome,['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-allow-origins=*','--remote-debugging-port=9461','--user-data-dir='+resolve(temp,'profile'),'--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'}))
  await ready(debug+'/json/list')
  const tabs=await(await fetch(debug+'/json/list')).json()
  ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl)
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
  ws.onmessage=({data})=>{
    const m=JSON.parse(data)
    if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}
    else if(m.method==='Fetch.requestPaused'){
      const {requestId,request}=m.params
      if(request.url.startsWith(base+'/'))send('Fetch.continueRequest',{requestId}).catch(()=>{})
      else if(request.url.includes('/seasonal/state'))send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:base}],body:Buffer.from(JSON.stringify({serverNow:Date.now(),nextSyncAt:Date.now()+30000,active:null})).toString('base64')}).catch(()=>{})
      else send('Fetch.failRequest',{requestId,errorReason:'Aborted'}).catch(()=>{})
    }
  }
  await send('Runtime.enable');await send('Page.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('theme','dark');localStorage.setItem('locale','en');}catch(e){}"})

  let checked=0,bad=0
  const quick=process.argv.includes('--baseline')
  for(const [width,mobile] of (quick?[[390,true]]:[[320,true],[390,true],[1280,false]])){
    await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile})
    for(const route of (quick?['login']:['login','register'])){
      await send('Page.navigate',{url:base+'/'+route})
      const n=route==='login'?1:2
      for(let i=0;i<150;i++){if(await ev("document.querySelectorAll('.auth-card input[type=password]').length")===n)break;await pause(80)}
      for(const dark of [true,false]){
        await ev("document.documentElement.classList.toggle('dark',"+dark+")")
        for(const event of (quick?['','christmas']:['','christmas'])){
          await ev("(function(){const key='vocabmaster.seasonal-preview', v="+JSON.stringify(event)+ "; if(v)localStorage.setItem(key,v);else localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key,newValue:v||null}));})()")
          for(let i=0;i<65;i++){if((await ev("document.body.getAttribute('data-seasonal-event')||''"))===event)break;await pause(80)}
          assert.equal(await ev("document.body.getAttribute('data-seasonal-event')||''"),event)
          await pause(280)
          const states=await ev("JSON.stringify([...document.querySelectorAll('.auth-card [data-auth-form-field] input')].map((i)=>{const p=i.parentElement,b=p.querySelector('button[type=button]'),l=p.querySelector('[data-auth-field-icon] svg'),e=b?.querySelector('svg'),r=i.getBoundingClientRect(),q=b?.getBoundingClientRect(),s=l.getBoundingClientRect(),a=e?.getBoundingClientRect(),c=getComputedStyle(i);return {type:i.type,fieldWidth:r.width,leading:+(s.left-r.left).toFixed(1),trailing:a?+(r.right-a.right).toFixed(1):null,right:q?+(r.right-q.right).toFixed(1):null,lockGap:a?+(a.left-s.right).toFixed(1):null,rightPad:parseFloat(c.paddingRight),leftPad:parseFloat(c.paddingLeft),iconRight:s.right-r.left,hit:q?[q.width,q.height]:null,centerY:+(s.top+s.height/2-r.top-r.height/2).toFixed(1),eyeCenterY:q?+(a.top+a.height/2-r.top-r.height/2).toFixed(1):null,inputColor:c.color,inputBg:c.backgroundColor}}))")
          const parsed=JSON.parse(states)
          assert.equal(parsed.length,route==='login'?2:4)
          assert.equal(parsed.filter(x=>x.hit).length,n)
          for(const m of parsed){
            const ok=m.leading>=-0.5&&m.leading<=5&&m.leftPad>=m.iconRight+6&&Math.abs(m.centerY)<=1.5&&(!m.hit||
              (Math.abs(m.right)<=1&&Math.abs(m.trailing)<=1.5&&m.lockGap>=75&&m.hit[0]>=36&&m.hit[1]>=36&&Math.abs(m.eyeCenterY)<=1.5&&m.rightPad>=m.hit[0]+4))
            if(!ok)bad++
            if(quick||!ok||width===390&&event==='christmas')console.log(JSON.stringify({route,width,dark,event,ok,...m}))
            checked++
          }
          if(!quick){
            if(width===390&&!event){
              const clip=await ev("(()=>{const form=document.querySelector('.auth-card form');const items=[...form.querySelectorAll('[data-auth-form-field] input')]; const first=items[0],last=items.at(-1);first.scrollIntoView({block:'center'});const a=first.getBoundingClientRect(),b=last.getBoundingClientRect();return {x:Math.max(a.left-8,0),y:a.top+scrollY-27,width:a.width+16,height:b.bottom-a.top+41,scale:1}})()")
              await ev("(()=>{document.activeElement?.blur();for(const i of document.querySelectorAll('.auth-card input[type=password]')){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));}})()")
              await pause(1075)
              const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:88,clip,captureBeyondViewport:true})
              writeFileSync('E:/work/vocab-auth-eye-'+route+'-'+(dark?'dark':'light')+'.jpg',Buffer.from(shot.data,'base64'))
            }
            await ev("window.__passQA=[...document.querySelectorAll('.auth-card input[type=password]')]")
            for(let j=0;j<n;j++){
              await ev("(()=>{ window.__authSeen=window.__authSeen||0; const i=window.__passQA["+j+"]; i.value='Test-only-123'; i.dispatchEvent(new Event('input',{bubbles:true})); i.parentElement.querySelector('button[type=button]').focus(); i.form.addEventListener('submit',()=>window.__authSeen++,{once:true}) })()")
              assert(await ev("document.activeElement === window.__passQA["+j+"].parentElement.querySelector('button[type=button]')"))
              await send('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32,text:' '})
              await send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32})
              await pause(75)
              assert.equal(await ev("window.__passQA["+j+"].type"),'text')
              assert.equal(await ev("window.__passQA["+j+"].value"),'Test-only-123')
              const v=await ev("(()=>{const i=window.__passQA["+j+"], b=i.parentElement.querySelector('button[type=button]');return [b.type,b.title,b.getAttribute('aria-label'),window.__authSeen]})()")
              assert.equal(v[0],'button');assert(v[2]&&v[1]===v[2]);assert.equal(v[3],0)
              await ev("window.__passQA["+j+"].parentElement.querySelector('button[type=button]').click()")
              assert.equal(await ev("window.__passQA["+j+"].type"),'password')
            }
          }
        }
      }
    }
  }
  console.log((quick?'BASELINE':'RESULT')+' fields='+checked+' invalid='+bad)
  if(!quick)assert.equal(bad,0,'Icons are not aligned to the leading and trailing edges')
}finally{
  try{ws?.close()}catch{}
  for(const child of children.reverse())if(child.pid){try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true})}catch{try{child.kill()}catch{}}}
  try{rmSync(temp,{recursive:true,force:true})}catch{}
}
