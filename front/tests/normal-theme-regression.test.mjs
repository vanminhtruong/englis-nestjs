// Actual built SPA in a fresh synthetic Chrome context. Never uses real data.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer } from 'node:http'
import { resolve, dirname, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const dist=resolve(root,process.env.NORMAL_THEME_QA_DIST||'dist-normal-theme-qa')
const chrome=['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const now='2026-11-25T09:00:00Z'
const category={id:'audit-category',name:'Audit category',icon:'book',color:'#986aa5',description:'Synthetic category',vocabularyCount:32,createdAt:now,updatedAt:now}
const tag={id:'audit-tag',name:'Audit tag',color:'#986aa5',vocabularyCount:32,createdAt:now,updatedAt:now}
const image='data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60" fill="#eeeeee"/><circle cx="70" cy="20" r="16" fill="#fd97ce"/></svg>').toString('base64')
const words=Array.from({length:32},(_,i)=>({id:'audit-word-'+i,word:'Audit word '+(i+1),meaning:'Example meaning with readable text',pronunciation:'/word/',example:'Example sentence',difficulty:'medium',masteryLevel:'new',correctCount:0,incorrectCount:0,isFavorite:true,tags:['audit-tag'],categories:[category],image:i%5===0?image:null,backgroundUrl:i===1?image:null,animatedBackground:null,createdAt:now,updatedAt:now}))
const page=data=>({data,items:data,vocabularies:data,total:data.length,page:1,limit:data.length,pageCount:1,totalPages:1,meta:{page:1,limit:data.length,total:data.length,pageCount:1}})
let theme='dark',base,server,child,ws,seq=0,init,auth=false
const pending=new Map()
let auditAccount='audit-user', failPreference=false, preferenceWrites=0
const preferences=new Map([['audit-user',true],['audit-second',true]])
const seasonalPreferences=new Map()
let scheduledChristmas=false
function fixture(path) {
 if(path==='/seasonal/state'){
  if(!scheduledChristmas)return {serverNow:Date.now(),nextSyncAt:Date.now()+30000,active:null}
  const serverNow=Date.UTC(2026,11,24,12),startsAt=Date.UTC(2026,11,20,17),endsAt=Date.UTC(2026,11,27,17)
  return {serverNow,nextSyncAt:serverNow+30000,active:{status:'active',eventId:'christmas',startsAt,endsAt,event:{id:'christmas',tone:'christmas',symbol:'*',start:Date.UTC(2026,11,21),end:Date.UTC(2026,11,27)}}}
 }
 if(path==='/auth/me')return {id:auditAccount,fullName:'Theme audit',email:'audit@example.invalid',theme,vocabularyLayout:'list',totalWords:32,totalScore:0,seasonalThemesEnabled:seasonalPreferences.get(auditAccount)??false,normalPatternEnabled:preferences.get(auditAccount)}
 if(path==='/vocabulary/settings')return {activeTabId:null,isAllTabHidden:false,isFilterExpanded:false}
 if(path==='/vocabulary')return page(words)
 if(path==='/vocabulary/favorites/list')return page(words.slice(0,8))
 if(path==='/vocabulary/by-learning-date')return Array.from({length:8},(_,i)=>({date:'2026-11-'+(25-i),count:4,topic:'Audit topic '+(i+1),backgroundUrl:i===1?image:null,vocabularies:words.slice(i*4,i*4+4)}))
 if(path==='/category/page')return {...page([category]),totalCategories:1,smartSummary:{interested:0,neglected:0,recommended:0}}
 if(path==='/category')return [category]
 if(path==='/category/audit-category/vocabularies')return {...category,vocabularies:words}
 if(path==='/tag')return [tag]
 if(path==='/tag/audit-tag')return tag
 if(path==='/history')return page([{id:'audit-history',userId:'audit-user',action:'vocabulary_created',createdAt:now,metadata:{word:'Audit word',translation:'Meaning'}}])
 if(path==='/history/statistics')return {vocabulary:{created:1,updated:0,deleted:0,total:1},practice:{totalPractices:0,correctAnswers:0,incorrectAnswers:0,accuracy:0,totalScore:0,totalTimeSpent:0,averageTimePerPractice:0},totalActivities:1}
 if(path==='/voice/shared')return {voices:[{key:'audit',name:'Audit English',languageCode:'en-US',gender:'female',provider:'mock',isDefault:true}],preferredKey:'audit',effectiveKey:'audit'}
 if(path==='/voice')return []
 if(path==='/vocabulary/practice/count')return {count:32}
 if(path.startsWith('/vocabulary/date-group-background/'))return {backgroundUrl:null}
 if(path==='/srs/forgotten')return page([{vocabularyId:'audit-word-0',word:'Audit word 1',pronunciation:'/word/',meaning:'Example meaning',forgottenCount:2,lastForgottenAt:now}])
 if(path==='/srs/upcoming'||path==='/srs/history')return page([])
 if(path==='/srs/overview')return {totalWords:32,newWords:24,learningWords:6,masteredWords:2,dueWords:4,availableWords:6,reviewed24h:2,nextReviewAt:null}
 if(path==='/learning-progress')return {totalWords:32,masteredWords:2,learningWords:6,newWords:24,masteryPercentage:6,totalScore:25,averageScore:80,rank:'beginner',rankProgress:25,practiceStats:{totalPractices:2,flashcardCount:1,multipleChoiceCount:1,typingCount:0,listeningCount:0,snakeCount:0,correctAnswers:8,wrongAnswers:2,accuracy:80,totalTimeSpent:90},streak:{currentStreak:1,longestStreak:2,lastPracticeDate:now,isActiveToday:true},weeklyProgress:[{date:'2026-11-25',dayName:'Wed',practiceCount:2,wordsLearned:5,score:25}],achievements:[]}
 return []
}
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},10000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v)},reject:e=>{clearTimeout(t);reject(e)}});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value}
async function wait(expression,description,ms=7000){const end=Date.now()+ms;while(Date.now()<end){try{if(await ev(expression))return}catch{}await sleep(80)}throw Error('Missing '+description)}
async function go(route,mode='dark',width=1280,loggedIn=true,preview=null){
 theme=mode;auth=loggedIn
 if(init)await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:init})
 const source="try{localStorage.setItem('theme',"+JSON.stringify(mode)+");localStorage.setItem('locale','en');localStorage.removeItem('vocabmaster.backend-url');"+(auth?"localStorage.setItem('token','audit-only');":"localStorage.removeItem('token');")+(preview?"localStorage.setItem('vocabmaster.seasonal-preview',"+JSON.stringify(preview)+");":"localStorage.removeItem('vocabmaster.seasonal-preview');")+"}catch{}"
 init=(await send('Page.addScriptToEvaluateOnNewDocument',{source})).identifier
 await send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:width<640})
 await send('Page.navigate',{url:base+route})
 const expectedEvent=preview??(loggedIn&&scheduledChristmas&&seasonalPreferences.get(auditAccount)?'christmas':null)
 await wait("location.pathname==="+JSON.stringify(route)+"&&!!document.querySelector('.seasonal-content > *')&&document.documentElement.classList.contains('dark')==="+(mode==='dark')+"&&"+(expectedEvent?"document.body.dataset.seasonalEvent==="+JSON.stringify(expectedEvent):"document.body.hasAttribute('data-normal-theme')"),route+' '+mode)
 await sleep(200)
}
const readSurface=sel=>ev("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");if(!e)return null;const s=getComputedStyle(e);return {background:s.backgroundColor,image:s.backgroundImage,filter:s.backdropFilter,color:s.color,opacity:s.opacity}})()")
function rgbaList(text){return [...text.matchAll(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g)].map(m=>[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]])}
function luminance(rgb){return rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function solidOver(c,b){return c.slice(0,3).map((v,i)=>v*c[3]+b[i]*(1-c[3]))}
function verifySurface(s,mode,name,min=.88){
 assert(s,name+' missing')
 const colors=rgbaList(s.background+' '+s.image).filter(c=>c[3]>.001)
 assert(colors.length,name+' has no readable base')
 // Decorative highlight over a dense base is allowed, not a substitute for it.
 const baseColors=colors.filter(c=>c[3]>=min)
 assert(baseColors.length,name+' background too transparent: '+s.background+' '+s.image)
 if(mode==='dark')assert(baseColors.every(c=>Math.max(...c.slice(0,3))-Math.min(...c.slice(0,3))<=1&&Math.max(...c.slice(0,3))<=42),name+' not neutral black: '+JSON.stringify(baseColors))
 else assert(baseColors.every(c=>Math.min(...c.slice(0,3))>=225),name+' not a light surface')
 assert.equal(s.filter,'none',name+' expensive backdrop blur')
 return baseColors
}
async function inspect(sel,mode,name=sel,min=.88){await wait("!!document.querySelector("+JSON.stringify(sel)+")",name);return verifySurface(await readSurface(sel),mode,name,min)}
// Compare actual computed browser styles to the shared normal token, including
// dark-mode specificity and the scoped CSS loaded by async routes.
async function tokenStyle(sel,property,value,minimum=1){
 await wait("document.querySelectorAll("+JSON.stringify(sel)+").length >= "+minimum,sel);
 const rows=await ev("(()=>{const nodes=[...document.querySelectorAll("+JSON.stringify(sel)+")];return nodes.map(e=>{const test=document.createElement('span');e.parentElement.append(test);test.style.setProperty("+JSON.stringify(property)+","+JSON.stringify(value)+");const expected=getComputedStyle(test).getPropertyValue("+JSON.stringify(property)+");test.remove();return {actual:getComputedStyle(e).getPropertyValue("+JSON.stringify(property)+"),expected}})})()");
 assert(rows.length>=minimum,sel+' missing');
 for(const row of rows)assert.equal(row.actual,row.expected,sel+' '+property);
}
async function distinctGradients(sel,minimum){
 await wait("document.querySelectorAll("+JSON.stringify(sel)+").length >= "+minimum,sel);
 const fills=await ev("Array.from(document.querySelectorAll("+JSON.stringify(sel)+"),e=>getComputedStyle(e).backgroundImage)");
 assert(fills.every(v=>v!=='none')&&new Set(fills).size>=minimum,sel+' original accent variation');
}
async function actionStyle(sel,mode){
 return mode==='dark'?tokenStyle(sel,'background-color','var(--normal-action)'):tokenStyle(sel,'background-image','var(--normal-light-action-fill)');
}
async function forceHover(sel,callback){
 const root=(await send('DOM.getDocument')).root.nodeId;
 const nodeId=(await send('DOM.querySelector',{nodeId:root,selector:sel})).nodeId;
 assert(nodeId,sel+' hover target missing');
 await send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']});
 try { await sleep(420);await callback() } finally { await send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]}) }
}


async function scrollPalette(mode,holiday=false){
 const result=await ev(`(()=>{
  const root=document.documentElement;
  const panel=document.createElement('div');panel.className='scrollbar-custom';panel.style.cssText='position:fixed;left:0;top:0;width:120px;height:100px;overflow:scroll;pointer-events:none';
  const content=document.createElement('div');content.style.cssText='width:400px;height:400px';panel.append(content);document.body.append(panel);
  try{
   const resolveColor=(el,value)=>{const probe=document.createElement('span');el.append(probe);probe.style.color=value;const c=getComputedStyle(probe).color;probe.remove();return c};
   const rows=[root,panel,...document.querySelectorAll('.dropdown-menu-inner')].map(el=>{
    const s=getComputedStyle(el);const thumb=getComputedStyle(el,'::-webkit-scrollbar-thumb');const track=getComputedStyle(el,'::-webkit-scrollbar-track');
    return {start:resolveColor(el,'var(--app-scroll-start)'),end:resolveColor(el,'var(--app-scroll-end)'),hoverStart:resolveColor(el,'var(--app-scroll-hover-start)'),hoverEnd:resolveColor(el,'var(--app-scroll-hover-end)'),track:resolveColor(el,'var(--app-scroll-track)'),thumbImage:thumb.backgroundImage,trackColor:track.backgroundColor,expectedImage:(()=>{const p=document.createElement('span');el.append(p);p.style.backgroundImage=holidayPlaceholder?'linear-gradient(180deg,var(--app-scroll-start),var(--app-scroll-middle) 48%,var(--app-scroll-end))':'linear-gradient(180deg,var(--app-scroll-start),var(--app-scroll-end))';const v=getComputedStyle(p).backgroundImage;p.remove();return v})(),width:s.getPropertyValue('--app-scroll-size').trim()};
   });
   panel.scrollTop=55;panel.scrollLeft=65;
   return {rows,vertical:panel.scrollTop,horizontal:panel.scrollLeft,normal:root.hasAttribute('data-normal-theme'),tone:root.dataset.seasonalTone,expected:[resolveColor(root,'rgb(var(--app-primary-500))'),resolveColor(root,'rgb(var(--app-secondary-500))'),resolveColor(root,'rgb(var(--app-primary-400))'),resolveColor(root,'rgb(var(--app-secondary-400))')]};
  }finally{panel.remove()}
 })()`.replace('holidayPlaceholder',String(holiday)));
 assert.equal(result.normal,!holiday,'root palette lifecycle');
 assert.equal(result.vertical,55,'vertical scroll');assert.equal(result.horizontal,65,'horizontal scroll');
 assert.equal(result.rows[0].width,'10px');assert.equal(result.rows[1].width,'8px');
 for(const row of result.rows){
  assert.equal(row.thumbImage,row.expectedImage,'actual scrollbar gradient');
  assert.equal(row.trackColor,row.track,'actual scrollbar track');
  assert.notEqual(row.thumbImage,'none','scrollbar gradient missing');
  assert.equal(row.start,result.rows[0].start,'nested palette');assert.equal(row.end,result.rows[0].end,'nested palette');
  if(!holiday){
   assert.equal(row.start,result.expected[mode==='dark'?2:0]);assert.equal(row.end,result.expected[mode==='dark'?3:1]);
   const colors=[row.start,row.end,row.hoverStart,row.hoverEnd].map(c=>rgbaList(c)[0]);
   assert(colors.every(Boolean),'scrollbar color resolution');
   if(mode==='dark')assert(colors.every(c=>Math.max(...c.slice(0,3))-Math.min(...c.slice(0,3))<=1),'rainbow scrollbar');
   const track=rgbaList(row.track)[0];assert(track,'track color');
   const bg=mode==='dark'?[5,5,5]:[245,247,255];
   assert(colors.every(c=>contrast(solidOver(c,bg),solidOver(track,bg))>=3),'scrollbar contrast');
  }
 }
 if(holiday){assert.equal(result.tone,'christmas');assert.notEqual(result.rows[0].start,result.rows[0].end);assert(result.rows[0].thumbImage.includes('48%'),'Christmas gold middle lost')}
}
async function cubePalette(mode){
 await wait("document.querySelectorAll('.cube-face').length===6",'six cube faces',15000);
 if(mode==='dark'){
 for(const [face,fill] of Object.entries({front:'var(--cube-lit), var(--cube-base)',back:'var(--cube-lit), var(--cube-base)',right:'var(--cube-base), var(--cube-depth)',left:'var(--cube-base), var(--cube-depth)',top:'var(--cube-reflection), var(--cube-lit)',bottom:'var(--cube-depth), var(--cube-base)'})){
  await tokenStyle('.cube-face.'+face,'background-image','linear-gradient(135deg, '+fill+')');
 }
 await tokenStyle('.cube-face','color','var(--cube-ink)',6);
 await tokenStyle('.cube-face','border-top-color','var(--cube-edge)',6);
 }else{
  await tokenStyle('.cube-face','color','var(--normal-ink)',6);
  await tokenStyle('.cube-face','border-top-color','var(--normal-line-strong)',6);
  await distinctGradients('.cube-face',6);
 }
 await tokenStyle('.cube-shadow','background-image','radial-gradient(ellipse at center, var(--normal-decor-glow), transparent 70%)');
 await tokenStyle('.cube-glow','background-image','radial-gradient(ellipse at center, var(--normal-decor-glow), transparent 60%)');
 const rows=await ev("Array.from(document.querySelectorAll('.cube-face'),e=>({image:getComputedStyle(e).backgroundImage,color:getComputedStyle(e).color,transform:getComputedStyle(e).transform}))");
 const bg=mode==='dark'?[5,5,5]:[245,247,255];
 for(const row of rows){const colors=rgbaList(row.image);const ink=rgbaList(row.color)[0];assert(colors.length===2&&ink,'cube color resolution');assert(colors.every(c=>c[3]>=.9&&contrast(ink,solidOver(c,bg))>=4.5),'cube contrast');if(mode==='dark')assert(colors.every(c=>Math.max(...c.slice(0,3))-Math.min(...c.slice(0,3))<=1),'rainbow cube');assert.notEqual(row.transform,'none','3D plane lost')}
 assert(await ev("getComputedStyle(document.querySelector('.cube')).animationName!=='none'"),'rotation lost');
}
async function cubeInteraction(){
 await ev("document.querySelector('[data-home-model-expand]').click()");
 await wait("document.querySelector('#home-model-preview').matches(':modal')",'expanded 3D preview');
 await ev("document.querySelector('.cube-container').dispatchEvent(new MouseEvent('mousedown',{button:0,clientX:100,clientY:100,bubbles:true}))");
 await wait("document.querySelector('.cube').classList.contains('is-dragging')",'cube drag start');
 const before=await ev("document.querySelector('.cube').style.transform");
 await ev("window.dispatchEvent(new MouseEvent('mousemove',{clientX:150,clientY:120,bubbles:true}))");
 await wait("document.querySelector('.cube').style.transform!=="+JSON.stringify(before),'cube drag rotation');
 await ev("window.dispatchEvent(new MouseEvent('mouseup',{clientX:150,clientY:120,bubbles:true}))");
 await wait("!document.querySelector('.cube').classList.contains('is-dragging')",'cube drag end');
 await ev("document.querySelector('[data-home-model-close]').click()");
 await wait("!document.querySelector('#home-model-preview').matches(':modal')",'close 3D preview');
}

async function readable(mode){
 const a=await ev("(()=>{const s=getComputedStyle(document.body);return ['--normal-ink','--normal-muted','--normal-action','--normal-action-ink','--normal-title-start','--normal-title-end'].map(k=>{const e=document.createElement('span');e.style.color=s.getPropertyValue(k);document.body.append(e);const c=getComputedStyle(e).color;e.remove();return c})})()")
 const colors=a.map(c=>rgbaList(c)[0])
 const conservative=mode==='dark'?[47,47,47]:[225,225,225]
 const ratios=[contrast(colors[0],conservative),contrast(colors[1],conservative),contrast(colors[2],colors[3]),contrast(colors[4],conservative),contrast(colors[5],conservative)]
 assert(ratios.every(v=>v>=4.5),'Weak text contrast: '+JSON.stringify(ratios))
 console.log(mode+' conservative contrast '+ratios.map(v=>v.toFixed(2)).join(', '))
}
async function overflow(){assert(await ev("document.documentElement.scrollWidth<=innerWidth+2"),'Horizontal overflow in synthetic viewport')}
async function scrolling(sel){
 const stats=await ev("(async()=>{const el=document.querySelector("+JSON.stringify(sel)+");const until=async(p)=>{for(let i=0;i<100;i++){if(p())return true;await new Promise(r=>setTimeout(r,25))}return false};el.scrollIntoView({block:'center',behavior:'instant'});const first=await until(()=>el.dataset.scrollReveal==='visible');scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});const outside=await until(()=>el.dataset.scrollReveal==='outside');el.scrollIntoView({block:'center',behavior:'instant'});const replay=await until(()=>el.dataset.scrollReveal==='entering'||el.dataset.scrollReveal==='visible');await until(()=>el.dataset.scrollReveal==='visible');const times=[];let previous;for(let i=0;i<90;i++){const t=await new Promise(r=>requestAnimationFrame(r));if(previous!==undefined)times.push(t-previous);previous=t;scrollBy({top:i<45?95:-95,behavior:'instant'})}times.sort((a,b)=>a-b);return {first,outside,replay,median:times[Math.floor(times.length/2)],p95:times[Math.floor(times.length*.95)],fps:1000/(times.reduce((a,b)=>a+b,0)/times.length)}})()")
 assert(stats.first&&stats.outside&&stats.replay,'Repeated scroll reveal missing: '+JSON.stringify(stats))
 console.log('Scroll '+sel+' '+JSON.stringify(stats))
}
test('normal theme: real Chrome computed colors, routes, scroll and seasonal isolation',{timeout:110000},async t=>{
 assert(chrome&&existsSync(resolve(dist,'index.html')),'Test build and Chrome required')
 const temp=mkdtempSync(resolve(tmpdir(),'black-glass-audit-'))
 const children=[]
 try{
 server=createServer(async(req,res)=>{try{const u=new URL(req.url,base||'http://localhost');if(u.pathname==='/api/auth/profile'&&req.method==='PUT'){let raw='';for await(const chunk of req)raw+=chunk;const payload=JSON.parse(raw);preferenceWrites++;if(failPreference){res.writeHead(500,{'Content-Type':'application/json'});res.end('{}');return}if(typeof payload.seasonalThemesEnabled==='boolean')seasonalPreferences.set(auditAccount,payload.seasonalThemesEnabled);if(typeof payload.normalPatternEnabled==='boolean')preferences.set(auditAccount,payload.normalPatternEnabled);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(fixture('/auth/me')));return}if(u.pathname.startsWith('/api/')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(fixture(u.pathname.slice(4))));return}const path=resolve(dist,'.'+decodeURIComponent(u.pathname));if(path!==dist&&!path.startsWith(dist+sep)){res.writeHead(403);res.end();return}const file=existsSync(path)&&statSync(path).isFile()?path:resolve(dist,'index.html');res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(readFileSync(file))}catch{res.writeHead(404);res.end()}})
 await new Promise((r,j)=>{server.once('error',j);server.listen(5247,'127.0.0.1',r)});base='http://127.0.0.1:5247'
 child=spawn(chrome,['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-debugging-port=9397','--remote-allow-origins=*','--user-data-dir='+resolve(temp,'profile'),'--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'});children.push(child)
 let tabs;for(let i=0;i<100;i++){try{tabs=await (await fetch('http://127.0.0.1:9397/json/list')).json();if(tabs.length)break}catch{}await sleep(100)}assert(tabs?.length,'Chrome did not start')
 ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}else if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;const u=new URL(request.url);if(request.url.startsWith(base+'/'))send('Fetch.continueRequest',{requestId}).catch(()=>{});else if(request.url.startsWith('data:')||request.url.startsWith('blob:'))send('Fetch.continueRequest',{requestId}).catch(()=>{});else send('Fetch.failRequest',{requestId,errorReason:'Aborted'}).catch(()=>{})}}
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await send('CSS.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
 for(const mode of ['dark','light']){
 await t.test(mode+' login, register, recovery and responsive',async()=>{
 for(const route of ['/login','/register','/forgot-password']){await go(route,mode,1280,false);await inspect('.auth-card',mode,route,.88);await wait("!!document.querySelector('.auth-card form button[type=submit]')",route+' submit');await overflow()}
 await readable(mode)
 await scrollPalette(mode)
 await go('/login',mode,390,false);await inspect('.auth-card',mode,'mobile auth',.88);await overflow()
 })
 await t.test(mode+' vocabulary cards, saved backgrounds, favorites and dates',async()=>{
 await go('/vocabulary',mode);await inspect('.vocabulary-scroll-card[data-normal-surface="panel"]',mode,'word card',.88)
 await wait("document.querySelectorAll('.vocabulary-scroll-card').length===32",'32 synthetic words',12000)
 assert(await ev("!!document.querySelector('.vocabulary-scroll-card[data-normal-surface=\"art\"] .vocabulary-card-background')"),'Custom artwork lost')
 const art=await ev("document.querySelector('.vocabulary-scroll-card[data-normal-surface=\"art\"]').style.backgroundImage");assert(art.includes('data:image'),'Custom image removed')
 if(mode==='dark')await scrolling('.vocabulary-scroll-card[data-normal-surface="panel"]')
 await overflow()
 await tokenStyle('.vocabulary-scroll-card [data-normal-role="control"]','color','var(--normal-ink)');
 await go('/favorites',mode);await inspect('.favorites-card[data-normal-surface="panel"]',mode,'favorite');await tokenStyle('.favorites-card [data-normal-role="chip"]','background-color','var(--normal-menu)')
 await go('/vocabulary/by-date',mode);await inspect('.date-group-scroll-surface[data-normal-surface="panel"]',mode,'date');assert(await ev("!!document.querySelector('.date-group-scroll-surface[data-normal-surface=\"art\"]')"),'Saved date background lost')
 await actionStyle('.calendar-card .calendar-header',mode)
 await overflow()
 })
 await t.test(mode+' other actual routes and shared header',async()=>{
 for(const [route,selector] of [['/','[data-seasonal-home] section'],['/about','.seasonal-content h1'],['/categories','.category-card'],['/tags','[data-tag-card]'],['/history','.seasonal-content h1'],['/practice','[data-seasonal-card]'],['/profile','.seasonal-content h1'],['/voice-settings','.settings-card'],['/srs','.seasonal-content h1'],['/forgotten-words','.recall-card'],['/learning-progress','.weekly-card']]){
 await go(route,mode);await wait("!!document.querySelector("+JSON.stringify(selector)+")",route+' content');await inspect('.seasonal-header',mode,route+' header');await overflow()
 if(['/categories','/voice-settings','/tags','/forgotten-words','/learning-progress'].includes(route))await inspect(selector,mode,route+' panel')
 if(route==='/practice'&&mode==='dark')await inspect('.mode-card',mode,'practice mode')
 if(route==='/history')await inspect('.seasonal-content [data-seasonal-card]',mode,'history panel')
 if(route==='/srs'){await inspect('.seasonal-content [data-seasonal-card]',mode,'SRS panel');await tokenStyle('[data-normal-stroke]','stroke','var(--normal-focus)',3)}
 if(route==='/voice-settings'){await ev("document.querySelector('.dropdown-trigger').click()");await inspect('.dropdown-menu',mode,'voice dropdown',.99);await scrollPalette(mode)}
 if(route==='/'){
  await scrollPalette(mode);
  await cubePalette(mode);
  await cubeInteraction();
  await cubePalette(mode);
  if(mode==='dark')await tokenStyle('[data-seasonal-home] [data-normal-role="icon"]','background-image','var(--normal-control-fill)',6);else await distinctGradients('[data-seasonal-home] [data-normal-role="icon"]',4);
  await tokenStyle('[data-seasonal-home-stats] [data-normal-role="title"]','background-image','var(--normal-title-fill)',4);
  if(mode==='dark')await tokenStyle('[data-seasonal-home] [data-normal-role="decoration"]','background-image','var(--normal-control-fill)',2);else await distinctGradients('[data-seasonal-home] [data-normal-role="decoration"]',2);
 }
 if(route==='/about'){if(mode==='dark')await tokenStyle('[data-normal-role="icon"]','background-image','var(--normal-control-fill)',3);else await distinctGradients('[data-normal-role="icon"]',3);}
 if(route==='/profile'||route==='/history'){
  await tokenStyle('[data-seasonal-metrics] > div','background-image','var(--normal-panel)',route==='/profile'?2:4);
  await tokenStyle('[data-seasonal-metrics] > div :is([class*="text-blue-"],[class*="text-purple-"],[class*="text-green-"],[class*="text-orange-"])','color','var(--normal-ink)',4);
  if(route==='/profile'){
   await ev("document.querySelector('[data-seasonal-profile-info] [data-normal-role=control]').click()");
   await tokenStyle('[data-seasonal-dialog] [data-normal-role="title"]','background-image','var(--normal-title-fill)');
   await actionStyle('[data-seasonal-dialog] [data-normal-role="action"]',mode);
  }
 }
 if(route==='/practice'){
  await tokenStyle('.modes-title','background-image','var(--normal-title-fill)');
  await tokenStyle('.mode-card','background-image','var(--normal-panel)',7);
  if(mode==='dark')await tokenStyle('.mode-card .card-bg .bg-gradient','background-image','none',7);else await distinctGradients('.mode-card .card-bg .bg-gradient',6);
  await tokenStyle('.mode-card .mode-name','color','var(--normal-ink)',7);
  await forceHover('.mode-card',async()=>tokenStyle('.mode-card:hover','border-top-color','var(--normal-line-strong)'));
 }
 if(route==='/learning-progress'){
  if(mode==='dark')await tokenStyle('.stats-card .stats-icon','background-image','var(--normal-control-fill)',4);else await distinctGradients('.stats-card .stats-icon',3);
  if(mode==='dark')await tokenStyle('.rank-card .rank-badge','background-image','var(--normal-control-fill)');else await distinctGradients('.rank-card .rank-badge',1);
  await tokenStyle('.rank-card .rank-progress-fill','background-image','var(--normal-title-fill)');
  if(mode==='dark')await tokenStyle('.practice-stats-card .practice-icon','background-image','var(--normal-control-fill)');else await distinctGradients('.practice-stats-card .practice-icon',1);
  await tokenStyle('.streak-display','background-image','var(--normal-panel)',2);
  await tokenStyle('#accuracyGradient stop:first-child','stop-color','var(--normal-title-start)');
 }
 if(route==='/voice-settings'){
  await actionStyle('.voice-settings-page .header-icon',mode);
  await tokenStyle('.voice-settings-page .dropdown-option.is-active','box-shadow','inset 2px 0 var(--normal-focus)');
  await forceHover('.voice-settings-page .dropdown-trigger',async()=>tokenStyle('.voice-settings-page .dropdown-trigger:hover','border-top-color','var(--normal-focus)'));
 }
 }
 })
 }
 await t.test('account background toggle, refresh, light/dark, holiday isolation and save failure',async()=>{
 const selector='[data-normal-pattern-preference] [role="switch"]';
 const switchExpr='document.querySelector('+JSON.stringify(selector)+')';
 const waitState=async(enabled,visible,locked=false)=>wait(switchExpr+'?.getAttribute("aria-checked")==="'+enabled+'" && '+switchExpr+'?.disabled==='+locked+' && (!!document.querySelector(".normal-theme-backdrop"))==='+visible,'switch/backdrop state');
 const toggle=async()=>ev(switchExpr+'.click()');
 auditAccount='audit-user';preferences.set(auditAccount,true);
 await go('/profile','dark');await waitState(true,true);
 const original=await ev('getComputedStyle(document.body).getPropertyValue("--normal-bg")');
 await toggle();await waitState(false,false);
 assert.equal(preferences.get(auditAccount),false);
 assert.equal(await ev('getComputedStyle(document.body).getPropertyValue("--normal-bg")'),original);
 await go('/vocabulary','dark');await wait('!document.querySelector(".normal-theme-backdrop") && !!document.querySelector(".vocabulary-scroll-card")','off across routes');await scrollPalette('dark');
 await go('/','dark');await cubePalette('dark');
 await go('/profile','light',390);await waitState(false,false);await overflow();
 failPreference=true;const before=preferenceWrites;await toggle();await wait('!'+switchExpr+'?.disabled','failed save settled');await waitState(false,false);assert.equal(preferenceWrites,before+1);failPreference=false;
 await toggle();await waitState(true,true);assert.equal(preferences.get(auditAccount),true);
 const seasonalSwitch='document.querySelector(\'[aria-labelledby="seasonal-preferences-title"][role="switch"]\')';
 const previewButton='document.querySelector("[data-seasonal-preview-action]")';
 await ev(seasonalSwitch+'.click()');
 await wait(seasonalSwitch+'?.getAttribute("aria-checked")==="true"','seasonal mode is saved');
 await waitState(false,false,true);
 assert.equal(await ev('document.body.dataset.seasonalEvent||null'),null,'mode locks normal pattern even without a scheduled event');
 const lockedWriteCount=preferenceWrites;
 await toggle();await waitState(false,false,true);
 assert.equal(preferenceWrites,lockedWriteCount,'disabled switch does not write');
 await ev(previewButton+'.click()');
 await wait('document.body.hasAttribute("data-seasonal-event")','preview starts from Profile');
 await waitState(false,false,true);
 await ev(seasonalSwitch+'.click()');
 await wait(seasonalSwitch+'?.getAttribute("aria-checked")==="false"','seasonal mode off');
 await waitState(false,false,true);
 await ev(previewButton+'.click()');await waitState(true,true);
 await go('/profile','dark',1280,true,'christmas');await waitState(false,false,true);
 const previewWriteCount=preferenceWrites;
 await toggle();
 assert.equal(await ev('document.body.dataset.seasonalEvent'),'christmas');
 assert.equal(preferenceWrites,previewWriteCount);
 assert.equal(preferences.get(auditAccount),true,'preview never overwrites saved preference');
 await ev(previewButton+'.click()');await waitState(true,true);
 await toggle();await waitState(false,false);
 await ev(previewButton+'.click()');
 await wait('document.body.hasAttribute("data-seasonal-event")','preview starts with saved pattern off');
 await waitState(false,false,true);
 await ev(previewButton+'.click()');await waitState(false,false);
 scheduledChristmas=true;seasonalPreferences.set(auditAccount,true);
 await go('/profile','light',390);
 await wait('document.body.dataset.seasonalEvent==="christmas" && !document.querySelector("[data-seasonal-preview=true]")','server-confirmed holiday without preview');
 await waitState(false,false,true);
 await overflow();
 await ev(seasonalSwitch+'.click()');await waitState(false,false);
 await wait('document.body.hasAttribute("data-normal-theme")','turning seasonal mode off restores ordinary appearance');
 scheduledChristmas=false;
 auditAccount='audit-second';await go('/profile','dark');await waitState(true,true);
 auditAccount='audit-user';await go('/profile','dark');await waitState(false,false);
 // Signed-out presentation is independent of the last account preference.
 await go('/login','dark',1280,false);await wait('!!document.querySelector(".normal-theme-backdrop")','guest backdrop');
 preferences.set('audit-user',true);
 })
 await t.test('holiday preview excludes normal theme and resumes it',async()=>{
 await go('/login','dark',1280,false,'christmas')
 await scrollPalette('dark',true)
 assert(await ev("!document.body.hasAttribute('data-normal-theme')&&!document.querySelector('.normal-theme-backdrop')"),'Normal theme leaks into holiday')
 await ev("localStorage.removeItem('vocabmaster.seasonal-preview');window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:null}))")
 await wait("document.body.hasAttribute('data-normal-theme')&&!!document.querySelector('.normal-theme-backdrop')",'normal restored')
 await inspect('.auth-card','dark','restored login')
 await scrollPalette('dark')
 })
 }finally{try{ws?.close()}catch{};for(const p of pending.values())p.reject(Error('Browser closed'));pending.clear();try{server?.closeAllConnections();await new Promise(r=>server?.close(r))}catch{};for(const c of children)if(c.pid){try{execFileSync('taskkill',['/PID',String(c.pid),'/T','/F'],{stdio:'ignore',windowsHide:true,timeout:5000})}catch{try{c.kill()}catch{}}}try{rmSync(temp,{recursive:true,force:true})}catch{}}
})
