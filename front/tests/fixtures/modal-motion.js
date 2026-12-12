// Mount real components with synthetic props; never touch the user's account.
import { createApp, h, ref, shallowRef, nextTick, reactive } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import i18n from '../../src/i18n'
import { useAuthStore } from '../../src/stores/auth.store'
import { vScrollReveal } from '../../src/directives/scrollReveal'
import '../../src/assets/main.css'
import '../../src/styles/scrollbar.css'
import '../../src/styles/scroll-reveal.css'
import '../../src/styles/modal-motion.css'
import '../../src/styles/hud-seasonal.css'
import '../../src/styles/normal-theme.css'
import '../../src/styles/seasonal-theme.css'
import '../../src/styles/seasonal-details.css'

const pinia=createPinia()
setActivePinia(pinia)
const {dataShareService}=await import('../../src/components/data-share/dataShare.service')
const router=createRouter({history:createMemoryHistory(),routes:[{path:'/:pathMatch(.*)*',component:{render:()=>null}}]})
const mode=localStorage.getItem('theme')==='dark'?'dark':'light'
document.documentElement.classList.toggle('dark',mode==='dark')
document.documentElement.setAttribute('data-normal-theme','')
document.body.setAttribute('data-normal-theme','')
i18n.global.locale.value='en'
const image='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22320%22 height=%22180%22/%3E'
const word={id:'audit-word',word:'Architecture',meaning:'Building design',pronunciation:'/a/',partOfSpeech:'noun',difficulty:'easy',synonyms:[],tags:[],categories:[],categoryIds:[],example:'Example sentence',exampleTranslation:'',createdAt:'2026-11-21T09:00:00Z',correctCount:0,incorrectCount:0}
const t=(...args)=>i18n.global.t(...args)
const common={show:false,visible:false,isEditing:false}
const modules=import.meta.glob([
  '../../src/components/VocabularyDetailModal.vue',
  '../../src/components/common/{AvatarZoomModal,VideoZoomModal,VocabularyImageViewer,IPAPronunciationModal,WordDrawingModal}.vue',
  '../../src/components/data-share/{ShareDataModal,DataShareIncomingModal}.vue',
  '../../src/views/Categories/component/CategoryModal.vue',
  '../../src/views/Tags/component/TagModal.vue',
  '../../src/views/Vocabulary/component/{VocabularyModal,TabNameModal,BulkAddToTabModal,VocabularyTabManagerModal,VocabularyNote}.vue',
  '../../src/views/VocabularyByDate/component/MoveCategoryModal.vue',
  '../../src/views/Profile/component/ProfileEditModal.vue',
  '../../src/views/Practice/component/{ExitConfirmationModal,TimeoutModal,PracticeGameModal,PracticeSession,PracticeModeSelection}.vue',
  '../../src/views/Home/HomeView.vue'
])
const definitions=[
 ['VocabularyDetailModal',{vocabulary:word}],
 ['AvatarZoomModal',{src:image,userName:'Audit'}],
 ['VideoZoomModal',{src:'data:video/mp4;base64,',title:'Video'}],
 ['VocabularyImageViewer',{src:image,alt:'Audit image'}],
 ['IPAPronunciationModal',{pronunciation:'/a/'}],
 ['WordDrawingModal',{word:'测试'}],
 ['ShareDataModal',{}],
 ['DataShareIncomingModal',{}],
 ['CategoryModal',{form:{name:'',description:'',color:'#3B82F6',icon:'book'}}],
 ['TagModal',{form:{name:'',description:'',color:'#A855F7'}}],
 ['VocabularyModal',{form:{...word},t}],
 ['TabNameModal',{initialName:'Audit tab'}],
 ['BulkAddToTabModal',{vocabularyIds:['audit-word']}],
 ['VocabularyTabManagerModal',{vocabulary:word,title:'Manage tabs'}],
 ['VocabularyNote',{id:'audit-word',word:word.word,note:'Audit note'}],
 ['MoveCategoryModal',{title:'Move category',description:'Choose date',fromDateLabel:'From',toDateLabel:'To',fromDateDisplay:'2026-11-21',categoryName:'Audit',selectedDateLabel:'Date',placeholder:'Select',availableDates:[{value:'2026-11-22',label:'Nov 22'}],selectedDate:'',showDropdown:false,cancelText:'Cancel',confirmText:'Confirm',noDatesText:'Empty'}],
 ['ProfileEditModal',{form:{fullName:'Audit',email:'audit@example.invalid',avatar:'',theme:mode},saving:false,t}],
 ['ExitConfirmationModal',{}],
 ['TimeoutModal',{correctAnswer:'Building design'}],
 ['PracticeSession',{session:{mode:'flashcard',currentIndex:0,questions:[word]},currentQuestion:word,progress:100,timeLeft:20,showAnswer:false,userAnswer:'',hasAnsweredQuestion:false,isLastQuestion:true,totalCorrect:1,totalScore:10,showTimeoutModal:false}],
 ['PracticeGameModal',{title:'Game',closeLabel:'Close',exitTitle:'Exit game',confirming:false}],
 ['HomeView',{}],
 ['PracticeModeSelection',{practiceModes:['flashcard','typing','multiple_choice','listening','ball_shooting','snake','practice_by_date','image_guess','pronunciation'].map(key=>({id:key,key,name:key,description:key})),loadingModes:false,modesLoaded:true,loadingPracticeData:false}]
]
const entries=new Map()
await Promise.all(definitions.map(async ([name,props])=>{
 const path=Object.keys(modules).find(p=>p.endsWith('/'+name+'.vue'))
 if(!path)throw Error('Missing module: '+name)
 entries.set(name,{component:(await modules[path]()).default,props})
}))
const active=shallowRef(null), state=ref(false), confirming=ref(false)
const app=createApp({setup(){return ()=>h('div',{class:'app-shell'},[h('main',{class:'seasonal-content'},active.value?[h(active.value.component,{...active.value.props,show:state.value,visible:state.value,confirming:confirming.value,showAnswer:state.value,hasAnsweredQuestion:state.value,onClose:()=>state.value=false,onCancel:()=>state.value=false,onRestart:()=>state.value=false,onCancelExit:()=>confirming.value=false,onConfirmExit:()=>{confirming.value=false;state.value=false}},active.value.name==='PracticeGameModal'?{default:()=>h('div',{style:'padding:24px;min-height:160px'},'Game fixture')}:undefined)]:[])])}})
app.use(pinia).use(router).use(i18n)
app.directive('scroll-reveal',vScrollReveal)
const auth=useAuthStore(pinia)
auth.setAuth({id:'audit-user',email:'audit@example.invalid',fullName:'Audit',totalScore:0,totalWords:1,theme:mode},'modal-audit-only')
dataShareService.getIncoming=async()=>[{id:'audit-offer',sender:{id:'other',fullName:'Audit sender',email:'sender@example.invalid'},vocabularyCount:1,historyCount:0,createdAt:'2026-11-21T09:00:00Z'}]
dataShareService.reject=async()=>{}
await router.push('/')
app.mount('#app')
// Synthetic overflow page and fixed/flow anchors: compare movement, not any
// machine display dimensions. Force a real desktop scrollbar when supported.
document.body.style.minHeight='2200px'
const flowAnchor=document.createElement('div')
flowAnchor.style.cssText='width:100px;height:2px;margin-inline:auto;pointer-events:none'
const fixedAnchor=document.createElement('div')
fixedAnchor.style.cssText='position:fixed;right:20px;top:0;width:24px;height:2px;pointer-events:none'
document.body.prepend(flowAnchor,fixedAnchor)
const layout=()=>[flowAnchor.getBoundingClientRect().left,fixedAnchor.getBoundingClientRect().left,document.body.getBoundingClientRect().width]
const displacement=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
const locked=()=>getComputedStyle(document.documentElement).overflowY==='hidden'
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(r=>requestAnimationFrame(r))
const wait=async(fn,label)=>{for(let i=0;i<180;i++){const value=fn();if(value)return value;await sleep(20)}throw Error('Missing '+label)}
const panels=()=>[...document.querySelectorAll('[data-app-modal-panel]')].filter(e=>e.getClientRects().length&&(e.tagName!=='DIALOG'||e.matches(':modal')))
const mount=async(name)=>{active.value=null;state.value=false;confirming.value=false;await nextTick();await frame();const entry=entries.get(name);active.value={...entry,name};await nextTick()}
const readMotion=async(panel,reduced=false)=>{
 const animation=panel.getAnimations().find(a=>a.animationName==='app-modal-rise')
 if(reduced)return {ok:!animation&&getComputedStyle(panel).animationName==='none'}
 if(!animation)throw Error('Missing app-modal-rise on '+panel.tagName)
 const keyframes=animation.effect.getKeyframes(), props=[...new Set(keyframes.flatMap(k=>Object.keys(k).filter(k=>!['offset','computedOffset','easing','composite'].includes(k))))]
 const timing=animation.effect.getComputedTiming(), frames=[]
 const first=keyframes[0].translate, last=keyframes.at(-1).translate
 let previous=performance.now()
 while(animation.playState==='running' || animation.pending){
   const now=await frame();frames.push(now-previous);previous=now
   if(frames.length>90)throw Error('Modal did not settle')
 }
 await frame()
 const sorted=frames.slice(1).sort((a,b)=>a-b)
 const p95=sorted[Math.floor((sorted.length-1)*.95)]??0
 const final=getComputedStyle(panel)
 return {ok:props.includes('translate')&&props.includes('opacity')&&props.every(p=>['translate','opacity'].includes(p))&&parseFloat(first.split(' ')[1])>0&&last==='none'&&timing.duration===280&&final.translate==='none'&&panel.getClientRects().length>0,frames:sorted.length,p95:Math.round(p95*10)/10,duration:timing.duration,properties:props}
}
const readExit=async(panel,reduced=false,checkLock=true)=>{
 const done=()=>panel.tagName==='DIALOG'?!panel.matches(':modal'):!panel.isConnected
 if(reduced){
   const noMotion=!panel.getAnimations().some(a=>a.animationName==='app-modal-fall')
   await wait(done,'reduced exit')
   return {ok:noMotion}
 }
 const animation=panel.getAnimations().find(a=>a.animationName==='app-modal-fall') || await wait(()=>panel.getAnimations().find(a=>a.animationName==='app-modal-fall'),'exit animation')
 const keys=animation.effect.getKeyframes()
 const timing=animation.effect.getComputedTiming()
 const held=!done()&&(!checkLock||locked())
 const end=keys.at(-1)
 const valid=keys[0].translate==='none'&&parseFloat(end.translate.split(' ')[1])>0&&Number(end.opacity)<Number(keys[0].opacity)&&timing.duration===220
 await wait(done,'finished exit')
 return {ok:valid&&held,duration:timing.duration,held}
}
const show=async(name,reduced=false)=>{
 // Capture a stable reference before any component has opened.
 active.value=null;state.value=false;confirming.value=false;await nextTick();await frame()
 const baseline=layout()
 await mount(name)
 if(name==='VocabularyNote')document.querySelector('[data-vocabulary-note-trigger]').click()
 else if(name==='HomeView')await wait(()=>document.querySelector('[data-home-model-expand]'),'3D expand').then(b=>b.click())
 else if(name!=='PracticeGameModal'&&name!=='DataShareIncomingModal')state.value=true
 await nextTick()
 const panel=await wait(()=>panels().at(-1),name+' panel')
 const motion=await readMotion(panel,reduced)
 let delta=displacement(baseline,layout())
 if(name==='PracticeGameModal'){
   confirming.value=true;await nextTick()
   const exit=await wait(()=>document.querySelector('.practice-game-exit-dialog:modal'),'nested native exit')
   const second=await readMotion(exit,reduced)
   exit.querySelector('button').click();await nextTick()
   const cancel=await readExit(exit,reduced)
   motion.nested=second.ok&&cancel.ok&&panel.matches(':modal')&&locked()
   confirming.value=true;await nextTick()
   await wait(()=>exit.matches(':modal'),'nested reopen')
   await readMotion(exit,reduced)
   exit.querySelector('button:last-child').click();await nextTick()
   const pair=await Promise.all([readExit(panel,reduced),readExit(exit,reduced)])
   motion.exit=pair.every(r=>r.ok);motion.ok&&=motion.nested&&motion.exit
 }else{
   if(name==='VocabularyNote'){
     motion.ok&&=getComputedStyle(panel).transform!=='none'
     panel.querySelector('button:not([data-vocabulary-note-save])').click()
   }else if(name==='HomeView')document.querySelector('[data-home-model-close]').click()
   else if(name==='DataShareIncomingModal'||name==='TimeoutModal'||name==='PracticeSession')panel.querySelector('button').click()
   else state.value=false
   await nextTick()
   const exit=await readExit(panel,reduced)
   motion.exit=exit.ok;motion.ok&&=exit.ok
 }
 delta=Math.max(delta,displacement(baseline,layout()))
 active.value=null;state.value=false;confirming.value=false;await nextTick();await frame()
 delta=Math.max(delta,displacement(baseline,layout()))
 motion.layoutShift=Math.round(delta*100)/100
 motion.unlocked=!locked()
 motion.ok&&=panels().length===0&&motion.unlocked&&delta<=0.5
 return motion
}
window.runModalMotionAudit=async(reduced=false)=>{
 const results=[]
 const names=reduced?['CategoryModal','PracticeGameModal','VocabularyNote','HomeView']:definitions.map(d=>d[0]).filter(n=>n!=='PracticeModeSelection')
 for(const name of names){try{results.push({name,...await show(name,reduced)})}catch(e){results.push({name,ok:false,error:String(e.message)});active.value=null;await nextTick();await frame()}}
 return results
}
window.runPaletteAudit=async()=>{
 await mount('HomeView')
 await wait(()=>document.querySelectorAll('.cube-face').length===6,'cube')
 const style=(e,k)=>getComputedStyle(e).getPropertyValue(k), css=getComputedStyle(document.body), rgb=v=>v.trim().split(/\s+/).map(Number)
 const cube=[...document.querySelectorAll('.cube-face')].map(e=>style(e,'background-image'))
 const icons=[...document.querySelectorAll('[data-seasonal-home] [data-normal-role="icon"]')].map(e=>style(e,'background-image'))
 const panel=css.getPropertyValue('--normal-panel').trim(), primary=rgb(css.getPropertyValue('--app-primary-500')), secondary=rgb(css.getPropertyValue('--app-secondary-500'))
 const colorCorrect=mode==='dark'?primary.join()==='76,76,76'&&secondary.join()==='88,88,88':primary.join()==='102,126,234'&&secondary.join()==='168,85,247'
 const home=mode==='dark'?new Set(cube).size>=3&&new Set(icons).size===1:new Set(cube).size===6&&new Set(icons).size>=4
 await mount('PracticeModeSelection')
 const fills=[...document.querySelectorAll('.mode-card .bg-gradient')].map(e=>style(e,'background-image'))
 const practice=mode==='dark'?fills.every(v=>v==='none'):new Set(fills).size>=6&&fills.every(v=>v!=='none')
 active.value=null;await nextTick()
 // Verify theme selector isolation on the same real components.
 document.documentElement.removeAttribute('data-normal-theme');document.body.removeAttribute('data-normal-theme')
 document.body.dataset.seasonalEvent='christmas';document.documentElement.dataset.seasonalTone='christmas'
 await mount('PracticeModeSelection')
 const isolated=!getComputedStyle(document.body).getPropertyValue('--normal-panel').trim()&&!document.body.hasAttribute('data-normal-theme')
 active.value=null;await nextTick()
 document.body.removeAttribute('data-seasonal-event');document.documentElement.removeAttribute('data-seasonal-tone')
 document.documentElement.setAttribute('data-normal-theme','');document.body.setAttribute('data-normal-theme','')
 return {ok:colorCorrect&&home&&practice&&isolated,colorCorrect,home,practice,isolated,primary,secondary,panel,cubeDistinct:new Set(cube).size,iconDistinct:new Set(icons).size,practiceDistinct:new Set(fills).size}
}
window.modalMotionReady=true
