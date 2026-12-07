// Isolated production browser regression for vocabulary scrolling.
// Run after npm run build: node tests/vocabulary-scroll-audit.mjs
// Optional: --dist path/to/build --artifacts
// Uses a fresh browser profile, synthetic words and intercepted APIs only.
// Never connects to a real account, database or browser profile.
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { resolve, dirname, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const chrome = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
assert(chrome && globalThis.WebSocket, 'Test browser required')
const base='http://127.0.0.1:5241', api='http://127.0.0.1:3055', port=9401
const temp=mkdtempSync(resolve(tmpdir(),'vocabulary-scroll-probe-'))
const children=[], pending=new Map(), results=[]
const phase='audit'
let stress=true
const distIndex=process.argv.indexOf('--dist')
assert(distIndex<0||process.argv[distIndex+1],'--dist requires a build directory')
const bundleRoot=resolve(root,distIndex<0?'dist':process.argv[distIndex+1])
const keepArtifacts=process.argv.includes('--artifacts')
assert(existsSync(resolve(bundleRoot,'index.html')),'Expected isolated test build missing')
let staticServer
const childRecord=resolve(root,'tests','vocabulary-advanced-hud-qa-child.json')
let deadline
let ws,seq=0,theme='light',layout='list'
const mockImage='data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><defs><linearGradient id="g"><stop stop-color="#fb7185"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><rect width="400" height="240" fill="url(#g)"/><circle cx="200" cy="120" r="72" fill="#fef3c7"/><path d="M145 130L180 165L255 85" fill="none" stroke="#334155" stroke-width="16"/></svg>').toString('base64')
const words=Array.from({length:32},(_,i)=>({
 id:'audit-word-'+i,word:'Vocabulary '+(i+1),
 meaning:'An example meaning '+ 'longer text '.repeat(i%4),
 pronunciation:'/word/',example:'Example sentence',difficulty:'medium',
 image:i%4===0?mockImage:null,images:[],tags:['audit-tag'],categories:[{id:'audit-category',name:'Audit Category',icon:'book',color:'#7c3aed'}],
 backgroundUrl:i===1?mockImage:null,animatedBackground:i===2?'flower-grow':null,
 createdAt:'2026-11-21T09:00:00Z'
}))
function payload(request) {
 const url=new URL(request.url), path=url.pathname.replace(/^\/api\b/,'')
 if(path==='/auth/me')return {id:'audit-user',fullName:'Scroll Audit',email:'audit@example.invalid',theme,vocabularyLayout:layout,totalWords:words.length}
 if(path==='/auth/recalculate-words')return {totalWords:words.length}
 if(path==='/categories'||path==='/category')return [{id:'audit-category',name:'Audit Category',icon:'book',color:'#7c3aed'},{id:'audit-category-2',name:'Daily Vocabulary'}]
 if(path==='/tags'||path==='/tag')return [{id:'audit-tag',name:'audit-tag'},{id:'audit-tag-2',name:'travel'}]
 if(path==='/vocabulary/settings')return {activeTabId:null,isAllTabHidden:false,isFilterExpanded:false}
 if(path==='/vocabulary/favorites/list')return {data:words.slice(0,6),meta:{page:1,limit:6,total:words.length,pageCount:6}}
 if(path==='/vocabulary'){
  const limit=stress?32:(Number(url.searchParams.get('limit'))||(layout==='list'?5:6)),page=Number(url.searchParams.get('page'))||1,data=words.slice((page-1)*limit,page*limit),pages=Math.ceil(words.length/limit)
  return {data,items:data,vocabularies:data,total:words.length,page,limit,totalPages:pages,meta:{page,limit,total:words.length,pageCount:pages}}
 }
 return request.method==='OPTIONS'?{}:[]
}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
async function ready(url) {
 for(let i=0;i<240;i++){try{if((await fetch(url)).ok)return}catch{} await pause(100)}
 throw Error('Test service did not become ready')
}
function send(method,params={}) {
 return new Promise((resolve,reject)=>{
  const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('Test command timeout: '+method))},30000)
  pending.set(id,{resolve:x=>{clearTimeout(timer);resolve(x)},reject:e=>{clearTimeout(timer);reject(e)}})
  ws.send(JSON.stringify({id,method,params}))
 })
}
async function evaluate(expression) {
 const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
 return r.result?.value
}
async function waitFor(expression, label, timeout=5000) {
 const end=Date.now()+timeout
 while(Date.now()<end){if(await evaluate(expression))return;await pause(40)}
 throw Error('Functional check timed out: '+label)
}
async function capture(name) {
 if(!keepArtifacts)return
 const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
 writeFileSync(resolve(root,'tests','vocabulary-scroll-'+name+'.png'),Buffer.from(shot.data,'base64'))
}
deadline=setTimeout(()=>{
 console.error('Production scroll test exceeded its 75-second deadline')
 for(const child of children)if(child?.pid){try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true,timeout:5000})}catch{try{child.kill()}catch{}}}
 try{staticServer?.closeAllConnections();staticServer?.close()}catch{}
 process.exit(1)
},95000)
try{
 staticServer=createServer((request,response)=>{
  try {
   const path=resolve(bundleRoot,'.'+decodeURIComponent(new URL(request.url,base).pathname))
   if(path!==bundleRoot&&!path.startsWith(bundleRoot+sep)){response.writeHead(403);response.end();return}
   const file=existsSync(path)&&statSync(path).isFile()?path:resolve(bundleRoot,'index.html')
   const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream'
   response.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});response.end(readFileSync(file))
  }catch{response.writeHead(404);response.end()}
 })
 await new Promise((resolve,reject)=>{staticServer.once('error',reject);staticServer.listen(5241,'127.0.0.1',resolve)})
 await ready(base)
 children.push(spawn(chrome,['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-allow-origins=*','--remote-debugging-port='+port,'--user-data-dir='+resolve(temp,'profile'),'--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'}))
 writeFileSync(childRecord,JSON.stringify({pid:children[0]?.pid}))
 await ready('http://127.0.0.1:'+port+'/json/list')
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl)
 await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej})
 ws.onmessage=({data})=>{
  const m=JSON.parse(data)
  if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}
  else if(m.method==='Fetch.requestPaused'){
   const {requestId,request,resourceType}=m.params
   if(request.url.startsWith(base+'/')&&!new URL(request.url).pathname.startsWith('/api/')){send('Fetch.continueRequest',{requestId}).catch(()=>{});return}
   if(!['Fetch','XHR','Preflight'].includes(resourceType)&&request.method!=='OPTIONS'){send('Fetch.failRequest',{requestId,errorReason:'Aborted'}).catch(()=>{});return}
   const responseHeaders=[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:base},{name:'Access-Control-Allow-Methods',value:'GET,POST,PUT,PATCH,DELETE,OPTIONS'},{name:'Access-Control-Allow-Headers',value:'Content-Type,Authorization'}]
   send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders,body:Buffer.from(JSON.stringify(payload(request))).toString('base64')}).catch(()=>{})
  }
 }
 await send('Runtime.enable');await send('Page.enable');await send('Performance.enable')
 await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{window.WebSocket=class{close(){}addEventListener(){}removeEventListener(){}};localStorage.removeItem('vocabmaster.backend-url');localStorage.setItem('token','audit-only');localStorage.setItem('locale','en');localStorage.setItem('vocabmaster.seasonal-preview','christmas')}catch(e){}"})
 
 const scenes=[{id:'christmas-dark',dark:true,width:1280},{id:'christmas-light',dark:false,width:1280},{id:'mobile-dark',dark:true,width:390},{id:'mobile-light',dark:false,width:320},{id:'normal-light',dark:false,width:1280},{id:'normal-dark',dark:true,width:1280},{id:'halloween-dark',dark:true,width:1280,event:'halloween'},{id:'newyear-light',dark:false,width:1280,event:'newYear'}];
 async function snap(id, selector){
   await evaluate("document.querySelector("+JSON.stringify(selector)+").scrollIntoView({block:'center',behavior:'instant'})");
   await pause(700);
   const shotClip=await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});const r=el.getBoundingClientRect();const x=Math.max(0,Math.floor(r.left-7)),y=Math.max(0,Math.floor(r.top-18));return {x,y,width:Math.min(innerWidth-x,Math.ceil(r.width+14)),height:Math.min(innerHeight-y,Math.ceil(r.height+36))}})()`);
   const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:90,captureBeyondViewport:false});
   writeFileSync(resolve(root,'temp-imgs','vocabulary-advanced-hud-'+id+'.json'),JSON.stringify(shotClip));
   writeFileSync(resolve(root,'temp-imgs','vocabulary-advanced-hud-'+id+'.jpg'),Buffer.from(shot.data,'base64'));
 }
 for(const scene of scenes){
   theme=scene.dark?'dark':'light';layout='list';stress=false;
   await send('Emulation.setDeviceMetricsOverride',{width:scene.width,height:900,deviceScaleFactor:1,mobile:scene.width<640});
   await send('Page.navigate',{url:base+'/vocabulary'});
   await waitFor("!!document.querySelector('.filter-hud-frame')&&!!document.querySelector('.vocabulary-scroll-card')",'Vocabulary loaded',18000);
   await evaluate("document.documentElement.classList.toggle('dark',"+scene.dark+");localStorage.setItem('theme','"+theme+"')");
   if(scene.id.startsWith('normal')){
     await evaluate("localStorage.removeItem('vocabmaster.seasonal-preview');window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:null}))");
     await waitFor("!document.body.dataset.seasonalEvent",'Normal theme');
   }else {
     const event=scene.event||'christmas';
     await evaluate("localStorage.setItem('vocabmaster.seasonal-preview',"+JSON.stringify(event)+");window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:"+JSON.stringify(event)+"}))");
     await waitFor("document.body.dataset.seasonalEvent==="+JSON.stringify(event),'Seasonal theme');
   }
   await evaluate("document.querySelector('.filters-toggle').scrollIntoView({block:'center',behavior:'instant'})");
   await waitFor("document.querySelector('.vocabulary-controls')?.dataset.scrollReveal==='visible'",'Reveal completed',8000);
   await pause(350);
   const state=await evaluate(`(()=>{const button=document.querySelector('.filters-toggle'),frame=button.querySelector('.filter-hud-frame'),snow=getComputedStyle(button,'::before');return {shape:getComputedStyle(frame).clipPath!=='none',bg:getComputedStyle(button).backgroundColor,face:getComputedStyle(button.querySelector('.filter-hud-frame__face')).backgroundImage,forest:!!button.querySelector('.hud-christmas-scene'),pattern:getComputedStyle(button.querySelector('.filter-hud-event-pattern')).backgroundImage!=='none',snowTop:snow.top,snowImage:snow.backgroundImage!=='none',expanded:button.getAttribute('aria-expanded'),overflow:document.documentElement.scrollWidth>innerWidth+1,dark:document.documentElement.classList.contains('dark')}})()`);
   assert(state.shape&&!state.overflow&&state.dark===scene.dark&&state.expanded==='false','Closed layout '+scene.id);
   assert.equal(state.snowImage,!scene.id.startsWith('normal')&&!scene.event,'Christmas decoration '+scene.id);
   assert.equal(state.forest,!scene.id.startsWith('normal')&&!scene.event,'Forest decoration '+scene.id);
   assert.equal(state.pattern,!scene.id.startsWith('normal')&&scene.event!=='halloween','Seasonal pattern '+scene.id);
   await snap(scene.id+'-closed','.vocabulary-controls');
   await evaluate("document.querySelector('.filters-toggle').click()");
   await waitFor("document.querySelector('.filters-toggle').getAttribute('aria-expanded')==='true'&&!!document.querySelector('.filters-content')",'Expand');
   await pause(400);
   const open=await evaluate(`(()=>{const p=document.querySelector('.filters-content'),r=p.getBoundingClientRect(),children=[...p.querySelectorAll('.difficulty-chip,button[aria-haspopup="listbox"]')];return {height:r.height,forest:!!p.querySelector('.hud-christmas-scene'),shape:getComputedStyle(p,'::before').clipPath!=='none',overflow:document.documentElement.scrollWidth>innerWidth+1,children:children.length,inside:children.every(x=>{let q=x.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1})}})()`);
   assert(open.shape&&!open.overflow&&open.inside&&open.children===7&&open.height>100,'Expanded layout '+scene.id);
   assert.equal(open.forest,state.forest,'Expanded forest '+scene.id);
   await snap(scene.id+'-open','.advanced-filters');
   await evaluate("document.querySelector('.difficulty-chip--easy').click()");
   await waitFor("document.querySelector('.difficulty-chip--easy').getAttribute('aria-pressed')==='true'&&document.querySelector('.filters-toggle__badge')?.textContent.trim()==='1'",'Difficulty active');
   await evaluate("document.querySelector('[data-vocabulary-pos-filter] button').click()");
   await waitFor("!!document.querySelector('[role=listbox]')",'POS dropdown opened');
   const dropdown=await evaluate(`(()=>{const e=document.querySelector('[role=listbox]'),r=e.getBoundingClientRect();return {options:e.querySelectorAll('[role=option]').length,visible:r.width>0&&r.height>0,inside:r.left>=0&&r.right<=innerWidth+1}})()`);
   assert(dropdown.options>1&&dropdown.visible&&dropdown.inside,'Dropdown visible '+scene.id);
   await evaluate("Array.from(document.querySelectorAll('[role=listbox] [role=option]')).find(e=>e.getAttribute('aria-selected')==='false').click()");
   await waitFor("document.querySelector('.filters-toggle__badge')?.textContent.trim()==='2'",'POS selected');
   for(const kind of ['category','tag']){
     await evaluate("document.querySelector('[data-vocabulary-"+kind+"-filter] button').click()");
     await waitFor("!!document.querySelector('[role=listbox]')",'Dropdown '+kind);
     const opts=await evaluate("document.querySelectorAll('[role=listbox] [role=option]').length");
     assert(opts>=1,'Mock options '+kind);
     await evaluate("document.querySelector('[role=listbox] [role=option]').click()");
     await evaluate("document.querySelector('.filters-toggle__label').click()");
     // Close any still-open list and restore expanded state if the click toggled it.
     await pause(300);
     if(await evaluate("document.querySelector('.filters-toggle').getAttribute('aria-expanded')==='false'"))await evaluate("document.querySelector('.filters-toggle').click()");
     await pause(250);
   }
   await waitFor("document.querySelector('.filters-toggle__badge')?.textContent.trim()==='4'",'All four filters');
   await evaluate("document.querySelector('[data-vocabulary-clear-filters]').click()");
   await waitFor("!document.querySelector('.filters-toggle__badge')&&document.querySelector('.difficulty-chip--all').getAttribute('aria-pressed')==='true'",'Clear filters');
   await evaluate("document.querySelector('.filters-toggle').click()");
   await waitFor("document.querySelector('.filters-toggle').getAttribute('aria-expanded')==='false'&&getComputedStyle(document.querySelector('.filters-disclosure')).display==='none'",'Collapse');
   console.log(JSON.stringify({scene:scene.id,...state,open,dropdown,functions:'PASS'}));
 }
 console.log('PASS advanced filters HUD, all 8 layouts, all 4 controls, clear and disclosure');
}finally{
 try{ws?.close()}catch{}
 for(const entry of pending.values())entry.reject(Error('Test browser closed'))
 pending.clear()
 try{staticServer?.closeAllConnections();if(staticServer)await new Promise(resolve=>staticServer.close(resolve))}catch{}
 for(const child of children.reverse())if(child?.pid){try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true,timeout:5000})}catch{try{child.kill()}catch{}}}
 clearTimeout(deadline)
 try{rmSync(childRecord,{force:true})}catch{}
 try{rmSync(temp,{recursive:true,force:true})}catch{}
}
