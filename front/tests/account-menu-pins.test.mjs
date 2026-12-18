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
const dist=resolve(root,'dist-account-menu-qa')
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
const accountPins=new Map([['audit-user',null],['audit-second',null]])
function fixture(path) {
 if(path==='/seasonal/state')return {serverNow:Date.now(),nextSyncAt:Date.now()+30000,active:null}
 if(path==='/auth/me')return {id:auditAccount,fullName:'Theme audit',email:'audit@example.invalid',theme,vocabularyLayout:'list',totalWords:32,totalScore:0,seasonalThemesEnabled:false,normalPatternEnabled:preferences.get(auditAccount),accountMenuPins:accountPins.get(auditAccount)}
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
test('Account menu: two pins, server persistence and responsive header',{timeout:110000},async t=>{
 assert(chrome&&existsSync(resolve(dist,'index.html')),'Test build and Chrome required')
 const temp=mkdtempSync(resolve(tmpdir(),'account-menu-audit-'))
 const children=[]
 try{
 server=createServer(async(req,res)=>{try{const u=new URL(req.url,base||'http://localhost');if(u.pathname==='/api/auth/profile'&&req.method==='PUT'){let raw='';for await(const chunk of req)raw+=chunk;const payload=JSON.parse(raw);preferenceWrites++;await sleep(250);if(failPreference){res.writeHead(500,{'Content-Type':'application/json'});res.end('{}');return}if(Array.isArray(payload.accountMenuPins))accountPins.set(auditAccount,payload.accountMenuPins);if(typeof payload.normalPatternEnabled==='boolean')preferences.set(auditAccount,payload.normalPatternEnabled);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(fixture('/auth/me')));return}if(u.pathname.startsWith('/api/')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(fixture(u.pathname.slice(4))));return}const path=resolve(dist,'.'+decodeURIComponent(u.pathname));if(path!==dist&&!path.startsWith(dist+sep)){res.writeHead(403);res.end();return}const file=existsSync(path)&&statSync(path).isFile()?path:resolve(dist,'index.html');res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(readFileSync(file))}catch{res.writeHead(404);res.end()}})
 await new Promise((r,j)=>{server.once('error',j);server.listen(5281,'127.0.0.1',r)});base='http://127.0.0.1:5281'
 child=spawn(chrome,['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--remote-debugging-port=9431','--remote-allow-origins=*','--user-data-dir='+resolve(temp,'profile'),'--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'ignore'});children.push(child)
 let tabs;for(let i=0;i<100;i++){try{tabs=await (await fetch('http://127.0.0.1:9431/json/list')).json();if(tabs.length)break}catch{}await sleep(100)}assert(tabs?.length,'Chrome did not start')
 ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}else if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;const u=new URL(request.url);if(request.url.startsWith(base+'/'))send('Fetch.continueRequest',{requestId}).catch(()=>{});else if(request.url.startsWith('data:')||request.url.startsWith('blob:'))send('Fetch.continueRequest',{requestId}).catch(()=>{});else send('Fetch.failRequest',{requestId,errorReason:'Aborted'}).catch(()=>{})}}
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await send('CSS.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})

 const panelSelector=width=>width>=1280?'#header-desktop-account':'#header-mobile-account';
 const triggerSelector=width=>'button[aria-controls="'+panelSelector(width).slice(1)+'"]';
 const click=sel=>ev("document.querySelector("+JSON.stringify(sel)+").click()");
 const open=async(width)=>{
  const panel=panelSelector(width);
  await wait("!!document.querySelector("+JSON.stringify(triggerSelector(width))+")",'account trigger',15000);
  await click(triggerSelector(width));
  await wait("!!document.querySelector("+JSON.stringify(panel+" .account-toggle")+")",'account menu');
  return panel;
 };
 const expanded=async(panel)=>{
  await click(panel+' .account-toggle');
  await wait("document.querySelectorAll("+JSON.stringify(panel+" .account-pin") +").length===7",'one pin control for each shortcut, including vocabulary audit');
  assert.equal(await ev("document.querySelectorAll("+JSON.stringify(panel+" .account-pin-choice")+").length"),0,'no always-visible slot choices');
 };
 const pinTrigger=(panel,path)=>panel+' li:has(a[href="'+path+'"]) .account-pin';
 const pinSelector=(panel,path,slot)=>panel+' li:has(a[href="'+path+'"]) .account-pin-choice[data-pin-slot="'+slot+'"]';
 async function showPicker(panel,path){
  await click(pinTrigger(panel,path));
  await wait("document.querySelectorAll("+JSON.stringify(panel+" .account-pin-choice")+").length===2",'exactly two choices in one picker');
  assert.equal(await ev("document.querySelectorAll("+JSON.stringify(panel+" .account-pin-options")+").length"),1);
 }
 async function selectPin(panel,path,slot){
  await showPicker(panel,path);
  await click(pinSelector(panel,path,slot));
  assert.equal(await ev("document.querySelectorAll("+JSON.stringify(panel+" .account-pin-choice")+").length"),0,'picker closed after action');
 }
 const tiles=panel=>ev("Array.from(document.querySelectorAll("+JSON.stringify(panel+" .account-tile")+"),e=>e.getAttribute('href'))");
 const marks=panel=>ev("Array.from(document.querySelectorAll("+JSON.stringify(panel+" .account-pin-mark")+"),e=>Number(e.dataset.pinSlot))");
 const pressed=panel=>ev("Array.from(document.querySelectorAll("+JSON.stringify(panel+" .account-pin[data-pinned=true]")+"),e=>[Number(e.dataset.pinSlot),e.closest('li').querySelector('a').getAttribute('href')]).sort((a,b)=>a[0]-b[0])");
 async function saved(id,expected){
  const end=Date.now()+8000;
  while(Date.now()<end){if(JSON.stringify(accountPins.get(id))===JSON.stringify(expected)){await sleep(350);return}await sleep(50)}
  assert.deepEqual(accountPins.get(id),expected,'server persistence');
 }
 await t.test('desktop: assign slot 2 first, then slot 1, close/reopen and reload from server',async()=>{
  await go('/about','dark',1440);
  const panel=await open(1440);await expanded(panel);
  const before=preferenceWrites;
  await showPicker(panel,'/profile');
  assert.equal(await ev("document.querySelector("+JSON.stringify(pinTrigger(panel,'/profile'))+").getAttribute('aria-expanded')"),'true');
  await showPicker(panel,'/voice-settings');
  assert.equal(await ev("document.querySelector("+JSON.stringify(pinTrigger(panel,'/profile'))+").getAttribute('aria-expanded')"),'false');
  assert.equal(await ev("document.querySelector("+JSON.stringify(pinTrigger(panel,'/voice-settings'))+").getAttribute('aria-expanded')"),'true');
  assert(await ev("document.activeElement.classList.contains('account-pin-choice')"),'picker option focused');
  await ev("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
  assert.equal(await ev("document.querySelectorAll("+JSON.stringify(panel+" .account-pin-options")+").length"),0);
  assert(await ev("document.activeElement.matches("+JSON.stringify(pinTrigger(panel,'/voice-settings'))+")"),'Escape restores trigger focus');
  assert.equal(preferenceWrites,before,'opening picker must not save');
  await selectPin(panel,'/voice-settings',2);await saved('audit-user',[null,'voiceSettings']);
  assert.deepEqual(await pressed(panel),[[2,'/voice-settings']]);
  await click(panel+' .account-toggle');assert.equal((await tiles(panel))[1],'/voice-settings');
  assert.deepEqual(await marks(panel),[2]);
  await expanded(panel);
  await selectPin(panel,'/favorites',1);await saved('audit-user',['favorites','voiceSettings']);
  await click(panel+' .account-toggle');
  assert.deepEqual(await tiles(panel),['/favorites','/voice-settings']);
  assert.deepEqual(await marks(panel),[1,2]);
  await click(triggerSelector(1440));await wait("!document.querySelector("+JSON.stringify(panel)+")",'closed menu');
  await open(1440);assert.deepEqual(await tiles(panel),['/favorites','/voice-settings']);
  await ev("localStorage.removeItem('vocabmaster.account-menu.audit-user')");
  await go('/voice-settings','light',1440);
  await open(1440);
  assert.deepEqual(await tiles(panel),['/favorites','/voice-settings'],'current route stays pinned');
 });
 await t.test('desktop: replace either slot directly, exchange pins and preserve the second position',async()=>{
  const panel=panelSelector(1440);await expanded(panel);
  await selectPin(panel,'/history',1);
  await selectPin(panel,'/profile',2);
  await saved('audit-user',['history','profile']);
  assert.deepEqual(await pressed(panel),[[1,'/history'],[2,'/profile']]);
  await selectPin(panel,'/profile',1);await saved('audit-user',['profile','history']);
  assert.deepEqual(await pressed(panel),[[1,'/profile'],[2,'/history']]);
  await selectPin(panel,'/profile',1);await saved('audit-user',[null,'history']);
  assert.deepEqual(await pressed(panel),[[2,'/history']]);
  await click(panel+' .account-toggle');assert.equal((await tiles(panel))[1],'/history');assert.deepEqual(await marks(panel),[2]);
  await go('/about','light',1440);await open(1440);assert.equal((await tiles(panel))[1],'/history');
  await expanded(panel);
  failPreference=true;
  const before=preferenceWrites;await selectPin(panel,'/voice-settings',1);
  await wait("document.querySelectorAll("+JSON.stringify(panel+" .account-pin[data-pinned=true]")+").length===2",'optimistic pin');
  await wait("document.querySelectorAll("+JSON.stringify(panel+" .account-pin[data-pinned=true]")+").length===1",'failed pin rolled back');
  assert.deepEqual(await pressed(panel),[[2,'/history']]);
  assert.equal(preferenceWrites,before+1);failPreference=false;
  await selectPin(panel,'/voice-settings',1);await saved('audit-user',['voiceSettings','history']);
 });
 await t.test('mobile: same slots, independent replacement and unpin, no stale local resurrection',async()=>{
  await go('/about','dark',390);
  const panel=await open(390);
  assert.deepEqual(await tiles(panel),['/voice-settings','/history']);assert.deepEqual(await marks(panel),[1,2]);
  await expanded(panel);
  await showPicker(panel,'/learning-progress');
  const bounds=await ev("(()=>{const p=document.querySelector("+JSON.stringify(panel)+");const o=p.querySelector('.account-pin-options');const a=o.getBoundingClientRect(),b=p.getBoundingClientRect();return {left:a.left>=b.left-1,right:a.right<=b.right+1,bottom:a.bottom<=b.bottom+1}})()");
  assert(bounds.left&&bounds.right&&bounds.bottom,JSON.stringify(bounds));
  await click(pinTrigger(panel,'/learning-progress'));
  assert.equal(await ev("document.querySelectorAll("+JSON.stringify(panel+" .account-pin-options")+").length"),0);
  await selectPin(panel,'/favorites',2);await saved('audit-user',['voiceSettings','favorites']);
  await selectPin(panel,'/voice-settings',1);await saved('audit-user',[null,'favorites']);
  assert.deepEqual(await pressed(panel),[[2,'/favorites']]);
  await click(panel+' .account-toggle');assert.equal((await tiles(panel))[1],'/favorites');
  await expanded(panel);
  await selectPin(panel,'/favorites',2);await saved('audit-user',[]);
  assert.equal((await pressed(panel)).length,0);
  await ev("localStorage.setItem('vocabmaster.account-menu.audit-user',JSON.stringify({pinned:'profile',recent:[],home:'home'}))");
  await go('/about','light',1440);const desktop=await open(1440);
  assert.deepEqual(await marks(desktop),[],'server empty preference wins over legacy local pin');
 });
 await t.test('legacy local pin migrates once, moving to empty slot, and accounts stay separate',async()=>{
  auditAccount='audit-second';
  await ev("localStorage.setItem('vocabmaster.account-menu.audit-second',JSON.stringify({pinned:'profile',recent:[],home:'home'}))");
  await go('/about','dark',1440);const panel=await open(1440);
  await saved('audit-second',['profile']);assert.deepEqual(await marks(panel),[1]);
  await expanded(panel);
  await selectPin(panel,'/profile',2);await saved('audit-second',[null,'profile']);
  assert.deepEqual(await pressed(panel),[[2,'/profile']]);
  await selectPin(panel,'/history',1);await saved('audit-second',['history','profile']);
  assert.deepEqual(accountPins.get('audit-user'),[]);
  await click(panel+' .account-toggle');assert.deepEqual(await tiles(panel),['/history','/profile']);
 });

 }finally{try{ws?.close()}catch{};for(const p of pending.values())p.reject(Error('Browser closed'));pending.clear();try{server?.closeAllConnections();await new Promise(r=>server?.close(r))}catch{};for(const c of children)if(c.pid){try{execFileSync('taskkill',['/PID',String(c.pid),'/T','/F'],{stdio:'ignore',windowsHide:true,timeout:5000})}catch{try{c.kill()}catch{}}}try{rmSync(temp,{recursive:true,force:true})}catch{}}
})
