import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
const root=process.cwd();
const work=resolve(root,'tests','.chrome-pronunciation-live');
mkdirSync(work,{recursive:true});
const chromePath='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const audio=resolve(work,'speech.wav');
const base='http://localhost:5173', api='http://localhost:3001', debug='http://127.0.0.1:9357';
let stage='initialization'; const mark=s=>{stage=s;console.log('STAGE '+s)};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const email=process.env.PRACTICE_TEST_EMAIL,password=process.env.PRACTICE_TEST_PASSWORD;
if(!email||!password) throw Error('Missing temporary test credentials');
const cleanEnv={...process.env}; delete cleanEnv.PRACTICE_TEST_EMAIL;delete cleanEnv.PRACTICE_TEST_PASSWORD;
let vite,chrome,ws;const pending=new Map();let seq=0;const results=[];
async function until(fn,ms=30000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v}catch{}await pause(200)}throw Error('Wait timed out')}
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Browser evaluation failed');return r.result?.value}
async function click(selector){await until(()=>ev('!!document.querySelector('+JSON.stringify(selector)+')&&!document.querySelector('+JSON.stringify(selector)+').disabled'),30000);const pos=await ev('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');e.scrollIntoView({block:"center",behavior:"instant"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');await send('Input.dispatchMouseEvent',{type:'mousePressed',...pos,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...pos,button:'left',clickCount:1})}
function makeAudio(text){const speechFile=resolve(work,'speech-raw.wav');const script="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; try { $s.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::NotSet,[System.Speech.Synthesis.VoiceAge]::Adult,0,[Globalization.CultureInfo]::GetCultureInfo('en-US')); $f=New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono); $s.SetOutputToWaveFile($env:TEST_WAV,$f); $s.Rate=-1; $s.Speak($env:TEST_PHRASE); } finally { $s.Dispose() }";execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{env:{...cleanEnv,TEST_WAV:speechFile,TEST_PHRASE:text},windowsHide:true,stdio:'ignore',timeout:15000});const wav=readFileSync(speechFile);let pcm;for(let i=12;i+8<=wav.length;){const n=wav.readUInt32LE(i+4);if(wav.toString('ascii',i,i+4)==='data'){pcm=wav.subarray(i+8,i+8+n);break}i+=8+n+(n%2)}if(!pcm?.length)throw Error('No synthesized PCM');const data=Buffer.concat([Buffer.alloc(16000),pcm,Buffer.alloc(96000)]);const header=Buffer.alloc(44);header.write('RIFF');header.writeUInt32LE(data.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(16000,24);header.writeUInt32LE(32000,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(data.length,40);writeFileSync(audio,Buffer.concat([header,data]));}
const sec='section[aria-labelledby="pronunciation-title"]';
const target=sec+' p[lang]';
const mic=sec+' button.primary-button[data-seasonal-primary]';
const state=()=>ev('(()=>{const s=document.querySelector('+JSON.stringify(sec)+');const msg=s?.querySelector(".message.space-y-1");return {heard:msg?.querySelector("p span")?.textContent?.trim()||null,feedback:msg?.querySelector("p")?.textContent?.trim()||null,matched:!!msg?.classList.contains("bg-emerald-500/10"),alert:s?.querySelector("[role=alert]")?.textContent?.trim()||null,events:window.__speechAudit?.slice()||[]}})()');
async function trySpeech(phrase,label,word){makeAudio(phrase);await ev('window.__speechAudit=[]');await click(mic);let out;for(let i=0;i<100;i++){out=await state();if(out.heard||out.alert)break;await pause(200)}results.push({case:label,target:word,spoken:phrase,...out});console.log('CASE '+JSON.stringify(results.at(-1)));return out}
try{
  mark('audio generation');makeAudio('hello');
  mark('existing project frontend');await until(async()=>{const r=await fetch(base+'/login',{signal:AbortSignal.timeout(1500)});return r.ok},5000);
  mark('launch Chrome');chrome=spawn(chromePath,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-sync','--disable-background-mode','--remote-debugging-port=9357','--remote-debugging-address=127.0.0.1','--remote-allow-origins=*','--user-data-dir='+resolve(work,'profile'),'--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+audio,'--window-size=1280,900','about:blank'],{env:cleanEnv,stdio:'ignore',windowsHide:false});
  mark('connect Chrome');const tab=await until(async()=>(await(await fetch(debug+'/json/list',{signal:AbortSignal.timeout(1500)})).json()).find(t=>t.type==='page'&&t.webSocketDebuggerUrl),12000);
  ws=new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(Error('Chrome connection failed'))});
  ws.onmessage=({data})=>{const m=JSON.parse(data);const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error('CDP error')):p.resolve(m.result)}};
  await send('Page.enable');await send('Runtime.enable');
  // Observe the native implementation only, without replacing speech results.
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'(()=>{window.__speechAudit=[];const C=window.SpeechRecognition||window.webkitSpeechRecognition;if(!C)return;const orig=C.prototype.start;C.prototype.start=function(...a){for(const n of ["start","audiostart","soundstart","speechstart","speechend","audioend","end","error","result"])this.addEventListener(n,e=>{window.__speechAudit.push(n==="error"?{event:n,code:e.error}:n==="result"?{event:n,final:e.results[e.resultIndex]?.isFinal,confidence:e.results[e.resultIndex]?.[0]?.confidence}: {event:n})});return orig.apply(this,a)}})()'});
  mark('open login');await send('Page.navigate',{url:base+'/login'});
  await until(()=>ev('!!document.querySelector("#login-email")&&!!document.querySelector("#login-password")'),25000);
  mark('verify local API');const localAPI=await ev(`import('/src/services/api.service.ts').then(m=>['http://localhost:3001','http://127.0.0.1:3001'].includes(m.API_URL.replace(/\/$/,'')))`);if(!localAPI)throw Error('Frontend API is not the expected local endpoint; credentials not sent');
  mark('submit login');
  await ev('(()=>{for(const [id,v] of '+JSON.stringify([['login-email',email],['login-password',password]])+'){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}const r=document.getElementById("remember");if(r?.checked)r.click();return true})()');
  await ev('document.querySelector("#login-email").form.requestSubmit()');
  await until(()=>ev('location.pathname!=="/login"&&!!localStorage.getItem("token")'),15000);
  console.log('LOGIN_OK');
  mark('open practice');await send('Page.navigate',{url:base+'/practice'});
  mark('select pronunciation');await until(()=>ev('!!document.querySelector(\'[data-practice-mode="pronunciation"]\')'),18000);await ev('document.querySelector(\'[data-practice-mode="pronunciation"]\').click()');
  mark('start practice');await until(()=>ev('!!document.querySelector("section footer button:not([disabled])")'),12000);await ev('document.querySelector("section footer button:not([disabled])").click()');
  await until(()=>ev('!!document.querySelector('+JSON.stringify(target)+')'),25000);
  const word=await ev('document.querySelector('+JSON.stringify(target)+').textContent.trim()');
  const info=await ev('({nativeRecognition:!!(window.SpeechRecognition||window.webkitSpeechRecognition),secureContext:isSecureContext,microphoneButton:!!document.querySelector('+JSON.stringify(mic)+')})');
  console.log('APP_READY '+JSON.stringify(info));
  if(!info.nativeRecognition||!info.microphoneButton)throw Error('Native recognition unavailable in app');
  mark('native speech recognition');const first=await trySpeech(word,'correct',word);
  if(first.heard){
    await pause(700);
    await trySpeech(word==='banana'?'apple':'banana','wrong',word);
    await pause(700);
    await ev('document.querySelector('+JSON.stringify(sec+' div.border-t button.secondary-button')+')?.click()');
    const next=await ev('document.querySelector('+JSON.stringify(target)+')?.textContent?.trim()');
    if(next&&next!==word)await trySpeech(next,'correct_next',next);
  }
  console.log('COMPLETE '+JSON.stringify({cases:results.length,recognized:results.filter(x=>x.heard).length}));
}catch(e){console.log('BLOCKER '+stage+': '+String(e.message).slice(0,180));process.exitCode=1}
finally{try{if(ws?.readyState===WebSocket.OPEN)await send('Browser.close')}catch{}try{ws?.close()}catch{}try{chrome?.kill()}catch{}try{vite?.kill()}catch{}await pause(800);try{rmSync(work,{recursive:true,force:true,maxRetries:4,retryDelay:200})}catch{console.log('TEMP_CLEANUP_INCOMPLETE')}}
