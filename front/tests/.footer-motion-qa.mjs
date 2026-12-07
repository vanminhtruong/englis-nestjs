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
const base='http://127.0.0.1:5261', api='http://127.0.0.1:3055', port=9431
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
const childRecord=resolve(root,'tests','footer-motion-qa-child.json')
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
  const cats=Array.from({length:8},(_,i)=>({id:i===0?'audit-category':'audit-category-'+i,name:'Audit Category '+i,description:'Travel',icon:'book',color:'#3B82F6',isPinned:false,vocabularyCount:3,smart:{recentActivityCount:1,idleDays:1,hasStudied:true,needsReview:false,isInterested:true}})).filter(c=>c.name.toLowerCase().includes(q));
  return {data:cats,total:cats.length,totalCategories:1,page:1,pageCount:1,limit:8,smartSummary:{interested:1,neglected:0,recommended:1}}
 }

 if(path==='/category/audit-category/vocabularies')return {id:'audit-category',name:'Audit Category',icon:'book',color:'#3B82F6',vocabularies:words};
 if(path==='/tag/audit-tag')return {id:'audit-tag',name:'audit-tag',color:'#3B82F6',vocabularyCount:32};
 if(path==='/vocabulary/tags')return words;
 if(path==='/srs/forgotten')return {data:words.slice(0,12).map((w,i)=>({...w,vocabularyId:w.id,forgottenCount:i+1,lastForgottenAt:w.createdAt})),meta:{page:1,limit:12,total:12,pageCount:1}};
 if(path==='/history')return {data:words.slice(0,12).map((w,i)=>({id:'history-'+i,userId:'audit-user',vocabularyId:w.id,action:'vocabulary_created',metadata:{word:w.word},description:'Created '+w.word,createdAt:w.createdAt,vocabulary:{...w,isFavorite:true}})),meta:{page:1,limit:12,total:12,pageCount:1}};
 if(path==='/category')return [{id:'audit-category',name:'Audit Category',icon:'book',color:'#3B82F6'}];
 if(path==='/tag')return Array.from({length:24},(_,i)=>({id:i===0?'audit-tag':'audit-tag-'+i,name:'audit-tag'+i,color:'#3B82F6',vocabularyCount:2}));
 if(path==='/vocabulary/by-learning-date')return [{date:'2026-11-21',count:words.length,vocabularies:words}];
 if(path==='/history/statistics')return {totalActivities:0,vocabulary:{total:0,created:0,updated:0,deleted:0},practice:{totalPractices:0,accuracy:0,totalScore:0}};
 if(path.startsWith('/history'))return {data:[],items:[],total:0,page:1,totalPages:0};
 if(path==='/vocabulary/settings')return {activeTabId:null,isAllTabHidden:false,isFilterExpanded:false}
 if(path==='/vocabulary/favorites/list')return {data:words,meta:{page:1,limit:32,total:32,pageCount:1}}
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
 await new Promise((resolve,reject)=>{staticServer.once('error',reject);staticServer.listen(5261,'127.0.0.1',resolve)})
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
   await waitFor("document.body?.dataset.seasonalEvent==='christmas'",'Initial event');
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


 const phase=process.argv.includes('--before')?'before':'after', verify=phase==='after';
 const outputs=[];
 for(const [event,dark,width] of [['christmas',true,1280],['christmas',false,1280],['halloween',true,1280],['christmas',true,390]]){
   await navigate('/favorites',width,dark);
   await waitFor("document.querySelectorAll('.favorites-card').length===32&&!!document.querySelector('.seasonal-footer-animation')",'Long page and footer',18000);
   await setEvent(event,dark);
   await waitFor("document.querySelector('.seasonal-footer-animation')?.dataset.footerAnimation==="+JSON.stringify(event),'Footer event');
   const result=await evaluate(`(async()=>{
     const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async fn=>{for(let i=0;i<160;i++){if(fn())return true;await sleep(25)}return false};
     const footer=document.querySelector('.seasonal-footer'),stage=footer.querySelector('.seasonal-footer-animation'),feature=footer.querySelector('.footer-feature'),brand=footer.querySelector('.footer-brand');
     const blocks=[...footer.querySelectorAll('[data-scroll-reveal]')],moving=[...stage.querySelectorAll('.moving')],imgs=[...footer.querySelectorAll('img')];
     const paused=()=>moving.every(el=>getComputedStyle(el).animationPlayState==='paused');
     const active=()=>moving.every(el=>getComputedStyle(el).animationPlayState==='running');
     const center=el=>el.scrollIntoView({block:'center',behavior:'instant'});
     scrollTo({top:0,behavior:'instant'});
     if(!await until(paused))throw Error('Offscreen animation did not pause');
     const offscreenLayersReleased=moving.every(el=>getComputedStyle(el).willChange==='auto');
     const reserved=footer.querySelectorAll('[data-footer-paint][data-reveal-paint]').length;
     center(stage);
     if(!await until(()=>stage.dataset.scrollReveal==='visible'&&feature.dataset.scrollReveal==='visible'&&active()))throw Error('Footer animation did not resume');
     if(!await until(()=>imgs.filter(i=>i.closest('.seasonal-footer-animation')||i.classList.contains('seasonal-footer-art')).every(i=>i.complete&&i.naturalWidth>0)))throw Error('Footer art failed to load');
     const texts=footer.textContent,assets=imgs.map(i=>i.getAttribute('src')).join('|');
     const settledHeight=document.documentElement.scrollHeight,footerHeight=footer.offsetHeight;
     const sample=[];
     const summary=times=>{const sorted=times.slice().sort((a,b)=>a-b),sum=times.reduce((a,b)=>a+b,0);return {fps:+(1000*times.length/sum).toFixed(1),p95:+sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))].toFixed(1)}};
     for(let j=0;j<3;j++){
       const end=document.documentElement.scrollHeight-innerHeight, start=Math.max(0,end-footer.offsetHeight-420);
       scrollTo({top:start,behavior:'instant'});await sleep(240);
       const times=[];let last=performance.now(),begin=last;
       await new Promise(resolve=>{function tick(t){if(t>last)times.push(t-last);last=t;const d=Math.min(1,(t-begin)/1800);scrollTo({top:start+(end-start)*(d<.5?d*2:2-d*2),behavior:'instant'});if(d<1)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});
       sample.push(summary(times));
     }
     scrollTo({top:0,behavior:'instant'});
     const outside=await until(()=>stage.dataset.scrollReveal==='outside'&&paused());
     const far=await until(()=>moving.every(el=>getComputedStyle(el).willChange==='auto'));
     const reservedAfter=footer.querySelectorAll('[data-footer-paint][data-reveal-paint]').length;
     const stableHeight=Math.abs(document.documentElement.scrollHeight-settledHeight)<=4&&Math.abs(footer.offsetHeight-footerHeight)<=2;
     center(stage);
     const replay=await until(()=>stage.dataset.scrollReveal==='entering');
     const resumed=await until(()=>stage.dataset.scrollReveal==='visible'&&active());
     const currentAssets=imgs.map(i=>i.getAttribute('src')).join('|');
     const input=footer.querySelector('input[type=email]');center(input);await until(()=>input.closest('[data-scroll-reveal]').dataset.scrollReveal==='visible');input.focus();
     const focus=document.activeElement===input;
     const effects=moving.map(el=>getComputedStyle(el).animationName);
     return {blocks:blocks.length,assetCount:imgs.length,gifts:stage.querySelectorAll('.gift-layer,.gift-group').length,objects:stage.querySelectorAll('.scene-object').length,reserved,reservedAfter,offscreenLayersReleased,outside,far,replay,resumed,stableHeight,focus,detail:footer.textContent===texts&&currentAssets===assets,effects,overflow:document.documentElement.scrollWidth>innerWidth+1,sample};
   })()`);
   assert(result.outside&&result.far&&result.replay&&result.resumed&&result.stableHeight&&result.focus&&result.detail&&!result.overflow,JSON.stringify(result));
   assert(result.effects.length===2&&result.effects.every(e=>e!=='none'),'Motion effects missing');
   assert(event==='christmas'?result.gifts===6:result.objects===4,'Missing seasonal decorations');
   if(verify)assert(result.reservedAfter>0&&(width<1024||result.reserved>0),'Offscreen footer paint reservation missing');
   outputs.push({event,dark,width,...result});console.log(JSON.stringify(outputs.at(-1)));
 }
 if(verify){
   await navigate('/about',1280,true);
   await waitFor("!!document.querySelector('.seasonal-footer-animation')",'About footer',12000);
   await evaluate("document.querySelector('.seasonal-footer-animation').scrollIntoView({block:'center',behavior:'instant'})");
   for(const event of events)for(const dark of [true,false]){
     await setEvent(event,dark);
     await waitFor("document.querySelector('.seasonal-footer-animation')?.dataset.footerAnimation==="+JSON.stringify(event),'Theme scene');
     const check=await evaluate(`(async()=>{
       const stage=document.querySelector('.seasonal-footer-animation');stage.scrollIntoView({block:'center',behavior:'instant'});
       const images=[...stage.querySelectorAll('img'),document.querySelector('.seasonal-footer-art')].filter(Boolean);
       await Promise.all(images.map(i=>i.decode()));
       for(let j=0;j<120;j++){if(stage.dataset.scrollReveal==='visible'&&[...stage.querySelectorAll('.moving')].every(el=>getComputedStyle(el).animationPlayState==='running'))break;await new Promise(r=>setTimeout(r,25))}
       return {event:stage.dataset.footerAnimation,dark:document.documentElement.classList.contains('dark'),assets:images.every(i=>i.naturalWidth>0),moving:stage.querySelectorAll('.moving').length,running:[...stage.querySelectorAll('.moving')].every(el=>getComputedStyle(el).animationPlayState==='running'),overflow:document.documentElement.scrollWidth>innerWidth+1};
     })()`);
     assert(check.event===event&&check.dark===dark&&check.assets&&check.moving===2&&check.running&&!check.overflow,JSON.stringify(check));console.log('PASS footer '+event+' '+(dark?'dark':'light'));
   }
 }
 writeFileSync(resolve(root,'temp-imgs','footer-motion-'+phase+'.json'),JSON.stringify(outputs,null,2));
 console.log('PASS shared footer offscreen, replay, geometry, focus and retained assets');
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