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
const base='http://127.0.0.1:5233', api='http://127.0.0.1:3055', port=9393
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
const childRecord=resolve(root,'tests','vocabulary-scroll-audit-child.json')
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
async function validate(label) {
 const geometry=await evaluate(`(async()=>{
 const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const cards=[...document.querySelectorAll('.vocabulary-scroll-card')];
 const count=cards.length, contents=cards.map(c=>c.textContent);
 const sizes=cards.map(c=>({width:c.getBoundingClientRect().width,height:c.getBoundingClientRect().height}));
 const startHeight=document.documentElement.scrollHeight;
 const visibleParticles=()=>[...document.querySelectorAll('.seasonal-particle')].filter(x=>getComputedStyle(x).display!=='none').length;
 const particleCount=visibleParticles(), imageCount=cards.reduce((n,c)=>n+c.querySelectorAll('img[alt^="Vocabulary "]').length,0);
 let reentryPasses=0;const revealTiming=[];
 const until=async predicate=>{const end=performance.now()+4000;while(performance.now()<end){if(predicate())return true;await new Promise(r=>setTimeout(r,20))}return false};
 const first=cards[0];
 first.scrollIntoView({block:'center',behavior:'instant'});
 if(!await until(()=>first.dataset.scrollReveal==='visible'))throw Error('First card did not finish its original reveal');
 for(let pass=0;pass<2;pass++){
  window.scrollBy({top:Math.ceil(first.getBoundingClientRect().bottom)+32,behavior:'instant'});
  if(!await until(()=>first.dataset.scrollReveal==='outside'))throw Error('Card did not rearm outside viewport');
  first.scrollIntoView({block:'center',behavior:'instant'});
  if(!await until(()=>first.dataset.scrollReveal==='entering'&&first.getAnimations().some(a=>a.effect?.getKeyframes().some(f=>'translate'in f))))throw Error('Repeated rise reveal missing');
  const animation=first.getAnimations().find(a=>a.effect?.getKeyframes().some(f=>'translate'in f));
  const timing=animation.effect.getTiming(),frames=animation.effect.getKeyframes();
  revealTiming.push({duration:timing.duration,delay:timing.delay,from:frames[0].translate,to:frames.at(-1).translate});
  const seasonal=!!document.body.dataset.seasonalEvent;
  if(timing.duration!==(seasonal?420:780)||!String(frames[0].translate).includes(seasonal?'48px':'88px'))throw Error('Expected seasonal/normal rise timing changed');
  if(!await until(()=>first.dataset.scrollReveal==='visible'&&getComputedStyle(first).opacity==='1'))throw Error('Reentered card did not become visible');
  reentryPasses++;
 }
 for(const index of [31,0,23,7,19,3,31,0]){cards[index].scrollIntoView({block:'center',behavior:'instant'});await frame()}
 // Visit all cards to exercise lazy images and both custom background types.
 for(const card of cards){card.scrollIntoView({block:'center',behavior:'instant'});await frame()}
 cards[0].scrollIntoView({block:'center',behavior:'instant'});await frame();
 if(!await until(()=>cards[0].dataset.scrollReveal==='visible'))throw Error('First card not visible after full scroll');
 const contentOK=cards.length===32&&cards.every((c,i)=>c.textContent===contents[i]&&c.textContent.includes('Vocabulary '+(i+1))&&c.textContent.includes('An example meaning')&&c.textContent.includes('Audit Category')&&c.textContent.includes('#audit-tag'));
 const maxWidthDelta=Math.max(...cards.map((c,i)=>Math.abs(c.getBoundingClientRect().width-sizes[i].width)));
 const maxHeightDelta=Math.max(...cards.map((c,i)=>Math.abs(c.getBoundingClientRect().height-sizes[i].height)));
 return {count,contentOK,imageCount,prewarmedCards:document.querySelectorAll('.vocabulary-scroll-card[data-reveal-near]').length,particlesBefore:particleCount,particlesAfter:visibleParticles(),heightDelta:document.documentElement.scrollHeight-startHeight,maxWidthDelta,maxHeightDelta,bodyOverflow:document.documentElement.scrollWidth-innerWidth,reentryPasses,revealTiming,staticBackground:cards[1].style.backgroundImage.includes('data:image'),animatedBackground:!!cards[2].querySelector('.animated-flower-bg')};
 })()`.replaceAll('\\`','`'))
 assert.equal(geometry.count,32)
 assert(geometry.contentOK,'Vocabulary content changed while scrolling')
 assert.equal(geometry.imageCount,8)
 assert.equal(geometry.particlesBefore,geometry.particlesAfter)
 assert.equal(geometry.reentryPasses,2,'Original repeated reveal was not preserved')
 assert(label.endsWith('-grid')?geometry.prewarmedCards>0:geometry.prewarmedCards===0,'Desktop batch prewarming must remain scoped to main grid cards')
 assert(Math.abs(geometry.heightDelta)<=4 && geometry.maxWidthDelta<=1 && geometry.maxHeightDelta<=1,'Scroll geometry changed: '+JSON.stringify(geometry))
 assert(geometry.bodyOverflow<=2,'Horizontal overflow')
 assert(geometry.staticBackground&&geometry.animatedBackground,'Custom backgrounds missing: '+JSON.stringify({static:geometry.staticBackground,animated:geometry.animatedBackground}))
 await waitFor("[...document.querySelectorAll('.vocabulary-scroll-card img[alt^=\"Vocabulary \"]')].every(x=>x.complete&&x.naturalWidth>0)",'All mock images decode')
 await capture(label+'cards')
 const focus=await evaluate(`(()=>{
 const card=document.querySelector('.vocabulary-scroll-card'),button=card.querySelector('button[title="Select"]');
 button.focus();return document.activeElement===button&&getComputedStyle(card).opacity==='1';
 })()`)
 assert(focus,'Focus did not remain on visible card control')
 await evaluate("document.querySelector('.vocabulary-scroll-card button[title=\"Select\"]').click()")
 await waitFor("!!document.querySelector('.vocabulary-scroll-card button[title=\"Deselect\"]')",'Card selection')
 await evaluate("document.querySelector('.vocabulary-scroll-card button[title=\"Deselect\"]').click()")
 await waitFor("!!document.querySelector('.vocabulary-scroll-card button[title=\"Select\"]')",'Card deselection')
 await evaluate("document.querySelector('.vocabulary-scroll-card button[title=\"View Details\"]').click()")
 await waitFor("[...document.querySelectorAll('[data-seasonal-dialog]')].some(x=>x.querySelector('h2')?.textContent.trim()==='Vocabulary 1'&&x.textContent.includes('Example sentence')&&x.textContent.includes('Audit Category'))",'Detail modal content')
 await capture(label+'details')
 await evaluate("[...document.querySelectorAll('[data-seasonal-dialog]')].find(x=>x.querySelector('h2')?.textContent.trim()==='Vocabulary 1').querySelector('button').click()")
 await waitFor("![...document.querySelectorAll('[data-seasonal-dialog]')].some(x=>x.querySelector('h2')?.textContent.trim()==='Vocabulary 1')",'Detail modal close')
 await evaluate("document.querySelector('.vocabulary-scroll-card button[title=\"Chọn nền\"]').click()")
 await waitFor("document.querySelectorAll('.vocabulary-scroll-card [data-seasonal-tab]').length===3",'Background picker')
 const picker=await evaluate(`(()=>{
 const card=document.querySelector('.vocabulary-scroll-card'),tabs=[...card.querySelectorAll('[data-seasonal-tab]')];
 const popup=tabs[0].parentElement.parentElement;const r=popup.getBoundingClientRect();
 const hit=document.elementFromPoint(r.left+r.width/2,r.top+Math.min(15,r.height/2));
 tabs[1].click();
 return {fits:r.left>=-1&&r.right<=innerWidth+1,unclipped:!!hit&&popup.contains(hit)};
 })()`)
 await waitFor("document.querySelector('.vocabulary-scroll-card [data-seasonal-tab][aria-pressed=\"true\"]')?.textContent.includes('Nền động')",'Animated background tab')
 assert(picker.fits&&picker.unclipped,'Background picker clipped')
 await capture(label+'picker')
 await evaluate("document.querySelector('.vocabulary-scroll-card > .fixed').click()")
 await waitFor("document.querySelectorAll('.vocabulary-scroll-card [data-seasonal-tab]').length===0",'Background picker close')
 const result={label,...geometry,focus,selection:true,detail:true,picker,imagesDecoded:true}
 results.push(result);console.log(JSON.stringify(result))
}
async function validateMobileResize() {
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:760,deviceScaleFactor:1,mobile:true})
 await evaluate("document.querySelector('.vocabulary-scroll-card').scrollIntoView({block:'center',behavior:'instant'})")
 await waitFor("document.querySelector('.vocabulary-scroll-card')?.dataset.scrollReveal==='visible'",'Mobile card after resize')
 await pause(300)
 const result=await evaluate("({count:document.querySelectorAll('.vocabulary-scroll-card').length,overflow:document.documentElement.scrollWidth-innerWidth,width:document.querySelector('.vocabulary-scroll-card').getBoundingClientRect().width,opacity:getComputedStyle(document.querySelector('.vocabulary-scroll-card')).opacity})")
 assert(result.count===32&&result.overflow<=2&&result.width<=390&&result.opacity==='1','Mobile resize lost or clipped content')
 console.log(JSON.stringify({check:'mobile-grid-resize',...result}))
}
async function validateFavorites() {
 await send('Emulation.setDeviceMetricsOverride',{width:1680,height:960,deviceScaleFactor:1,mobile:false})
 await send('Page.navigate',{url:base+'/favorites'})
 await waitFor("document.querySelectorAll('.favorites-card').length===6",'Favorites cards',18000)
 const replay=await evaluate(`(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async fn=>{for(let i=0;i<120;i++){if(fn())return true;await wait(30)}return false};
 const card=document.querySelector('.favorites-card');
 card.scrollIntoView({block:'center',behavior:'instant'});
 if(!await until(()=>card.dataset.scrollReveal==='visible'))return false;
 window.scrollBy({top:Math.ceil(card.getBoundingClientRect().bottom)+32,behavior:'instant'});
 if(!await until(()=>card.dataset.scrollReveal==='outside'))return false;
 card.scrollIntoView({block:'center',behavior:'instant'});
 const animated=await until(()=>card.dataset.scrollReveal==='entering'&&card.getAnimations().some(a=>a.effect?.getKeyframes().some(f=>'translate'in f)));
 return animated&&await until(()=>card.dataset.scrollReveal==='visible');
 })()`)
 assert(replay,'Favorites reveal behavior unexpectedly changed')
 console.log('PASS Favorites existing scroll reveal preserved')
}

async function validateStickyButtons() {
 stress=true;layout='list';theme='light'
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:760,deviceScaleFactor:1,mobile:false})
 await send('Page.navigate',{url:base+'/vocabulary'})
 await waitFor("document.querySelectorAll('.vocabulary-scroll-card').length===32",'Sticky test vocabulary',18000)
 for(const seasonal of [true,false]){
  if(!seasonal){
   await evaluate("localStorage.removeItem('vocabmaster.seasonal-preview');window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:null}))")
   await waitFor("document.body.dataset.seasonalEvent!=='christmas'",'Nonseasonal preview')
  }
  await evaluate("scrollTo({top:0,behavior:'instant'})")
  await waitFor("!document.querySelector('.app-floating-action--left')&&document.querySelector('.vocabulary-controls')?.dataset.scrollReveal==='visible'",'Original add button at page top')
  const sourceVisible=await evaluate(`(()=>{
   const source=document.querySelector('.vocabulary-controls [data-sticky-source]'),header=document.querySelector('.seasonal-header');
   const r=source.getBoundingClientRect(),top=Math.max(0,header?.getBoundingClientRect().bottom||0);
   let opacity=1;for(let el=source;el&&el!==document.body;el=el.parentElement)opacity*=Number(getComputedStyle(el).opacity);
   return {visible:r.top>=top-1&&r.bottom<=innerHeight+1&&opacity>=.999,sourceTop:r.top,sourceBottom:r.bottom,sourceHeight:r.height,headerBottom:top,viewportHeight:innerHeight,opacity};
  })()`)
  assert(sourceVisible.sourceHeight>0&&sourceVisible.opacity>=.999,'Original add button top state: '+JSON.stringify(sourceVisible))
  if(!sourceVisible.visible){
   await evaluate("document.querySelector('.vocabulary-controls [data-sticky-source]').scrollIntoView({block:'center',behavior:'instant'})")
   await waitFor("(()=>{const source=document.querySelector('.vocabulary-controls [data-sticky-source]'),r=source.getBoundingClientRect(),h=document.querySelector('.seasonal-header').getBoundingClientRect();return !document.querySelector('.app-floating-action--left')&&document.querySelector('.vocabulary-controls')?.dataset.scrollReveal==='visible'&&r.top>=h.bottom-1&&r.bottom<=innerHeight+1})()",'Original add button in usable viewport')
  }
  await evaluate("scrollTo({top:Math.min(document.documentElement.scrollHeight-innerHeight-400,2500),behavior:'instant'})")
  await waitFor("document.querySelector('.vocabulary-controls')?.hasAttribute('data-controls-above')&&!!document.querySelector('.app-floating-action--left')&&getComputedStyle(document.querySelector('.app-floating-action--left')).opacity==='1'",'Floating add button far down page')
  await pause(1200)
  await evaluate(`(()=>{
   const controls=document.querySelector('.vocabulary-controls'),nodes={header:document.querySelector('.seasonal-header'),controls,source:controls.querySelector('[data-sticky-source]')};
   const probe=window.__stickyGeometryProbe={counts:{header:0,controls:0,source:0},frames:0,active:true,restore:[]};
   for(const [name,el] of Object.entries(nodes)){if(!el)continue;const original=el.getBoundingClientRect;el.getBoundingClientRect=function(){probe.counts[name]++;return original.call(this)};probe.restore.push(()=>{delete el.getBoundingClientRect})}
   const frame=()=>{if(!probe.active)return;probe.frames++;requestAnimationFrame(frame)};requestAnimationFrame(frame);
  })()`)
  await send('Input.synthesizeScrollGesture',{x:640,y:570,yDistance:-240,speed:240,gestureSourceType:'mouse',preventFling:true})
  await waitFor("window.__stickyGeometryProbe.frames>=10",'Ten native scroll frames',3000)
  const polling=await evaluate(`(()=>{
   const p=window.__stickyGeometryProbe;p.active=false;p.restore.forEach(restore=>restore());
   const result={frames:p.frames,counts:p.counts,floating:!!document.querySelector('.app-floating-action--left')};
   delete window.__stickyGeometryProbe;return result;
  })()`)
  assert(polling.floating,'Floating button disappeared while far down')
  assert(Object.values(polling.counts).every(count=>count<=1),'Repeated far-offscreen button geometry polling: '+JSON.stringify(polling))
  await evaluate("scrollTo({top:0,behavior:'instant'})")
  await waitFor("!document.querySelector('.app-floating-action--left')&&document.querySelector('.vocabulary-controls')?.dataset.scrollReveal==='visible'&&!document.querySelector('.vocabulary-controls')?.hasAttribute('data-controls-above')",'Original add button restored on return')
  console.log(JSON.stringify({check:'sticky-buttons',theme:seasonal?'christmas':'nonseasonal',top:true,far:true,returned:true,...polling}))
 }
}

deadline=setTimeout(()=>{
 console.error('Production scroll test exceeded its 75-second deadline')
 for(const child of children)if(child?.pid){try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true,timeout:5000})}catch{try{child.kill()}catch{}}}
 try{staticServer?.closeAllConnections();staticServer?.close()}catch{}
 process.exit(1)
},75000)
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
 await new Promise((resolve,reject)=>{staticServer.once('error',reject);staticServer.listen(5233,'127.0.0.1',resolve)})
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
 for(const scenario of (process.argv.includes('--sticky-only')?[]:[{theme:'light',width:1280,layout:'list'},{theme:'light',width:1280,layout:'grid'}])){
  theme=scenario.theme;layout=scenario.layout
  await send('Emulation.setDeviceMetricsOverride',{width:scenario.width,height:760,deviceScaleFactor:1,mobile:scenario.width<640,screenWidth:scenario.width,screenHeight:760})
  await send('Page.navigate',{url:base+'/vocabulary'})
  let loaded=false
  for(let i=0;i<120;i++){if(await evaluate("document.body?.dataset.seasonalEvent==='christmas'&&document.querySelectorAll('[data-reveal-paint-list]').length>=5&&!!document.querySelector('.seasonal-particle')")){loaded=true;break}await pause(150)}
  assert(loaded,'Mock vocabulary page did not load')
  await pause(1600)
  await validate(phase+'-'+scenario.theme+'-'+scenario.width+'-'+scenario.layout)
 }
 if(!process.argv.includes('--sticky-only')){await validateMobileResize();await validateFavorites()}
 await validateStickyButtons()
 if(keepArtifacts)writeFileSync(resolve(root,'tests','vocabulary-scroll-audit-report.json'),JSON.stringify(results,null,2))
 console.log(process.argv.includes('--sticky-only')?'PASS seasonal/nonseasonal sticky controls':'PASS vocabulary list/grid repeat reveal, full content, interactions, Favorites and seasonal/nonseasonal sticky controls')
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
