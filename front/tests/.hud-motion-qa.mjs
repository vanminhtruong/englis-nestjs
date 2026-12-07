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
const base='http://127.0.0.1:5259', api='http://127.0.0.1:3055', port=9429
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
const childRecord=resolve(root,'tests','hud-motion-qa-child.json')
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
 if(path==='/category/page'){
  const q=(url.searchParams.get('search')||'').toLowerCase();
  const cats=[{id:'audit-category',name:'Audit Category',description:'Travel',icon:'book',color:'#3B82F6',isPinned:false,vocabularyCount:3,smart:{recentActivityCount:1,idleDays:1,hasStudied:true,needsReview:false,isInterested:true}}].filter(c=>c.name.toLowerCase().includes(q));
  return {data:cats,total:cats.length,totalCategories:1,page:1,pageCount:1,limit:8,smartSummary:{interested:1,neglected:0,recommended:1}}
 }
 if(path==='/category')return [{id:'audit-category',name:'Audit Category',icon:'book',color:'#3B82F6'}];
 if(path==='/tag')return [{id:'audit-tag',name:'Audit Tag'}];
 if(path==='/vocabulary/by-learning-date')return [{date:'2026-11-21',count:words.length,vocabularies:words}];
 if(path==='/history/statistics')return {totalActivities:0,vocabulary:{total:0,created:0,updated:0,deleted:0},practice:{totalPractices:0,accuracy:0,totalScore:0}};
 if(path.startsWith('/history'))return {data:[],items:[],total:0,page:1,totalPages:0};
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
},180000)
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
 await new Promise((resolve,reject)=>{staticServer.once('error',reject);staticServer.listen(5259,'127.0.0.1',resolve)})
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
 
 
 const events=['christmas','newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','halloween','teachersDay'];
 async function navigate(path,width,dark){
   theme=dark?'dark':'light';layout='list';stress=false;
   await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<640});
   await send('Page.navigate',{url:base+path});
   await waitFor("document.body.dataset.seasonalEvent==='christmas'",'Initial event');
   await evaluate("document.documentElement.classList.toggle('dark',"+dark+");localStorage.setItem('theme','"+theme+"')");
 }
 async function setEvent(event,dark){
   theme=dark?'dark':'light';
   await evaluate("document.documentElement.classList.toggle('dark',"+dark+");localStorage.setItem('theme','"+theme+"');localStorage.setItem('vocabmaster.seasonal-preview',"+JSON.stringify(event)+");window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:"+JSON.stringify(event)+"}))");
   await waitFor("document.body.dataset.seasonalEvent==="+JSON.stringify(event),'Event '+event,6000);
 }
 async function shot(name,selector){
   await evaluate("document.querySelector("+JSON.stringify(selector)+").scrollIntoView({block:'center',behavior:'instant'})");
   await pause(350);
   const crop=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(),x=Math.max(0,Math.floor(r.left-6)),y=Math.max(0,Math.floor(r.top-16));return {x,y,width:Math.min(innerWidth-x,Math.ceil(r.width+12)),height:Math.min(innerHeight-y,Math.ceil(r.height+32))}})()`);
   const img=await send('Page.captureScreenshot',{format:'jpeg',quality:80,captureBeyondViewport:false});
   writeFileSync(resolve(root,'temp-imgs','global-hud-'+name+'.jpg'),Buffer.from(img.data,'base64'));
   writeFileSync(resolve(root,'temp-imgs','global-hud-'+name+'.json'),JSON.stringify(crop));
 }


 const metrics=[];
 const verifying=process.argv.includes('--verify');
 const scenarios=verifying?[{event:'christmas',dark:true,width:1280,layout:'list'},{event:'christmas',dark:false,width:1280,layout:'grid'}]:process.argv.includes('--quick')?[
   {event:'christmas',dark:true,width:1280,layout:'list'},
   {event:'christmas',dark:false,width:1280,layout:'grid'},
   {event:'halloween',dark:true,width:1280,layout:'list'}
 ]:[
   {event:'christmas',dark:true,width:1280,layout:'list'},
   {event:'christmas',dark:false,width:1280,layout:'grid'},
   {event:'halloween',dark:true,width:1280,layout:'list'},
   {event:'christmas',dark:true,width:390,layout:'list'}
 ];
 for(const sc of scenarios){
   theme=sc.dark?'dark':'light';layout=sc.layout;stress=true;
   await send('Emulation.setDeviceMetricsOverride',{width:sc.width,height:900,deviceScaleFactor:1,mobile:sc.width<640});
   await send('Page.navigate',{url:base+'/vocabulary'});
   await waitFor("document.querySelectorAll('.vocabulary-scroll-card').length===32&&!!document.querySelector('.hud-filter-toggle')",'32 synthetic cards',18000);
   await setEvent(sc.event,sc.dark);
   await evaluate("document.querySelector('.vocabulary-controls').scrollIntoView({block:'center',behavior:'instant'})");
   await waitFor("document.querySelector('.vocabulary-controls')?.dataset.scrollReveal==='visible'",'Controls revealed',8000);
   await pause(700);
   if(verifying){
     await waitFor("Array.from(document.querySelectorAll('.vocabulary-controls img[data-hud-scene-cache]')).some(i=>i.currentSrc.startsWith('blob:')&&i.complete&&i.naturalWidth>=2880)",'High-resolution texture ready',12000);
     const result=await evaluate(`(async()=>{
       const img=[...document.querySelectorAll('.vocabulary-controls img[data-hud-scene-cache]')].find(i=>i.currentSrc.startsWith('blob:')&&i.complete);
       const original=new Image();original.src=img.src;await original.decode();
       const pixels=(source)=>{const c=document.createElement('canvas');c.width=480;c.height=112;const ctx=c.getContext('2d');ctx.drawImage(source,0,0,480,112);return ctx.getImageData(0,0,480,112).data};
       const a=pixels(original),b=pixels(img);let error=0,opaque=0;
       for(let i=0;i<a.length;i++){error+=Math.abs(a[i]-b[i]);if(i%4===3&&b[i]>0)opaque++}
       const meanPixelError=error/a.length;
       const card=document.querySelector('.vocabulary-scroll-card');card.scrollIntoView({block:'center',behavior:'instant'});
       const wait=async(fn)=>{for(let i=0;i<120;i++){if(fn())return true;await new Promise(r=>setTimeout(r,25))}return false};
       const visible=await wait(()=>card.dataset.scrollReveal==='visible');
       window.scrollTo({top:Math.min(document.documentElement.scrollHeight-innerHeight,card.offsetTop+2600),behavior:'instant'});
       const outside=await wait(()=>card.dataset.scrollReveal==='outside');
       card.scrollIntoView({block:'center',behavior:'instant'});
       const replay=await wait(()=>card.dataset.scrollReveal==='entering');
       return {textureLoaded:img.currentSrc.startsWith('blob:'),vectorSource:img.src.startsWith('data:image/svg+xml'),meanPixelError:+meanPixelError.toFixed(3),opaque,visible,outside,replay};
     })()`);
     assert(result.textureLoaded&&result.vectorSource&&result.opaque>1000&&result.meanPixelError<15&&result.visible&&result.outside&&result.replay,JSON.stringify(result));
     console.log(JSON.stringify({mode:sc.dark?'dark':'light',...result}));continue;
   }
   const result=await evaluate(`(async()=>{
     const panel=document.querySelector('.filters-disclosure'),toggle=document.querySelector('.hud-filter-toggle'),search=document.querySelector('.hud-search-field input');
     const results=document.querySelector('[data-vocabulary-results-motion]');
     const sleep=ms=>new Promise(r=>setTimeout(r,ms));
     const frame=()=>new Promise(r=>requestAnimationFrame(r));
     const summary=times=>{const s=times.slice().sort((a,b)=>a-b),n=s.length;return {frames:n,fps:+(1000*n/(times.reduce((a,b)=>a+b,0)||1)).toFixed(1),p95:+(s[Math.min(n-1,Math.floor(n*.95))]||0).toFixed(1),max:+(s[n-1]||0).toFixed(1),over25:times.filter(x=>x>25).length}};
     const sample=async(ms,action,perFrame)=>{let samples=[],start=performance.now(),prev=start;action?.();await new Promise(resolve=>{function tick(t){const dt=t-prev;if(dt>0)samples.push(dt);prev=t;perFrame?.(Math.min(1,(t-start)/ms));if(t-start<ms)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});return summary(samples)};
     const toggles=[];
     for(let i=0;i<4;i++){
       const expected=toggle.getAttribute('aria-expanded')!=='true';
       const before=performance.now();
       let visibleAt=null;
       const perf=await sample(420,()=>toggle.click(),()=>{if(visibleAt===null&&toggle.getAttribute('aria-expanded')===String(expected))visibleAt=performance.now()-before});
       await sleep(140);
       const visible=getComputedStyle(panel).display!=='none';
       if(visible!==expected||toggle.getAttribute('aria-expanded')!==String(expected))throw Error('Disclosure state did not settle');
       if(results.getAnimations().length)throw Error('Results motion not cleaned up');
       toggles.push({expanded:expected,inputFeedback:+(visibleAt||0).toFixed(1),...perf});
     }
     const start=scrollY,dist=Math.min(900,document.documentElement.scrollHeight-innerHeight-start);
     const scrolling=[];
     for(let i=0;i<2;i++){
       scrollTo({top:start,behavior:'instant'});await sleep(180);
       scrolling.push(await sample(1200,null,t=>scrollTo({top:start+dist*(t<.5?t*2:2-t*2),behavior:'instant'})));
     }
     search.focus();await frame();const focused=document.activeElement===search;search.blur();
     // Verify rapid reversal always settles and preserves controls.
     toggle.click();await sleep(45);toggle.click();await sleep(45);toggle.click();await sleep(650);
     const reversal=toggle.getAttribute('aria-expanded')==='true'&&getComputedStyle(panel).display!=='none'&&!panel.inert;
     const art=[...document.querySelectorAll('.vocabulary-controls img[data-hud-scene-cache]')];
     const shared=art.length>=4&&art.every(i=>i.getAttribute('src')===art[0].getAttribute('src')&&i.complete&&i.naturalWidth>0);
     return {toggles,scrolling,focused,reversal,shared,overflow:document.documentElement.scrollWidth>innerWidth+1};
   })()`);
   assert(result.focused&&result.reversal&&result.shared&&!result.overflow,JSON.stringify(result));
   metrics.push({...sc,...result});console.log(JSON.stringify(metrics.at(-1)));
 }
 if(!verifying)writeFileSync(resolve(root,'temp-imgs','hud-motion-'+(process.argv.includes('--before')?'before':'after')+'.json'),JSON.stringify(metrics,null,2));
 console.log('PASS disclosure, rapid reversal, search focus, shared art and scroll timing');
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