// Actual built SPA in a fresh synthetic Chrome context. Never uses real data.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer } from 'node:http'
import { resolve, dirname, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const dist=resolve(root,'dist-voice-layout-qa')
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
function fixture(path) {
 if(path==='/seasonal/state')return {serverNow:Date.now(),nextSyncAt:Date.now()+30000,active:null}
 if(path==='/auth/me')return {id:auditAccount,fullName:'Theme audit',email:'audit@example.invalid',theme,vocabularyLayout:'list',totalWords:32,totalScore:0,seasonalThemesEnabled:false,normalPatternEnabled:preferences.get(auditAccount)}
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
 if(path==='/voice/shared')return {voices:Array.from({length:37},(_,i)=>({key:i===0?'audit':'voice-'+i,name:i===1?'International English multilingual neural voice with an exceptionally long name':'Example voice '+(i+1),languageCode:i===36?'ko-KR':['en-US','en-GB','vi-VN'][i%3],gender:i%2?'male':'female',provider:'mock',isDefault:i===0})),preferredKey:'audit',effectiveKey:'audit'}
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
 await wait("location.pathname==="+JSON.stringify(route)+"&&!!document.querySelector('.seasonal-content > *')&&document.documentElement.classList.contains('dark')==="+(mode==='dark')+"&&"+(preview?"document.body.dataset.seasonalEvent==="+JSON.stringify(preview):"document.body.hasAttribute('data-normal-theme')"),route+' '+mode)
 await sleep(200)
}
async function scrollState(){
 return ev(`(()=>{const grid=document.querySelector('.voices-grid');const r=grid.getBoundingClientRect();const outside=[];for(let e=grid.parentElement;e;e=e.parentElement)outside.push(e.scrollTop);outside.push(scrollY);const x=Math.round(r.left+r.width/2),y=Math.round(Math.max(0,r.top)+(Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/2);return {outside,top:grid.scrollTop,max:grid.scrollHeight-grid.clientHeight,x,y,hit:!!document.elementFromPoint(x,y)?.closest('.voices-grid')}})()`);
}
async function wheel(delta,point){
 assert(point.hit,'wheel target not inside voice list');
 await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:point.x,y:point.y,deltaX:0,deltaY:delta});
 await sleep(280);
 return scrollState();
}
async function assertIsolatedWheel(short=false){
 await ev("document.querySelector('.voices-grid').scrollIntoView({block:'center',behavior:'instant'})");
 await sleep(550);
 await ev("document.querySelector('.voices-grid').scrollTo({top:0,behavior:'instant'})");
 await sleep(150);
 let start=await scrollState();
 if(short)assert(start.max<=1,'expected non-scrollable short list');
 else{
  assert(start.max>50,'expected scrollable long list');
  let next=await wheel(220,start);
  assert(next.top>start.top,'voice list did not scroll');
  assert.deepEqual(next.outside,start.outside,'page moved while scrolling list');
  await ev("document.querySelector('.voices-grid').scrollTo({top:document.querySelector('.voices-grid').scrollHeight,behavior:'instant'})");
  await wait("(()=>{const g=document.querySelector('.voices-grid');return Math.abs(g.scrollHeight-g.clientHeight-g.scrollTop)<=1})()",'list bottom');
  const bottom=await scrollState();
  assert(Math.abs(bottom.max-bottom.top)<=1,'list not at bottom');
  next=await wheel(1200,bottom);
  assert.deepEqual(next.outside,bottom.outside,'page moved at list bottom');
  await ev("document.querySelector('.voices-grid').scrollTo({top:0,behavior:'instant'})");
  await sleep(150);
  start=await scrollState();
 }
 const up=await wheel(-1200,start);
 assert.deepEqual(up.outside,start.outside,'page moved at list top');
 if(short){
  const down=await wheel(1200,up);
  assert.deepEqual(down.outside,up.outside,'page moved over short list');
 }
}
test('Voice settings: equal columns, isolated scrolling, menus and existing theme',{timeout:110000},async t=>{
 assert(chrome&&existsSync(resolve(dist,'index.html')),'Test build and Chrome required')
 const temp=mkdtempSync(resolve(tmpdir(),'voice-layout-audit-'))
 const children=[]
 try{
 server=createServer(async(req,res)=>{try{const u=new URL(req.url,base||'http://localhost');if(u.pathname==='/api/auth/profile'&&req.method==='PUT'){let raw='';for await(const chunk of req)raw+=chunk;const payload=JSON.parse(raw);preferenceWrites++;if(failPreference){res.writeHead(500,{'Content-Type':'application/json'});res.end('{}');return}if(typeof payload.normalPatternEnabled==='boolean')preferences.set(auditAccount,payload.normalPatternEnabled);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(fixture('/auth/me')));return}if(u.pathname.startsWith('/api/')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(fixture(u.pathname.slice(4))));return}const path=resolve(dist,'.'+decodeURIComponent(u.pathname));if(path!==dist&&!path.startsWith(dist+sep)){res.writeHead(403);res.end();return}const file=existsSync(path)&&statSync(path).isFile()?path:resolve(dist,'index.html');res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(readFileSync(file))}catch{res.writeHead(404);res.end()}})
 await new Promise((r,j)=>{server.once('error',j);server.listen(5279,'127.0.0.1',r)});base='http://127.0.0.1:5279'
 child=spawn(chrome,['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-debugging-port=9429','--remote-allow-origins=*','--user-data-dir='+resolve(temp,'profile'),'--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'});children.push(child)
 let tabs;for(let i=0;i<100;i++){try{tabs=await (await fetch('http://127.0.0.1:9429/json/list')).json();if(tabs.length)break}catch{}await sleep(100)}assert(tabs?.length,'Chrome did not start')
 ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}else if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;const u=new URL(request.url);if(request.url.startsWith(base+'/'))send('Fetch.continueRequest',{requestId}).catch(()=>{});else if(request.url.startsWith('data:')||request.url.startsWith('blob:'))send('Fetch.continueRequest',{requestId}).catch(()=>{});else send('Fetch.failRequest',{requestId,errorReason:'Aborted'}).catch(()=>{})}}
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await send('CSS.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})

 for(const mode of ['dark','light']) {
  for(const width of [1440,1024,768,390,320]) {
   await t.test(mode+' '+width+' synthetic viewport',async()=>{
    await go('/voice-settings',mode,width);
    await wait("document.querySelectorAll('.voice-card').length===37",'37 fixture voices',15000);
    await wait("document.querySelector('.settings-card')?.dataset.scrollReveal==='visible'",'visible settings',10000);
    const layout=await ev(`(()=>{const q=s=>document.querySelector(s);const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};const config=q('.voice-configuration'),library=q('.browser-voices-section'),grid=q('.voices-grid');const cards=[...grid.querySelectorAll('.voice-card')];const overflow=cards.some(c=>{const a=rect(c),b=rect(c.querySelector('.voice-preview-btn'));return b.right>a.right+1||b.x<a.x});return {config:rect(config),library:rect(library),page:rect(q('.voice-settings-page')),grid:rect(grid),overflow,scroll: grid.scrollHeight>grid.clientHeight,columns:getComputedStyle(q('.voice-settings-container')).gridTemplateColumns.split(' ').length,horizontal:document.documentElement.scrollWidth<=innerWidth+2,normal:document.body.hasAttribute('data-normal-theme'),title:getComputedStyle(q('.page-title')).backgroundImage}})()`);
    assert.equal(layout.columns,width>=1024?2:1,JSON.stringify(layout));
    if(width>=1024){assert(layout.config.right<=layout.library.x+1);assert(Math.abs(layout.config.y-layout.library.y)<3);assert(Math.abs(layout.config.bottom-layout.library.bottom)<2,'unequal column bottom '+JSON.stringify(layout))}else assert(layout.config.bottom<=layout.library.y+1);
    assert(layout.horizontal,'page horizontal overflow');assert(!layout.overflow,'play button overflow');assert(layout.scroll,'library must scroll');assert(layout.normal,'normal theme missing');
    if(width===1440||width===390)await assertIsolatedWheel();
    await ev("scrollTo(0,0)");
    await ev("document.querySelector('.dropdown-trigger').click()");
    await wait("!!document.querySelector('.dropdown-menu')",'language dropdown');
    assert(await ev("document.querySelectorAll('.dropdown-option').length===5"),'language choices missing');
    await ev("document.querySelectorAll('.dropdown-option')[1].click()");
    await wait("document.querySelectorAll('.voice-card').length===12",'filtered catalog');
    await ev("document.querySelectorAll('.dropdown-trigger')[1].click()");
    await wait("document.querySelectorAll('.dropdown-option').length===12",'voice dropdown');
    assert(await ev("document.querySelector('.dropdown-menu').getBoundingClientRect().width>0"),'menu geometry');
    await ev("document.querySelectorAll('.dropdown-trigger')[1].click()");
    await wait("!document.querySelector('.dropdown-menu')",'dropdown closed');
    if(width>=1024)assert(await ev("Math.abs(document.querySelector('.voice-configuration').getBoundingClientRect().bottom-document.querySelector('.browser-voices-section').getBoundingClientRect().bottom)<2"),'unequal filtered columns');
    await ev("document.querySelectorAll('.accent-filter')[4].click()");
    await wait("document.querySelectorAll('.voice-card').length===1",'short voice catalog');
    if(width>=1024)assert(await ev("Math.abs(document.querySelector('.voice-configuration').getBoundingClientRect().bottom-document.querySelector('.browser-voices-section').getBoundingClientRect().bottom)<2"),'unequal short columns');
    if(width===1440||width===390){
     await assertIsolatedWheel(true);
     await ev("document.querySelectorAll('.accent-filter')[0].click()");
     await wait("document.querySelectorAll('.voice-card').length===37",'all voices restored');
     await ev("scrollTo(0,0)");await sleep(500);
     const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync(resolve(dist,'voice-'+mode+'-'+width+'.png'),Buffer.from(shot.data,'base64'));
     const outer=await ev("(()=>{const r=document.querySelector('.page-header').getBoundingClientRect();return {x:Math.round(r.left+10),y:Math.round(r.top+r.height/2),before:scrollY,available:document.scrollingElement.scrollHeight-innerHeight}})()");
     assert(outer.available>100,'test needs outer scrollable page');
     await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:outer.x,y:outer.y,deltaX:0,deltaY:350});await sleep(400);
     assert(await ev("scrollY")>outer.before,'page scroll blocked outside voice list');
    }
    console.log(mode+' '+width+' layout OK');
   });
  }
 }

 }finally{try{ws?.close()}catch{};for(const p of pending.values())p.reject(Error('Browser closed'));pending.clear();try{server?.closeAllConnections();await new Promise(r=>server?.close(r))}catch{};for(const c of children)if(c.pid){try{execFileSync('taskkill',['/PID',String(c.pid),'/T','/F'],{stdio:'ignore',windowsHide:true,timeout:5000})}catch{try{c.kill()}catch{}}}try{rmSync(temp,{recursive:true,force:true})}catch{}}
})
