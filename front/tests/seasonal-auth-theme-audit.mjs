// Verify the actual computed colors of both seasonal auth routes in a fresh browser.
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const chrome=['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
assert(chrome && globalThis.WebSocket,'Chrome/Edge and Node 22+ required')
const base='http://127.0.0.1:5224', debug='http://127.0.0.1:9384'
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
const ids=['newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','halloween','teachersDay','christmas']
const readState=`(()=>{
  const a=document.querySelector('.auth-layout'),s=a?.querySelector('.auth-shell'),c=a?.querySelector('.auth-card'),h=a?.querySelector('.auth-holiday'),p=a?.querySelector('.auth-holiday-photo img,.auth-recovery-landscape img'),e=a?.querySelector('.auth-holiday-emblem img,.auth-recovery-occasion img'),recovery=a?.classList.contains('auth-layout--recovery')
  if(!c?.querySelector('form'))return null
  const cv=document.createElement('canvas');cv.width=cv.height=1;const ctx=cv.getContext('2d')
  const rgb=el=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=getComputedStyle(el).backgroundColor;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data]}
  const rect=s.getBoundingClientRect(),form=c.querySelector('form')
  return {recovery,centered:getComputedStyle(s).flexDirection==='column'&&!h,steps:a.querySelectorAll('.recovery-step').length,current:a.querySelectorAll('.recovery-step[aria-current="step"]').length,occasion:a.querySelector('.auth-recovery-occasion')?rgb(a.querySelector('.auth-recovery-occasion')):null,event:a.getAttribute('data-auth-season'),dark:document.documentElement.classList.contains('dark'),card:rgb(c),shell:rgb(s),holiday:h?rgb(h):null,photo:!!p?.naturalWidth,emblem:!!e?.naturalWidth,filter:p?getComputedStyle(p).filter:null,fields:form.querySelectorAll('input:not([type="checkbox"])').length,submit:!!form.querySelector('button[type=submit]'),overflow:document.documentElement.scrollWidth>innerWidth+1||rect.left<0||rect.right>innerWidth+1,columns:getComputedStyle(s).gridTemplateColumns.split(' ').length}
})()`
async function state(event,dark){
  for(let i=0;i<100;i++){try{const r=await ev(readState);if(r&&r.event===event&&r.dark===dark&&(!event||(r.photo&&r.emblem)))return r}catch{}await pause(65)}
  throw Error('Expected auth theme not rendered: '+event+'/'+dark)
}
function verify(r,event,dark,width,route){
  assert.equal(r.event,event)
  assert.equal(r.dark,dark)
  assert(r.submit&&r.fields===(route==='login'?2:route==='register'?4:1),'Form fields changed')
  assert(!r.overflow,'Horizontal overflow')
  if(route==='forgot-password'){
    assert(r.recovery&&r.centered&&r.steps===3&&r.current===1,'Recovery layout or step indicator incorrect')
    for(const surface of [r.card,...(event?[r.occasion]:[])]){
      assert(surface[3]===255,'Recovery surface is not opaque')
      assert(dark?surface.slice(0,3).every(x=>x<=20):surface.slice(0,3).every(x=>x>=250),'Wrong recovery surface: '+JSON.stringify(surface))
    }
    if(event)assert.equal(r.filter,dark?'brightness(0.58)':'brightness(1)')
    return
  }
  if(!event)return
  for(const surface of [r.card,r.shell,r.holiday]){
    assert(surface[3]===255,'Surface is not opaque')
    assert(dark?surface.slice(0,3).every(x=>x<=20):surface.slice(0,3).every(x=>x>=250),'Wrong surface: '+JSON.stringify(surface))
  }
  assert.equal(r.filter,dark?'brightness(0.76)':'none')
  assert.equal(r.columns,width<768?1:2)
}
try{
  children.push(spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5224','--strictPort'],{cwd:root,windowsHide:true,stdio:'ignore'}))
  await ready(base)
  children.push(spawn(chrome,['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-allow-origins=*','--remote-debugging-port=9384','--user-data-dir='+resolve(temp,'profile'),'--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'}))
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
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('theme','dark');localStorage.setItem('locale','en');localStorage.setItem('vocabmaster.seasonal-preview','christmas')}catch(e){}"})
  let passed=0
  for(const route of ['login','register','forgot-password']){
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false})
    await send('Page.navigate',{url:base+'/'+route})
    await state('christmas',true)
    for(const id of ids){
      await ev(`localStorage.setItem('vocabmaster.seasonal-preview','${id}');window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:'${id}'}))`)
      for(const dark of [true,false]){
        await ev(`document.documentElement.classList.toggle('dark',${dark})`)
        verify(await state(id,dark),id,dark,1280,route);passed++
      }
    }
    await ev("document.documentElement.classList.add('dark')")
    for(const width of [320,390]){
      await send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:true})
      verify(await state('christmas',true),'christmas',true,width,route);passed++
    }
    await ev("localStorage.removeItem('vocabmaster.seasonal-preview');window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:null}))")
    verify(await state(null,true),null,true,390,route);passed++
  }
  console.log('PASS '+passed+' computed theme/form/layout checks (11 holidays, all three auth routes, light/dark, mobile and no event)')
}finally{
  try{ws?.close()}catch{}
  for(const child of children.reverse())if(child.pid){try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true})}catch{try{child.kill()}catch{}}}
  try{rmSync(temp,{recursive:true,force:true})}catch{}
}
