// Isolated real-browser regression for the shared seasonal vocabulary reveal.
// Run: node tests/seasonal-scroll-audit.mjs
// No real account or backend is used.
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const chrome = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
assert(chrome && globalThis.WebSocket, 'Chrome/Edge and Node 22+ required')
const base = 'http://127.0.0.1:5217', api = 'http://127.0.0.1:3055', port = 9377
const temp = mkdtempSync(resolve(tmpdir(), 'seasonal-scroll-'))
const children = [], pending = new Map()
let ws, seq = 0, theme = 'light', layout = 'list'
const words = Array.from({length: 32}, (_, i) => ({
  id: 'audit-word-' + i, word: 'Vocabulary ' + (i + 1),
  meaning: 'An example meaning ' + 'longer text '.repeat(i % 4),
  pronunciation: '/word/', example: 'Example sentence', difficulty: 'medium',
  image: null, images: [], tags: [], categories: [], createdAt: '2026-11-21T09:00:00Z'
}))
function payload(request) {
  const path = new URL(request.url).pathname.replace(/^\/api\b/, '')
  if (path === '/auth/me') return {id:'audit-user', fullName:'Scroll Audit', email:'audit@example.invalid', theme, vocabularyLayout:layout, totalWords:words.length}
  if (path === '/auth/recalculate-words') return {totalWords:words.length}
  if (path === '/vocabulary/settings') return {activeTabId:null,isAllTabHidden:false,isFilterExpanded:false}
  if (path === '/vocabulary/favorites/list') return {data:words.slice(0,6),meta:{page:1,limit:6,total:words.length,pageCount:6}}
  if (path === '/vocabulary') return {data:words,items:words,vocabularies:words,total:words.length,page:1,limit:32,totalPages:1,meta:{page:1,limit:32,total:words.length,pageCount:1}}
  return request.method === 'OPTIONS' ? {} : []
}
const pause = ms => new Promise(r => setTimeout(r, ms))
async function ready(url) {
  for (let i=0;i<300;i++) { try { if ((await fetch(url)).ok) return } catch {} await pause(150) }
  throw Error('Not ready: ' + url)
}
function send(method, params={}) {
  return new Promise((resolve,reject) => {
    const id=++seq, timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},20000)
    pending.set(id,{resolve:x=>{clearTimeout(timer);resolve(x)},reject:e=>{clearTimeout(timer);reject(e)}})
    ws.send(JSON.stringify({id,method,params}))
  })
}
async function evaluate(expression) {
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
  return r.result?.value
}
// Runs inside the page. Exercise the same row twice without a reload, while
// its batch stays near, and verify the browser really starts a new animation.
async function checkReentry(card) {
  const waitFor = async predicate => {
    const end = performance.now() + 4000
    do {
      if (predicate()) return true
      await new Promise(resolve => setTimeout(resolve, 20))
    } while (performance.now() < end)
    return false
  }
  const center = () => card.scrollIntoView({block:'center',behavior:'instant'})
  const visible = () => card.dataset.scrollReveal === 'visible'
  center()
  if (!await waitFor(visible)) return false
  for (let pass = 0; pass < 2; pass++) {
    window.scrollBy({top:Math.ceil(card.getBoundingClientRect().bottom) + 32,behavior:'instant'})
    if (!await waitFor(() => card.dataset.scrollReveal === 'outside')) return false
    if (card.parentElement.hasAttribute('data-vocab-far')) return false
    center()
    if (!await waitFor(() => card.dataset.scrollReveal === 'entering' &&
      card.getAnimations().some(animation => animation.effect?.getKeyframes().some(frame => 'translate' in frame)))) return false
    if (!await waitFor(visible)) return false
  }
  return true
}
try {
  children.push(spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5217','--strictPort'],{cwd:root,env:{...process.env,VITE_API_URL:api},windowsHide:true,stdio:'inherit'}))
  await ready(base)
  children.push(spawn(chrome,['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-allow-origins=*','--remote-debugging-port='+port,'--user-data-dir='+resolve(temp,'profile'),'--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'}))
  await ready('http://127.0.0.1:'+port+'/json/version')
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl)
  await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej})
  ws.onmessage=({data})=>{
    const m=JSON.parse(data)
    if(m.id && pending.has(m.id)){
      const p=pending.get(m.id);pending.delete(m.id)
      m.error?p.reject(Error(m.error.message)):p.resolve(m.result)
    }else if(m.method==='Fetch.requestPaused'){
      const {requestId,request,resourceType}=m.params
      if (request.url.startsWith(base+'/') && !new URL(request.url).pathname.startsWith('/api/')) {
        send('Fetch.continueRequest',{requestId}).catch(()=>{})
        return
      }
      if (!['Fetch','XHR','Preflight'].includes(resourceType) && request.method!=='OPTIONS') {
        send('Fetch.failRequest',{requestId,errorReason:'Aborted'}).catch(()=>{})
        return
      }
      const responseHeaders=[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:base},{name:'Access-Control-Allow-Methods',value:'GET,POST,PUT,PATCH,DELETE,OPTIONS'},{name:'Access-Control-Allow-Headers',value:'Content-Type,Authorization'}]
      send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders,body:Buffer.from(JSON.stringify(payload(request))).toString('base64')}).catch(()=>{})
    }
  }
  await send('Runtime.enable');await send('Page.enable')
  await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{window.WebSocket=class{close(){}addEventListener(){}removeEventListener(){}};localStorage.removeItem('vocabmaster.backend-url');localStorage.setItem('token','audit-only');localStorage.setItem('locale','en');localStorage.setItem('vocabmaster.seasonal-preview','christmas')}catch(e){}"})
  for (const scenario of [{theme:'light',width:1280,layout:'list'},{theme:'dark',width:390,layout:'grid'}]){
    theme=scenario.theme;layout=scenario.layout
    await send('Emulation.setDeviceMetricsOverride',{width:scenario.width,height:760,deviceScaleFactor:1,mobile:scenario.width<640,screenWidth:scenario.width,screenHeight:760})
    await send('Page.navigate',{url:base+'/vocabulary'})
    for(let i=0;i<70;i++){
      if(await evaluate("document.body?.dataset.seasonalEvent==='christmas' && document.querySelectorAll('[data-reveal-paint-list]').length>=12 && !!document.querySelector('.seasonal-particle')"))break
      await pause(200)
    }
    const result=await evaluate(`(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const untilVisible=async el=>{for(let i=0;i<40;i++){if(el.dataset.scrollReveal==='visible'&&getComputedStyle(el).opacity==='1')return true;await wait(100)}return false};
      const cards=[...document.querySelectorAll('[data-reveal-paint-list]')];
      const snow=()=>[...document.querySelectorAll('.seasonal-particle')].filter(x=>getComputedStyle(x).display!=='none').length;
      if(cards.length<12)return {count:cards.length,event:document.body.dataset.seasonalEvent};
      const snowBefore=snow(), doc=document.documentElement, first=cards[0], last=cards.at(-1);
      first.scrollIntoView({block:'center',behavior:'instant'});const firstVisible=await untilVisible(first);
      const startHeight=doc.scrollHeight;
      const cached=el=>innerWidth>=1024 ? el.parentElement.hasAttribute('data-vocab-far') : el.hasAttribute('data-reveal-paint');
      const unvisitedCached=cached(last);
      const nearReturn=await (${checkReentry.toString()})(first);
      last.scrollIntoView({block:'center',behavior:'instant'});const lastVisible=await untilVisible(last);await wait(160);
      const farCached=cached(first);
      const main=document.querySelector('main.seasonal-content');
      const deepBackdrop=getComputedStyle(main).backgroundImage;
      const heightChange=Math.abs(doc.scrollHeight-startHeight);
      const target=first.getBoundingClientRect().top+scrollY;
      scrollTo({top:Math.max(0,target-innerHeight-180),behavior:'instant'});await wait(120);
      const prewarmed=!cached(first);
      first.scrollIntoView({block:'center',behavior:'instant'});const returned=await untilVisible(first);
      scrollTo({top:0,behavior:'instant'});await wait(200);
      const backdropOK=(deepBackdrop==='none')===(innerWidth>=1024) && getComputedStyle(main).backgroundImage!=='none';
      return {count:cards.length,snowBefore,snowAfter:snow(),backdropOK,headerPosition:getComputedStyle(document.querySelector('.seasonal-header')).position,firstVisible,nearReturn,lastVisible,unvisitedCached,farCached,prewarmed,returned,heightChange,theme:doc.classList.contains('dark')?'dark':'light'};
    })()`)
    console.log(JSON.stringify({scenario,...result}))
    assert(result.count>=12 && result.headerPosition===(scenario.width>=1024?'fixed':'sticky') && result.snowBefore===(scenario.width>=640?36:24) && result.snowBefore===result.snowAfter && result.backdropOK && result.firstVisible && result.nearReturn && result.lastVisible && (scenario.width<1024 || result.unvisitedCached) && result.farCached && result.prewarmed && result.returned && result.heightChange<=4, 'Reveal/geometry regression')
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1680,height:960,deviceScaleFactor:1,mobile:false})
  await send('Page.navigate',{url:base+'/favorites'})
  for(let i=0;i<100;i++){
    if(await evaluate("document.body?.dataset.seasonalEvent==='christmas' && document.querySelectorAll('.favorites-card').length===6")) break
    await pause(150)
  }
  assert.equal(await evaluate("document.querySelectorAll('.favorites-card').length"),6)
  assert(await evaluate(`(${checkReentry.toString()})(document.querySelector('.favorites-card'))`),'Favorites row did not replay')
  console.log('PASS repeated seasonal reveal on Vocabulary desktop/mobile and Favorites desktop')
} finally {
  try{ws?.close()}catch{}
  for(const child of children.reverse())if(child?.pid){try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true})}catch{try{child.kill()}catch{}}}
  try{rmSync(temp,{recursive:true,force:true})}catch{}
}
