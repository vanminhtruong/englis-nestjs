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
const base='http://127.0.0.1:5238', api='http://127.0.0.1:3055', port=9398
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
const childRecord=resolve(root,'tests','vocabulary-controls-qa-child.json')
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
 await new Promise((resolve,reject)=>{staticServer.once('error',reject);staticServer.listen(5238,'127.0.0.1',resolve)})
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
 await send('Runtime.enable');await send('Page.enable');await send('Performance.enable');await send('DOM.enable');await send('CSS.enable')
 await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{window.WebSocket=class{close(){}addEventListener(){}removeEventListener(){}};localStorage.removeItem('vocabmaster.backend-url');localStorage.setItem('token','audit-only');localStorage.setItem('locale','en');localStorage.setItem('vocabmaster.seasonal-preview','christmas')}catch(e){}"})
 
 const scenes=[{id:'christmas-dark',dark:true,width:1280},{id:'christmas-light',dark:false,width:1280},{id:'mobile-dark',dark:true,width:390},{id:'mobile-light',dark:false,width:320},{id:'normal-light',dark:false,width:1280},{id:'normal-dark',dark:true,width:1280}];
 for(const scene of scenes){
  theme=scene.dark?'dark':'light';layout='list';stress=false;
  await send('Emulation.setDeviceMetricsOverride',{width:scene.width,height:760,deviceScaleFactor:1,mobile:scene.width<640});
  await send('Page.navigate',{url:base+'/vocabulary'});
  await waitFor("!!document.querySelector('.filter-frame')&&!!document.querySelector('.vocabulary-scroll-card')",'Vocabulary toolbar loaded',18000);
  await evaluate("document.documentElement.classList.toggle('dark',"+scene.dark+");localStorage.setItem('theme','"+theme+"')");
  if(scene.id.startsWith('normal')){
   await evaluate("localStorage.removeItem('vocabmaster.seasonal-preview');window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:null}))");
   await waitFor("!document.body.dataset.seasonalEvent",'Normal theme');
  }else await waitFor("document.body.dataset.seasonalEvent==='christmas'",'Christmas theme');
  await evaluate("document.querySelector('.filter-container').scrollIntoView({block:'center',behavior:'instant'})");
  await waitFor("document.querySelector('.vocabulary-controls')?.dataset.scrollReveal==='visible'",'Reveal completed',8000);
  await pause(1400);
  const state=await evaluate(`(()=>{
   const panel=document.querySelector('.filter-container'),bg=panel.querySelector('.filter-panel__bg'),fill=panel.querySelector('.filter-panel'),search=panel.querySelector('.search-input'),button=panel.querySelector('.add-button');
   const box=el=>el.getBoundingClientRect(),r=box(panel),sr=box(search),br=box(button);
   const snow=getComputedStyle(panel,'::before');
   return {clip:getComputedStyle(bg).clipPath,fill:getComputedStyle(fill).backgroundColor,gradient:getComputedStyle(fill).backgroundImage,buttonBg:getComputedStyle(button.querySelector('.add-button__bg')).backgroundImage,snowTop:snow.top,snowImage:snow.backgroundImage!=='none',dark:document.documentElement.classList.contains('dark'),event:document.body.dataset.seasonalEvent||null,overflow:document.documentElement.scrollWidth>innerWidth+1,stack:br.top>=sr.bottom,inside:sr.left>=r.left&&br.right<=r.right+1&&br.bottom<=r.bottom+1,searchVisible:sr.width>100,buttonVisible:br.width>100,clipBox:{x:Math.max(0,Math.floor(r.left-8)),y:Math.max(0,Math.floor(r.top-19)+scrollY),width:Math.min(innerWidth,Math.ceil(r.right+8))-Math.max(0,Math.floor(r.left-8)),height:Math.ceil(r.height+38),scale:1}};
  })()`);
  assert(!state.overflow&&state.inside&&state.searchVisible&&state.buttonVisible,'Toolbar geometry '+scene.id);
  assert.equal(state.dark,scene.dark);
  assert.equal(state.stack,scene.width<768);
  if(scene.width>=768)assert.notEqual(state.clip,'none','Custom contour missing');
  if(!scene.id.startsWith('normal')){assert(state.snowImage,'Christmas snow missing');assert(Math.abs(parseFloat(state.snowTop)-(scene.width>=768?15:0)+15*13/22)<1,'Snow is not resting on the real edge: '+state.snowTop);}
  await evaluate("document.querySelector('.filter-container').scrollIntoView({block:'center',behavior:'instant'})");
  await pause(700);
  const shotClip=await evaluate(`(()=>{const el=document.querySelector('.filter-container');const r=el.getBoundingClientRect();const x=Math.max(0,Math.floor(r.left-8)), y=Math.max(0,Math.floor(r.top-20));return {x,y,width:Math.min(innerWidth-x,Math.ceil(r.width+16)),height:Math.min(innerHeight-y,Math.ceil(r.height+40))}})()`);
  const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:90,captureBeyondViewport:false});
  writeFileSync(resolve(root,'temp-imgs','vocabulary-controls-'+scene.id+'.json'),JSON.stringify(shotClip));
  writeFileSync(resolve(root,'temp-imgs','vocabulary-controls-'+scene.id+'.jpg'),Buffer.from(shot.data,'base64'));
  const {clipBox,clip,...report}=state;
  const christmas=!scene.id.startsWith('normal');
  const ornaments=await evaluate(`(()=>{const sels=['.filter-panel','.search-face','.add-button__bg','.filter-hud-frame__face'];return sels.map(sel=>{const p=document.querySelector(sel),art=p.querySelector('.hud-snow-pattern'),style=getComputedStyle(art);return {visible:style.display!=='none',images:style.backgroundImage.includes('radial-gradient')&&style.backgroundImage.includes('data:image/svg+xml'),clipped:getComputedStyle(p).clipPath!=='none',clickThrough:style.pointerEvents==='none'}})})()`);
  assert(ornaments.every(x=>x.visible===christmas&&(!christmas||(x.images&&x.clipped&&x.clickThrough))),'Snowflake layers '+scene.id);
  await evaluate("document.querySelector('.search-input').focus()");
  const {root:dom}=await send('DOM.getDocument');
  const {nodeId:inputNode}=await send('DOM.querySelector',{nodeId:dom.nodeId,selector:'.search-input'});
  await send('CSS.forcePseudoState',{nodeId:inputNode,forcedPseudoClasses:['focus','focus-visible']});
  const focus=await evaluate(`(()=>{const input=document.querySelector('.search-input'),bezel=document.querySelector('.search-bezel'),face=document.querySelector('.search-face'),tree=document.querySelector('.hud-search-field .hud-christmas-scene'),is=getComputedStyle(input),bs=getComputedStyle(bezel),fs=getComputedStyle(face);return {focused:document.activeElement===input,focusVisible:input.matches(':focus-visible'),outline:is.outlineStyle,shadow:is.boxShadow,shape:bs.clipPath!=='none'&&bs.clipPath===fs.clipPath,inset:fs.top,forest:!!tree&&getComputedStyle(tree).display!=='none'}})()`);
  assert(focus.focused&&focus.outline==='none'&&focus.shadow==='none'&&focus.shape&&focus.inset==='3px'&&focus.forest===christmas,'Shaped focus '+scene.id);
  await pause(100);
  const focusShot=await send('Page.captureScreenshot',{format:'jpeg',quality:90,captureBeyondViewport:false});
  writeFileSync(resolve(root,'temp-imgs','vocabulary-focus-'+scene.id+'.jpg'),Buffer.from(focusShot.data,'base64'));
  writeFileSync(resolve(root,'temp-imgs','vocabulary-focus-'+scene.id+'.json'),JSON.stringify(shotClip));
  await send('CSS.forcePseudoState',{nodeId:inputNode,forcedPseudoClasses:[]});
  await evaluate("document.querySelector('.search-input').blur();document.querySelector('.filters-toggle').click()");
  await waitFor("!!document.querySelector('.filters-content')&&document.querySelector('.filters-toggle').getAttribute('aria-expanded')==='true'",'Expand filters');
  await pause(350);
  const expanded=await evaluate(`(()=>{const art=document.querySelector('.filter-hud-panel-art .hud-snow-pattern'),s=getComputedStyle(art);return {visible:s.display!=='none'&&getComputedStyle(art.closest('.filter-hud-panel-art')).display!=='none',images:s.backgroundImage.includes('radial-gradient')&&s.backgroundImage.includes('data:image/svg+xml'),forest:!!document.querySelector('.filter-hud-panel-art .hud-christmas-scene'),clipped:getComputedStyle(art.closest('.filter-hud-panel-art')).clipPath!=='none'}})()`);
  assert(expanded.visible===christmas&&expanded.forest===christmas&&(!christmas||(expanded.images&&expanded.clipped)),'Expanded ornaments '+scene.id+' '+JSON.stringify(expanded));
  if(christmas){
    await evaluate("document.querySelector('.advanced-filters').scrollIntoView({block:'center',behavior:'instant'})");
    await pause(500);
    const crop=await evaluate(`(()=>{const r=document.querySelector('.advanced-filters').getBoundingClientRect();const x=Math.max(0,Math.floor(r.left-7)),y=Math.max(0,Math.floor(r.top-15));return {x,y,width:Math.min(innerWidth-x,Math.ceil(r.width+14)),height:Math.min(innerHeight-y,Math.ceil(r.height+30))}})()`);
    const img=await send('Page.captureScreenshot',{format:'jpeg',quality:85,captureBeyondViewport:false});
    writeFileSync(resolve(root,'temp-imgs','vocabulary-snow-filter-'+scene.id+'.jpg'),Buffer.from(img.data,'base64'));
    writeFileSync(resolve(root,'temp-imgs','vocabulary-snow-filter-'+scene.id+'.json'),JSON.stringify(crop));
  }
  await evaluate("document.querySelector('.filters-toggle').click()");
  await waitFor("document.querySelector('.filters-toggle').getAttribute('aria-expanded')==='false'&&getComputedStyle(document.querySelector('.filters-disclosure')).display==='none'",'Collapse filters');
  console.log(JSON.stringify({scene:scene.id,shape:clip!=='none',focus,ornaments,expanded}));
  if(scene.id==='christmas-dark'){
    await evaluate("document.querySelector('.search-input').focus()");
    await send('Input.insertText',{text:'Vocabulary'});
    await waitFor("document.querySelector('.search-input').value==='Vocabulary'&&!!document.querySelector('.search-clear')",'Search input');
    await evaluate("document.querySelector('.search-clear').click()");
    await waitFor("document.querySelector('.search-input').value===''&&!document.querySelector('.search-clear')",'Clear search');
    await evaluate("document.querySelector('.filter-container .add-button').click()");
    await waitFor("!!document.querySelector('[data-seasonal-dialog]')",'Add word modal',8000);
    console.log('PASS search input, clear and open create modal');
  }
 }
 console.log('PASS toolbar shape, theme, layout, snow and interactions');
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
