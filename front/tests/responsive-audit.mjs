/**
 * Frontend responsive smoke audit with an isolated Chromium profile and stub API.
 * Run: node tests/responsive-audit.mjs [--widths=280,320,375,768,1280] [--height=820] [--theme=light|dark|both] [--locale=vi|en|ko|zh-CN] [--long-content]
 * Does not connect to the real backend, use actual accounts, or change app data.
 */
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { auditDateGroupDisclosure, dateGroupDisclosureFixture } from './date-group-disclosure-audit.mjs'
import { auditBackgroundPicker, backgroundFixture } from './background-picker-audit.mjs'
import { auditSeasonalModels, sceneProbeScript } from './seasonal-home-model-audit.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const browserPath = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
if (!browserPath) throw new Error('Chrome or Edge required for responsive audit')
if (!globalThis.WebSocket) throw new Error('Node 22+ with built-in WebSocket is required')
const widthFlag = process.argv.find((a) => a.startsWith('--widths='))
const themeFlag = process.argv.find((a) => a.startsWith('--theme='))?.slice(8) || 'both'
const widths = (widthFlag ? widthFlag.slice(9) : '280,320,360,390,430,768,1280').split(',').map(Number)
const height = Math.max(240, Number(process.argv.find((a)=>a.startsWith('--height='))?.slice(9) || 820))
const locale = process.argv.find((a)=>a.startsWith('--locale='))?.slice(9) || 'vi'
const defaultLocaleAudit = process.argv.includes('--default-locale')
const posAudit = process.argv.includes('--pos-only')
const backgroundPickerAudit = process.argv.includes('--background-picker-only')
const noteAudit = process.argv.includes('--note-only')
const layoutAudit = process.argv.includes('--layout-only')
const filtersOnly = process.argv.includes('--advanced-filters-only')
const vocabularySearchFocusAudit = process.argv.includes('--vocabulary-search-focus')
const filterMotion = filtersOnly && process.argv.includes('--advanced-filter-motion')
const treeRevealAudit = process.argv.includes('--tree-reveal')
const treePinAudit = process.argv.includes('--tree-pin')
const treeFoldAudit = process.argv.includes('--tree-fold')
const treeInnerPagerAudit = process.argv.includes('--tree-inner-pager')
const diagramScrollAudit = process.argv.includes('--diagram-scroll')
const treeLongAudit = diagramScrollAudit || treeInnerPagerAudit || treeFoldAudit || treePinAudit || treeRevealAudit || process.argv.includes('--tree-long')
const treeGroupsAudit = process.argv.includes('--tree-groups')
const treeSynonymAudit = process.argv.includes('--tree-synonym-only')
const heroContrastAudit = process.argv.includes('--home-hero-contrast')
const seasonalFontAudit = process.argv.includes('--seasonal-font-only')
const fontAudit = seasonalFontAudit || process.argv.includes('--typography-only')
const modalMotionAudit = process.argv.includes('--modal-motion-only')
let delayThemeBoot = false
const treeAudit = treeSynonymAudit || treeLongAudit || treeGroupsAudit || process.argv.includes('--tree-only')
const seasonalAudit = process.argv.includes('--seasonal-only')
const profileHoverAudit = process.argv.includes('--profile-hover-only')
const seasonalHeadingAudit = process.argv.includes('--seasonal-heading-only')
const seasonalModelAudit = process.argv.includes('--seasonal-model-only')
const seasonalModelFallback = process.argv.includes('--seasonal-model-fallback')
// Usage: --seasonal-loading-only --seasonal-loading-case=preview|automatic|off|image-error
const seasonalLoadingAudit = process.argv.includes('--seasonal-loading-only')
const seasonalLoadingCase = process.argv.find((a)=>a.startsWith('--seasonal-loading-case='))?.split('=')[1] || 'preview'
const dateDisclosureAudit = process.argv.includes('--date-disclosure-only')
const datePaginationAudit = process.argv.includes('--date-pagination-only')
const dateLayoutAudit = process.argv.includes('--date-layout-only')
const dateProgressAudit = dateLayoutAudit || process.argv.includes('--date-progress-only')
const uploadAudit = process.argv.includes('--upload-only')
const synonymAudit = process.argv.includes('--synonym-only')
const drawerAudit = process.argv.includes('--drawer-only')
const practiceMobileAudit = process.argv.includes('--practice-mobile-only')
const practiceSubmissions = []
const gameModalAudit = process.argv.includes('--game-modal-only')
const snakeBoardAudit = process.argv.includes('--snake-board-only') || gameModalAudit
const learningStatusAudit = process.argv.includes('--learning-status-only')
const learningThemeAudit = learningStatusAudit && process.argv.includes('--learning-themes')
const learningBatches = []
const longContent = process.argv.includes('--long-content')
const themes = themeFlag === 'both' ? ['light', 'dark'] : [themeFlag]
const base = 'http://127.0.0.1:' + (seasonalHeadingAudit ? '5269' : gameModalAudit ? '5217' : treePinAudit ? '5241' : treeFoldAudit ? '5243' : treeInnerPagerAudit ? '5251' : treeLongAudit ? '5226' : treeGroupsAudit ? (process.argv.includes('--tree-frame-screenshot') ? '5247' : '5228') : filtersOnly ? '5231' : vocabularySearchFocusAudit ? '5249' : '5199')
const api = 'http://127.0.0.1:3055'
const treeFrameScreenshot = process.argv.includes('--tree-frame-screenshot')
const debugPort = seasonalHeadingAudit ? 9391 : treeFrameScreenshot ? 9377 : vocabularySearchFocusAudit ? 9379 : treeInnerPagerAudit ? 9381 : 9348
const output = practiceMobileAudit ? resolve(root, 'tests', 'practice-mobile-audit-report.json') : seasonalFontAudit ? resolve(tmpdir(), 'seasonal-typography-audit.json') : modalMotionAudit ? resolve(tmpdir(), 'modal-motion-audit.json') : fontAudit ? resolve(tmpdir(), 'typography-audit.json') : seasonalHeadingAudit ? resolve(tmpdir(), 'seasonal-heading-audit.json') : treeAudit ? resolve(tmpdir(), 'vocabulary-tree-audit.json') : dateDisclosureAudit ? resolve(tmpdir(), 'date-group-disclosure-audit.json') : backgroundPickerAudit ? resolve(tmpdir(), 'background-picker-audit.json') : seasonalModelAudit ? resolve(tmpdir(), 'seasonal-home-model-audit.json') : profileHoverAudit ? resolve(tmpdir(), 'profile-hover-audit-report.json') : resolve(root, 'tests', process.argv.includes('--learning-status-only') ? 'vocabulary-learning-status-audit-report.json' : 'responsive-audit-report.json')
const screenshotFolder = resolve(root, 'tests', 'responsive-screenshots')
const screenshots = new Set(['/', '/login', '/forgot-password', '/register', '/vocabulary', '/practice', '/srs', '/voice-settings', '/about', '/learning-progress', '/history', '/profile', '/favorites', '/categories', '/tags'])
const scenarioResults = []
const selectedRoutes = process.argv.find((arg) => arg.startsWith('--routes='))?.slice(9)?.split(',')
const defaultRoutes = ['/', '/about', '/login', '/forgot-password', '/register', '/vocabulary', '/vocabulary/by-date',
  '/favorites', '/history', '/profile', '/voice-settings', '/categories', '/categories/audit-category',
  '/tags', '/tags/audit-tag', '/practice', '/srs', '/learning-progress']
const seasonalLoadingRoutes = ['/vocabulary', '/vocabulary/by-date', '/favorites', '/history', '/categories', '/tags', '/profile', '/learning-progress']
const routes = selectedRoutes || (practiceMobileAudit ? ['/practice'] : modalMotionAudit ? ['/tests/fixtures/modal-motion.html'] : filtersOnly || treeAudit || vocabularySearchFocusAudit ? ['/vocabulary'] : dateDisclosureAudit ? ['/vocabulary/by-date'] : backgroundPickerAudit ? ['/vocabulary', '/vocabulary/by-date'] : seasonalModelAudit ? ['/'] : profileHoverAudit ? ['/profile'] : seasonalLoadingAudit ? seasonalLoadingRoutes : learningStatusAudit ? ['/vocabulary','/favorites','/categories/audit-category','/tags/audit-tag','/vocabulary/by-date','/srs'] : defaultRoutes)
const guestRoutes = new Set(['/login', '/forgot-password', '/register'])
const tempDir = mkdtempSync(resolve(tmpdir(), 'vocab-responsive-'))
const children = []
let socket
let requestId = 0
const pending = new Map()
const errors = []
const consoleWarnings = []
let currentRoute = ''
let activeTheme = 'light'

const user = { id: 'audit-user', fullName: 'Mobile Audit', email: 'audit@example.invalid',
  totalWords: 12, totalScore: 100, theme: 'light', vocabularyLayout: 'list',
  categoriesLayout: 'grid', avatar: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E' }
if (longContent) user.fullName = 'Người dùng trải nghiệm ứng dụng trên thiết bị có màn hình rất nhỏ với họ tên cực kỳ dài'
const words = [
  {id: 'word1', word: 'architecture', meaning: 'kiến trúc', translation: 'kiến trúc',
   pronunciation: '/ˈɑːkɪtektʃə/', definition: 'The art of designing buildings',
   example: 'A carefully designed home', image: null, images: [], tags: [], categories: [],
   difficulty: 'medium', favorite: false, isFavorite: false, createdAt:'2026-11-21T09:00:00Z' },
  {id: 'word2', word: 'responsiveness', meaning: 'khả năng thích ứng',
   translation: 'khả năng thích ứng', image:null, images:[], tags:[], categories:[],
   difficulty:'easy', createdAt:'2026-11-21T09:00:00Z'}
]
if (practiceMobileAudit) {
  const image='data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22320%22%20height=%22180%22/%3E';
  Object.assign(words[0],{word:'ice cream',meaning:'kem',image});
  Object.assign(words[1],{word:'banana',meaning:'chuoi',image});
}
if (longContent) {
  words[0].word = 'extraordinarily-long-vocabulary-without-spaces-testing-wrapping'
  words[0].meaning = 'This is a very long meaning to verify the vocabulary layout adapts to narrow screens without clipping useful text'
  words[1].word = 'antidisestablishmentarianism-super-long-word'
}
if (treeAudit) {
  user.vocabularyLayout = 'tree';
  words[0].image = 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22320%22%20height=%22180%22/%3E';
  words[0].categories = [{id:'tree-category', name:'Category with a long descriptive name', color:'#008000', icon:'book'}];
  words[0].tags = ['long-vocabulary-topic-tag'];
  if (treeGroupsAudit) {
    const seed = {...words[0],image:null};
    words.splice(0,words.length,...Array.from({length:17},(_,index) => {
      const suffix=String(index+1).padStart(2,'0');
      return {...seed,id:'broad-tree-'+suffix,word:index===16?'Cầu vồng bí mật':'Word '+suffix,
        categories:[{id:'broad-category-'+suffix,name:'Nhóm '+suffix,color:'#237759',icon:'book'}]};
    }));
  }
  if (treeLongAudit) {
    words[1].categories = [{id:'other-category', name:'Other category', color:'#663399', icon:'book'}];
    for (let i = 2; i <= 18; i++) {
      words.push({...words[0], id:'long-branch-' + i, word:'Word from group ' + i, image:null,
        ...(i === 18 ? {meaning:'Tiếp tục đặc biệt',synonyms:[{word:'rare jump synonym'}]} : {})});
    }
  }
}
if (treeInnerPagerAudit || diagramScrollAudit) {
  for (let group = 3; group <= 4; group++) {
    for (let index = 1; index <= 2; index++) {
      words.push({...words[1],id:'page-scroll-'+group+'-'+index,word:'Compact word '+group+'-'+index,meaning:'Short detail',image:null,synonyms:[],
        categories:[{id:'page-scroll-category-'+group,name:'Tree scroll group '+group,color:'#663399',icon:'book'}]});
    }
  }
}
if (posAudit) { words[0].partOfSpeech='noun'; words[1].partOfSpeech='adjective'; words[0].meaning='building design'; words[1].pronunciation='/test/' }
if (treePinAudit) {
  const olderPin = words.find(word=>word.id==='long-branch-2');
  if (olderPin) Object.assign(olderPin,{isPinned:true,pinnedAt:'2026-11-22T09:00:00Z'});
}
let treePinWrites = 0;
const posWrites = [];
const synonymWrites=[];
if(synonymAudit || treeSynonymAudit){words[0].partOfSpeech='noun';words[0].synonyms=[{word:'design',pronunciation:'/design/',partOfSpeech:'verb',meaning:'design-specific-meaning'},{word:'construction',pronunciation:''},...Array.from({length:18},(_,i)=>({word:'Related '+(i+1),pronunciation:'/test/',partOfSpeech:'noun'}))];}
if (treeSynonymAudit) {
  words[0].synonyms = [{word:'design',pronunciation:'/design/',partOfSpeech:'verb',meaning:'design-specific-meaning'}, {word:'construction',pronunciation:''}];
  for (let i=0;i<5;i++) words.push({...words[0],id:'tree-synonym-neighbor-'+i,word:'Neighbor '+i,synonyms:[],selectedSynonym:null,image:null});
}
const tabRequests=[];
const auditTabs=[{id:'tab1',name:'English',icon:'book',vocabularies:words}];
let uploadActive=null;
function mockPayload(url, method, postData, currentRoute) {
  const path = new URL(url).pathname
  if (path === '/vocabulary-progress/batch' && method === 'POST') {
    const ids = JSON.parse(postData || '{}').vocabularyIds || [];
    learningBatches.push(ids);
    return {data:ids.map(vocabularyId => {
      const trained = vocabularyId !== 'word2';
      const skills = ['meaning','typing','pronunciation','image_guess','ball_shooting','snake','listening'].map((key,i)=>{
        const applicable = key !== 'image_guess' && key !== 'listening';
        const attempts = trained && applicable && i < 5 ? 5 : 0;
        const correct = attempts ? (i===0?5:i===2?4:2) : 0;
        const score = attempts ? Math.round(100*correct/attempts) : 0;
        return {key,applicable,attempts,correct,wrong:attempts-correct,accuracy:score,score,state:!applicable?'unavailable':!attempts?'untrained':score>=80?'achieved':'learning'};
      });
      return {vocabularyId,version:1,score:trained?44:0,state:trained?'review':'untrained',practiceScore:trained?44:0,achievedSkills:trained?2:0,totalSkills:5,skills,smart:{attempts:trained?10:0,again:trained?3:0,hard:trained?2:0,good:trained?4:0,easy:trained?1:0,forgotten:trained?3:0,scheduledForgotten:trained?2:0,extraForgotten:trained?1:0,score:trained?60:0,state:trained?'learning':'untrained',lastRating:trained?'again':null,repetitions:0,intervalDays:0,nextReviewAt:null}};
    })};
  }
  if (learningStatusAudit && path === '/vocabulary/tags') return words;
  if (learningStatusAudit && path === '/srs/upcoming') return {data:words.map(w=>({...w,vocabularyId:w.id,nextReviewAt:'2026-12-08T00:00:00Z',intervalDays:7,isDue:false})),meta:{page:1,limit:6,total:words.length,pageCount:1}};
  if (learningStatusAudit && path === '/srs/history') return {data:words.map(w=>({...w,id:'review-'+w.id,vocabularyId:w.id,rating:'again',reviewedAt:'2026-11-30T09:00:00Z',nextReviewAt:'2026-12-08T00:00:00Z'})),meta:{page:1,limit:6,total:words.length,pageCount:1}};
  if (path === '/vocabulary/practice/count') return {count: new URL(url).searchParams.get('practiceType') === 'image_guess' ? words.filter(w=>w.image).length : words.length};
  if ((snakeBoardAudit || practiceMobileAudit) && path === '/vocabulary/practice') return words;
  if (practiceMobileAudit && path === '/practice/submit' && method === 'POST') {
    const body=JSON.parse(postData||'{}'); practiceSubmissions.push(body); return {isCorrect:body.isCorrect};
  }
  if (seasonalLoadingAudit && path === '/seasonal/state') {
    const startsAt = Date.parse('2026-12-20T17:00:00Z')
    const endsAt = Date.parse('2026-12-27T17:00:00Z')
    const serverNow = Date.parse('2026-12-25T08:00:00Z')
    const event = { id: 'christmas', month: 12, day: 25, before: 4, after: 2, tone: 'christmas', start: Date.UTC(2026, 11, 21), end: Date.UTC(2026, 11, 27) }
    return { serverNow, nextSyncAt: serverNow + 60000, active: { event, eventId: 'christmas', startsAt, endsAt, status: 'active', activatedAt: startsAt, endedAt: null } }
  }
  if (path === '/auth/me') return seasonalLoadingAudit ? { ...user, seasonalThemesEnabled: seasonalLoadingCase === 'automatic' } : user
  if (path === '/auth/recalculate-words') return {totalWords:12}
  if (path === '/auth/theme' || (treeAudit && path === '/auth/layout')) return {success:true}
  if (path === '/auth/forgot-password/request') return {message:'If the email is registered, we will send a verification code.'}
  if (path === '/auth/forgot-password/reset') return {success:true}
  if(uploadAudit && path==='/vocabulary-tabs/upload-icon'){tabRequests.push({method:'legacy',body:{}});return {url:'/uploads/legacy.png'};}
  if(uploadAudit && path==='/vocabulary-tabs' && method==='POST'){
    const body=JSON.parse(postData||'{}');tabRequests.push({method,body});
    const row={id:'audit-upload-tab',name:body.name,icon:'/uploads/tab-icons/123e4567-e89b-12d3-a456-426614174000.png',vocabularies:[]};
    auditTabs.push(row);return row;
  }
  if(uploadAudit && path.startsWith('/vocabulary-tabs/') && method==='PATCH'){
    const body=JSON.parse(postData||'{}');tabRequests.push({method,body});
    const row=auditTabs.find(t=>t.id===path.split('/')[2]);if(row)row.icon='/uploads/tab-icons/123e4567-e89b-12d3-a456-426614174001.png';return row;
  }
  if(uploadAudit && path==='/vocabulary-tabs') return auditTabs;
  if(uploadAudit && path==='/vocabulary/settings/active-tab'){uploadActive=JSON.parse(postData||'{}').tabId;return {success:true};}
  if(uploadAudit && path==='/vocabulary/settings')return {isFilterExpanded:false,isAllTabHidden:false,activeTabId:uploadActive};
  if (path === '/vocabulary-tabs') return [{id:'tab1', name:'English', icon:'book', vocabularies:words}]
  if (path === '/vocabulary/settings') return {isFilterExpanded: false, isAllTabHidden:false, activeTabId:null}
  if (treePinAudit && path.startsWith('/vocabulary/') && path.endsWith('/pin') && method==='PATCH') {
    const row=words.find(word=>word.id===path.split('/')[2]);
    if(!row)return null;
    row.isPinned=!row.isPinned;
    row.pinnedAt=row.isPinned?'2026-12-05T09:00:00Z':null;
    treePinWrites++;
    return {...row};
  }
  if((synonymAudit || treeSynonymAudit) && path.endsWith('/selected-synonym') && method==='PATCH') {
    const row=words.find(w=>w.id===path.split('/')[2])||synonymWrites.find(w=>w.id===path.split('/')[2]);
    const body=JSON.parse(postData||'{}'); if(!row)return null; row.selectedSynonym=body.selectedSynonym; return {id:row.id,selectedSynonym:row.selectedSynonym};
  }
  if(synonymAudit && path==='/vocabulary/check-duplicate') return {duplicate:false,total:0,matches:[]};
  if(synonymAudit && path==='/vocabulary' && method==='POST'){
    const body=JSON.parse(postData||'{}');const row={...body,id:'audit-synonym-word',createdAt:'2026-11-25T15:00:00Z',updatedAt:'2026-11-25T15:00:00Z'};synonymWrites.splice(0,synonymWrites.length,row);return row;
  }
  if(synonymAudit && path.startsWith('/vocabulary/') && method==='PUT'){
    const row=words.find(w=>w.id===path.split('/')[2])||synonymWrites.find(w=>w.id===path.split('/')[2]);
    if(row)Object.assign(row,JSON.parse(postData||'{}'));return row;
  }
  if((synonymAudit || treeSynonymAudit) && path==='/vocabulary' && method==='GET')return {data:[...words,...synonymWrites],meta:{page:1,limit:6,total:words.length+synonymWrites.length,pageCount:1}};
  if (posAudit && path === '/vocabulary/check-duplicate') {
    const params=new URL(url).searchParams;
    const norm=v=>String(v||'').trim().replace(/\s+/g,' ').toLowerCase();
    const matches=words.filter(w=>w.id!==params.get('excludeId')&&norm(w.word)===norm(params.get('word')));
    return {total:matches.length,matches,duplicate:matches.some(w=>norm(w.meaning)===norm(params.get('meaning'))&&(w.partOfSpeech===params.get('partOfSpeech')||params.get('partOfSpeech')==='unspecified'))};
  }
  if (posAudit && path === '/vocabulary' && method === 'POST') {
    const entry={...JSON.parse(postData||'{}'),id:'audit-pos-created',createdAt:'2026-11-25T15:00:00Z',updatedAt:'2026-11-25T15:00:00Z'};
    posWrites.push(entry);
    return entry;
  }
  if (posAudit && path === '/vocabulary' && method === 'GET') {
    const part=new URL(url).searchParams.get('partOfSpeech');
    const data=[...posWrites,...words].filter(w=>!part||w.partOfSpeech===part);
    return {data,meta:{page:1,limit:6,total:data.length,pageCount:1}};
  }
  if (noteAudit && path.startsWith('/vocabulary/') && method === 'PUT') {
    const word=words.find(w=>w.id===path.split('/')[2]);
    const patch=JSON.parse(postData||'{}');
    if (!word || Object.keys(patch).length!==1 || typeof patch.note!=='string') return null;
    Object.assign(word,patch);
    return word;
  }
  if (path === '/vocabulary' || path === '/vocabulary/favorites/list') return {data:words, items:words, vocabularies:words, total:2, page:1, limit:20, totalPages:1,meta:{page:1,limit:6,total:words.length,pageCount:1}}
  if (path === '/vocabulary/by-learning-date') {
    if (dateDisclosureAudit) return dateGroupDisclosureFixture(words[0]);
    if (fontAudit || learningStatusAudit || backgroundPickerAudit || practiceMobileAudit) return [{date:'2026-11-21',count:words.length,vocabularies:words}];
    if (datePaginationAudit) return Array.from({ length: 9 }, (_, i) => {
      const date = '2026-11-' + (24 - i);
      return { date, count: 1, vocabularies: [{ ...words[0], id: date, createdAt: date + 'T09:00:00Z' }] };
    });
    if (!dateProgressAudit) return [];
    return [[4, 'starting'], [5, 'minimum'], [10, 'target'], [11, 'above']].map(([count, level], index) => {
      const date = '2026-11-' + (24 - index);
      const vocabularies = Array.from({ length: count }, (_, i) => ({
        ...words[0], id: date + '-' + i, createdAt: date + 'T09:00:00Z', categories: [],
      }));
      return { date, count, vocabularies, topic: index === 1 ? 'A long group topic to verify that the label shrinks without pushing the date or actions out of place in either layout' : '', progress: { count, level, minimum: 5, target: 10, percent: Math.min(100, count * 10) } };
    });
  }
  if (path === '/category/bulk' && method === 'POST') {
    const body = JSON.parse(postData || '{}')
    return {processedIds:body.ids || [],failedIds:[]}
  }
  if (path === '/category/page') {
    const params = new URL(url).searchParams
    const all = Array.from({length: 19}, (_,i)=>({id:'audit-category-'+(i+1),name:i===0?'Travel':'Topic '+String(i+1).padStart(2,'0'),description:i===0?'Airport guide':'General',icon:'book',color:'#3B82F6',isPinned:i===0,vocabularyCount:i===0?2:0,createdAt:'2026-11-21T09:00:00Z',updatedAt:'2026-11-21T09:00:00Z'}))
    for (let i = 0; i < all.length; i++) {
      const c = all[i]
      if (i===1) c.color='#FFFFFF'
      if (i===2) c.color='#000000'
      if (i===3) {c.icon='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABpElEQVR4nO2bW24CMQxFL90DLBF2UUR3AUssi2i/IkGaOC8ntlPfLwSTkc+JMzNBAHg8nv+cQ8+g8+f3D3chXHl8nZqYmg7WDB6nVkTVQZbA45REfJROYBkeKNdPCrAOH0JxZAXsAh+S4ykugd2TFLDb7IekuLwD4jd2nf2QmM87QLoA6bgA6QKk4wKkC+jJ/XZkO5c5AQGeS4IpATH0/XYcFmFGAAU6IsGMACqX67N7rAkB1AyPwAMGBMyEB5QL4Lzd5aJWQAmeY/YBpQJWwQMKBayEB5QJWA0PKBNAZQY8wCxg5Ko9+3aXC5uAkU2KFDzAJCC1SekduzrDAnIANWASF704wwKoIkd2cCvgAaYl0CpBCzzAeBGslaAJHmC+DfYuh5rxs8L+INQrQQIemPQk2AojBQ9MfBSWhGrJ1L1AjQRpUdM3QxSgNDywaDcYQC/X59trDVm2HX4F1gIPGPo+YFZcgHQB0nEB0gVI54+A1t/bW0vM5x2QenPXLkhxeQfkPtitC3I8ZAfsIoHiKC4B6xJK9fu/xnpOrlmE9Y71eBbnF2Jpom7xpbEyAAAAAElFTkSuQmCC'; c.color='#a855f7'}
      if (i===4) {c.color=undefined; c.icon=undefined; c.description=''}
      if (i===5) c.description='Long description '+ 'X'.repeat(200)
      c.smart = {recentActivityCount:i===0?9:i===2?3:0,idleDays:i===1?42:i===4?20:1,hasStudied:i!==4,needsReview:i===1||i===4,isInterested:i===0||i===2}
    }
    const smart = params.get('smart') || 'all'
    let filtered = all.filter(c => {
      const search = (params.get('search')||'').toLowerCase()
      return (!search || (c.name+' '+c.description).toLowerCase().includes(search)) &&
        (params.get('pinned')!=='pinned' || c.isPinned) &&
        (params.get('pinned')!=='unpinned' || !c.isPinned) &&
        (params.get('content')!=='populated' || c.vocabularyCount>0) &&
        (params.get('content')!=='empty' || c.vocabularyCount===0) && (smart==='all' || smart==='interested' && c.smart.isInterested || smart==='neglected' && c.smart.needsReview || smart==='recommended' && (c.smart.isInterested || c.smart.needsReview))
    })
    if (smart === 'recommended') filtered.sort((a,b)=>Number(b.smart.needsReview)-Number(a.smart.needsReview)||b.smart.idleDays-a.smart.idleDays)
    const pageCount = Math.max(1,Math.ceil(filtered.length/8))
    const page = Math.min(Number(params.get('page')||1),pageCount)
    return {data:filtered.slice((page-1)*8,page*8),total:filtered.length,totalCategories:all.length,page,pageCount,limit:8,smartSummary:{interested:2,neglected:2,recommended:4}}
  }
  if (path === '/category') return Array.from({length:150},(_,i)=>({id:'audit-filter-cat-'+i,name:i===149?'\u0110\u1ED3 \u0103n '+ 'X'.repeat(120):'Category '+String(i+1).padStart(3,'0'),icon:'folder',color:'#3B82F6'}))
  if (path === '/tag' && method === 'POST') return {id:'audit-created-tag',...JSON.parse(postData||'{}'),createdAt:'2026-11-25T12:00:00Z',updatedAt:'2026-11-25T12:00:00Z'}
  if (path.startsWith('/tag/') && method === 'PUT') return {id:path.split('/')[2],...JSON.parse(postData||'{}'),createdAt:'2026-11-24T12:00:00Z',updatedAt:'2026-11-25T12:00:00Z'}
  if (path === '/tag' && currentRoute === '/tags') return Array.from({length:8},(_,i)=>({id:'audit-tag-'+i,name:i===3?'VeryLongTag'+'X'.repeat(120):'Tag '+String(i+1).padStart(2,'0'),description:i===0?'Useful vocabulary for everyday practice':i===3?'Long description '+ 'X'.repeat(120):'',color:['#FFFFFF','#000000','#A855F7','#3B82F6'][i%4],createdAt:'2026-11-24T12:00:00Z',updatedAt:'2026-11-24T12:00:00Z'}))
  if (path === '/tag') return Array.from({length:200},(_,i)=>({id:'audit-filter-tag-'+i,name:i===199?'LongTag'+'X'.repeat(120):'Tag '+String(i+1).padStart(3,'0'),color:'#6366F1'}))
  if (path === '/category/audit-category/vocabularies') return {id:'audit-category',name:'Travel and everyday vocabulary',description:'Useful words for trips, airports and conversations.',icon:'plane',color:'#FFFFFF',isPinned:true,vocabularies:words.map(w=>({...w,categories:[{id:'audit-category',name:'Travel',icon:'plane',color:'#FFFFFF'}],correctCount:3,incorrectCount:1}))}
  if (path === '/category/audit-custom/vocabularies') {
    const item=mockPayload(new URL('/category/page',url).href,'GET').data[3]
    return {...item,id:'audit-custom',vocabularies:[]}
  }
  if (path === '/category/audit-empty/vocabularies') return {id:'audit-empty',name:'Empty category',color:'#000000',icon:'book',vocabularies:[]}
  if (path.startsWith('/category')) return path === '/category' ? [] : {id:'audit-category',name:'Demo',vocabularies:[]}
  if (path.startsWith('/tag')) return path === '/tag' ? [] : {id:'audit-tag',name:'Demo',vocabularies:[]}
  if (path === '/history/statistics') return {totalActivities:0,vocabulary:{total:0,created:0,updated:0,deleted:0},practice:{totalPractices:0,accuracy:0,totalScore:0}}
  if (path.startsWith('/history')) return {data:[],items:[],total:0,page:1,totalPages:0}
  if(synonymAudit && path==='/srs/queue') return [{...words[0],isNew:true,isPracticeOnly:false,repetitions:0,lapses:0,intervalDays:0,nextReviewAt:null,synonyms:Array.from({length:20},(_,i)=>({word:'Related word '+(i+1),pronunciation:'/test/',partOfSpeech:i===0?'verb':'noun',meaning:i===0?'specific review meaning':undefined}))}];
  if (path.includes('/srs/') || path.startsWith('/srs')) return {totalWords:12,availableWords:4,dueWords:2,newWords:2,reviewed24h:0,reviews:[],items:[],data:[],total:0,meta:{page:1,limit:5,total:0,pageCount:0}}
  if (path === '/learning-progress') return {totalWords:12,masteredWords:4,learningWords:6,newWords:2,masteryPercentage:33.3,totalScore:170,averageScore:85,rank:'beginner',rankProgress:0.3,practiceStats:{totalPractices:6,flashcardCount:2,multipleChoiceCount:1,typingCount:1,listeningCount:1,snakeCount:1,correctAnswers:25,wrongAnswers:5,accuracy:83.3,totalTimeSpent:100},streak:{currentStreak:2,longestStreak:3,lastPracticeDate:'2026-11-21',isActiveToday:false},weeklyProgress:[],achievements:[]}
  if (path === '/voice') return []
  if (backgroundPickerAudit && path.startsWith('/backgrounds')) return backgroundFixture(new URL(url), [])
  if (path.startsWith('/backgrounds')) return []
  return method === 'OPTIONS' ? {} : []
}
async function waitFor(url, timeout=15000) {
  const started = Date.now()
  while (Date.now()-started<timeout) {
    try { if ((await fetch(url)).ok) return }
    catch {}
    await new Promise(r=>setTimeout(r,250))
  }
  throw new Error('Server did not become ready: '+url)
}
function send(method, params = {}, timeout=10000) {
  return new Promise((resolve, reject) => {
    const id = ++requestId
    const timer = setTimeout(()=> {pending.delete(id); reject(new Error('CDP timeout: '+method))}, timeout)
    pending.set(id, {resolve(value){clearTimeout(timer);resolve(value)},reject(error){clearTimeout(timer);reject(error)}})
    socket.send(JSON.stringify({id,method,params}))
  })
}
function pause(ms) { return new Promise((r)=>setTimeout(r,ms)) }
async function evaluate(expression, timeout=30000) {
  const result = await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true},timeout)
  if (result.exceptionDetails) return {exception:result.exceptionDetails.text}
  return result.result?.value
}
const measurement = `(() => {
 const viewport = window.innerWidth, elements = [...document.body.querySelectorAll('*')]
 const visible = (e) => {const s=getComputedStyle(e); return s.display!=='none' && s.visibility!=='hidden'}
 const intentional = (e) => {
   let p=e.parentElement
   for(let i=0;i<5 && p;i++,p=p.parentElement) {
     const s=getComputedStyle(p)
     if(/auto|scroll/.test(s.overflowX) && p.scrollWidth>p.clientWidth+2) return true
   }
   const s=getComputedStyle(e)
   if(s.position==='absolute'||s.position==='fixed') {
     if(s.pointerEvents==='none'||e.closest('[aria-hidden="true"]')) return true
     let ancestor=e.parentElement
     while(ancestor&&ancestor!==document.body) {
       if(/hidden|clip/.test(getComputedStyle(ancestor).overflowX)) return true
       ancestor=ancestor.parentElement
     }
   }
   return false
 }
 const path = e => {
  const a=[]; let walk = e; for(let i=0;i<3&&walk&&walk!==document.body;i++,walk=walk.parentElement) {
   a.unshift(walk.tagName.toLowerCase()+(walk.id?'#'+walk.id:'')+
    (typeof walk.className==='string'?'.'+walk.className.trim().split(/\\s+/).slice(0,2).join('.'):''))
  } return a.join(' > ')
 }
 const overflowing=elements.filter(e=>{
  if(!visible(e)||intentional(e)) return false
  const r=e.getBoundingClientRect()
  return r.width>4 && (r.right>viewport+3||r.left < -3) && r.bottom>0
 }).map(e=>({node:path(e),text:(e.innerText||'').trim().slice(0,55),right:Math.round(e.getBoundingClientRect().right)})).slice(0,14)
 const tiny=elements.filter(e=>/^(BUTTON|INPUT|SELECT)$/.test(e.tagName)||e.tagName==='A')
 .filter(e=>{const r=e.getBoundingClientRect();return visible(e)&&r.width>0&&r.height>0 &&(r.width<32||r.height<30)})
 .map(e=>({node:path(e),size:Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)})).slice(0,10)
 return {title:document.title,headings:[...document.querySelectorAll('h1,h2')].slice(0,4).map(e=>e.textContent.trim().slice(0,65)),
  viewport, layoutViewport:window.innerWidth, scrollWidth:document.documentElement.scrollWidth, bodyScrollWidth:document.body.scrollWidth,
  visibleCount:elements.filter(visible).length,overflowing,tiny}
})()`
try {
  const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', new URL(base).port, '--strictPort'],
    {cwd:root,env:{...process.env,VITE_API_URL:api},windowsHide:true,stdio:'ignore'})
  children.push(vite)
  await waitFor(base, (backgroundPickerAudit || dateDisclosureAudit || treeFrameScreenshot || vocabularySearchFocusAudit) ? 45000 : 15000)
  const chrome = spawn(browserPath, ['--headless=new',...(!modalMotionAudit && !seasonalModelAudit && !filterMotion && !treeFoldAudit ? ['--disable-gpu'] : []),'--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-extensions','--remote-allow-origins=*',
    ...(modalMotionAudit ? ['--disable-features=OverlayScrollbar,FluentOverlayScrollbar'] : []),
    ...(seasonalModelAudit && process.argv.includes('--seasonal-model-software') ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []),
    '--remote-debugging-port='+debugPort,'--user-data-dir='+resolve(tempDir,'browser'),'--window-size=1280,800',
    (modalMotionAudit||fontAudit)?'about:blank':base+'/'], {windowsHide:true,stdio:'ignore'})
  children.push(chrome)
  await waitFor('http://127.0.0.1:'+debugPort+'/json/version')
  const tabs=await (await fetch('http://127.0.0.1:'+debugPort+'/json/list')).json()
  const target=tabs.find(t=>t.type==='page'&&t.webSocketDebuggerUrl)
  if (!target) throw new Error('No Chrome page target')
  socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject})
  socket.onmessage=async ({data})=>{
    let msg
    try { msg=JSON.parse(data) } catch {return}
    if (msg.id && pending.has(msg.id)) {
      const p=pending.get(msg.id);pending.delete(msg.id)
      if(msg.error) p.reject(new Error(msg.error.message));else p.resolve(msg.result)
    } else if (msg.method==='Runtime.exceptionThrown') {
      errors.push({route:currentRoute,theme:activeTheme,error:msg.params?.exceptionDetails?.text,details:msg.params?.exceptionDetails?.exception?.description?.slice(0,900),source:msg.params?.exceptionDetails?.url})
    } else if (msg.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(msg.params?.type)) {
      consoleWarnings.push({route:currentRoute,theme:activeTheme,type:msg.params.type,message:msg.params.args?.map(a=>a.value??a.description??'').join(' ').slice(0,500)})
    } else if (msg.method==='Fetch.requestPaused') {
      const {requestId:id,request,resourceType}=msg.params
      if ((modalMotionAudit || seasonalFontAudit) && !request.url.startsWith(api+'/')) {
        const allowed=request.url.startsWith(base+'/') || /^(data:|blob:)/.test(request.url)
        if(delayThemeBoot && request.url.startsWith(base+'/src/main.ts')) await pause(700)
        send(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:id}:{requestId:id,errorReason:'Aborted'}).catch(()=>{})
        return
      }
      if (seasonalLoadingAudit && request.url.startsWith(base + '/')) {
        if (resourceType === 'Image') await pause(650)
        const method = resourceType === 'Image' && seasonalLoadingCase === 'image-error' ? 'Fetch.failRequest' : 'Fetch.continueRequest'
        send(method,{requestId:id,...(method === 'Fetch.failRequest' ? {errorReason:'Failed'} : {})}).catch(()=>{})
        return
      }
      if(delayThemeBoot && request.url.startsWith(api+'/auth/me')) await pause(350)
      if (backgroundPickerAudit && request.method === 'GET' && /backgrounds\/(mine\/)?page$/.test(new URL(request.url).pathname)) await pause(500)
      if (seasonalLoadingAudit && request.method === 'GET') {
        const path = new URL(request.url).pathname
        await pause(path === '/auth/me' ? 650 : path === '/seasonal/state' ? 1100 : 6000)
      }
      const headers=[{name:'Content-Type',value:'application/json; charset=utf-8'},
        {name:'Access-Control-Allow-Origin',value:base},{name:'Access-Control-Allow-Methods',value:'GET,POST,PUT,PATCH,DELETE,OPTIONS'},
        {name:'Access-Control-Allow-Headers',value:'Content-Type,Authorization'},{name:'Access-Control-Allow-Credentials',value:'true'}]
      const content=JSON.stringify(mockPayload(request.url,request.method,request.postData,currentRoute))
      send('Fetch.fulfillRequest',{requestId:id,responseCode:200,responseHeaders:headers,
        body:Buffer.from(content).toString('base64')}).catch(()=>{})
    }
  }
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  if(fontAudit){await send('DOM.enable');await send('CSS.enable')}
  if (diagramScrollAudit && process.argv.includes('--diagram-reduced-motion')) {
    await send('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  }
  if (seasonalModelAudit) await send('Page.addScriptToEvaluateOnNewDocument',{source:sceneProbeScript(seasonalModelFallback)})
  await send('Fetch.enable',{patterns:[
    {urlPattern:(modalMotionAudit||seasonalFontAudit)?'*':api+'/*',requestStage:'Request'},
    ...(seasonalLoadingAudit ? [{urlPattern:base+'/src/assets/seasonal/spinners/*',resourceType:'Image',requestStage:'Request'}] : []),
  ]})
  if (seasonalLoadingAudit) {
    await send('Network.setCacheDisabled',{cacheDisabled:true})
    await send('Page.addScriptToEvaluateOnNewDocument',{source:`
      localStorage.setItem('token','mobile-audit-only');
      if (${JSON.stringify(seasonalLoadingCase)} === 'preview' || ${JSON.stringify(seasonalLoadingCase)} === 'image-error')
        localStorage.setItem('vocabmaster.seasonal-preview','christmas');
      else localStorage.removeItem('vocabmaster.seasonal-preview');
      const counts = window.__seasonalLoadingProbe = { pending:0, seasonal:0, ordinary:0 };
      const sample = () => {
        for (const spinner of document.querySelectorAll('.app-spinner')) {
          const style = getComputedStyle(spinner);
          if (style.visibility === 'hidden') counts.pending++;
          else if (style.display !== 'none') {
            const artwork = spinner.querySelector('.app-spinner__artwork--ready');
            if (artwork?.naturalWidth > 0) counts.seasonal++;
            else counts.ordinary++;
          }
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    `})
  }
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    try {localStorage.removeItem('vocabmaster.backend-url')}catch(e){}
  `})
  await evaluate("localStorage.setItem('token','mobile-audit-only');localStorage.setItem('theme','light')")
  const results=[]
  for (const theme of themes) {
    activeTheme=theme; user.theme=theme
    for (const width of widths) {
      if(synonymAudit){user.vocabularyLayout=width<768?'grid':'list';synonymWrites.length=0;}
      if(learningStatusAudit) user.vocabularyLayout=width<768?'grid':'list';
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:(seasonalFontAudit || modalMotionAudit || diagramScrollAudit || treeFoldAudit || treeInnerPagerAudit || filtersOnly || backgroundPickerAudit) ? width < 768 : !profileHoverAudit && (!seasonalModelAudit || width < 768),screenWidth:width,screenHeight:height})
      if (backgroundPickerAudit || practiceMobileAudit) await send('Emulation.setTouchEmulationEnabled',{enabled:width < 768})
      for (const route of routes) {
        currentRoute=route
        if(learningStatusAudit) learningBatches.length=0;
        await evaluate(`localStorage.setItem('theme',${JSON.stringify(theme)});${defaultLocaleAudit?"localStorage.removeItem('locale')":"localStorage.setItem('locale',"+JSON.stringify(locale)+")"};localStorage.${guestRoutes.has(route)?'removeItem':'setItem'}('token'${guestRoutes.has(route)?'':",'mobile-audit-only'"});`)
        const auditStorage = modalMotionAudit || fontAudit || heroContrastAudit || seasonalHeadingAudit || vocabularySearchFocusAudit || filtersOnly || treeAudit || dateDisclosureAudit || backgroundPickerAudit || seasonalModelAudit || profileHoverAudit || dateProgressAudit || datePaginationAudit || learningStatusAudit || snakeBoardAudit ? await send('Page.addScriptToEvaluateOnNewDocument', { source: `try {
          if (${JSON.stringify((fontAudit || seasonalHeadingAudit) && guestRoutes.has(route))}) localStorage.removeItem('token'); else localStorage.setItem('token', 'mobile-audit-only');
          localStorage.setItem('theme', ${JSON.stringify(theme)});
          localStorage.setItem('locale', ${JSON.stringify(locale)});
          localStorage.removeItem('vocabmaster.seasonal-preview');
        } catch {}` }) : null;
        await send('Page.navigate',{url:base+route+((modalMotionAudit||heroContrastAudit||fontAudit)?'?ui-audit='+theme+'-'+width:'')},30000)
        if (auditStorage && !heroContrastAudit && !fontAudit && !modalMotionAudit) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: auditStorage.identifier });
        if (seasonalLoadingAudit) {
          const expectsArtwork = seasonalLoadingCase === 'preview' || seasonalLoadingCase === 'automatic';
          const counts = await evaluate(`(async () => {
            const deadline = Date.now() + 17000;
            while (Date.now() < deadline) {
              const c = window.__seasonalLoadingProbe;
              if (c && (c.seasonal > 0 || c.ordinary > 0)) {
                await new Promise(resolve => setTimeout(resolve, 300));
                return {...c, path:location.pathname};
              }
              await new Promise(resolve => setTimeout(resolve, 75));
            }
            return {...window.__seasonalLoadingProbe, path:location.pathname,
              event:document.querySelector('.app-shell')?.dataset.seasonalEvent,
              heading:document.querySelector('h1')?.textContent};
          })()`, 19500);
          const pass = counts?.path === route && counts.pending > 0 && (expectsArtwork
            ? counts.seasonal > 0 && counts.ordinary === 0
            : counts.ordinary > 0 && counts.seasonal === 0);
          console.log('SEASONAL_LOADING ' + seasonalLoadingCase + ' ' + theme + ' ' + route + ' ' + JSON.stringify(counts));
          if (!pass) throw new Error('Seasonal loading frame check failed for ' + route);
          scenarioResults.push({theme,width,route,scenario:'seasonal-loading-'+seasonalLoadingCase,activated:pass,visiblePanel:pass});
          continue;
        }
        await pause(900)

        if (modalMotionAudit) {
          const ready=await evaluate(`(async()=>{for(let i=0;i<600;i++){if(window.modalMotionReady)return true;await new Promise(r=>setTimeout(r,50))}return false})()`,35000);
          if(!ready)throw Error('Modal fixture failed to load: '+JSON.stringify(errors.slice(-3)));
          if(auditStorage) await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:auditStorage.identifier});
          const palette=await evaluate('window.runPaletteAudit()',30000);
          const rows=await evaluate('window.runModalMotionAudit(false)',65000);
          await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
          const reduced=await evaluate('window.runModalMotionAudit(true)',30000);
          await send('Emulation.setEmulatedMedia',{features:[]});
          for(const row of [...rows,...reduced]) if(!row.ok) console.error('MODAL_FAIL '+JSON.stringify(row));
          console.log('PALETTE '+theme+' '+JSON.stringify(palette));
          console.log('MODAL_MOTION '+JSON.stringify({theme,width,total:rows.length,passed:rows.filter(r=>r.ok).length,reduced:reduced.length,reducedPassed:reduced.filter(r=>r.ok).length,p95Max:Math.max(...rows.map(r=>r.p95||0)),errors:errors.length}));
          scenarioResults.push({theme,width,route,scenario:'palette',activated:palette.ok,visiblePanel:palette.ok,...palette});
          for(const [kind,list] of [['modal-motion',rows],['reduced-motion',reduced]]) for(const row of list) scenarioResults.push({theme,width,route,scenario:kind,activated:row.ok,visiblePanel:row.ok,...row});
          console.log('MODAL_EXIT '+JSON.stringify({theme,passed:rows.filter(r=>r.exit).length,total:rows.length,maxLayoutShift:Math.max(...rows.map(r=>r.layoutShift||0)),unlocked:rows.filter(r=>r.unlocked).length}));
          if(theme==='dark') {
            // Real entrypoint, not the component fixture. Hold the main module
            // and profile response to expose any flash before hydration.
            currentRoute='/';
            await send('Page.navigate',{url:base+'/'});
            await evaluate(`(async()=>{for(let i=0;i<240;i++){if(location.pathname==='/'&&document.querySelector('.seasonal-header')&&document.documentElement.classList.contains('dark'))return true;await new Promise(r=>setTimeout(r,50))}throw Error('Initial dark page did not mount')})()`,15000);
            const boot=(await send('Page.addScriptToEvaluateOnNewDocument',{source:`
              const audit = window.__darkBootAudit = {frames:0,preApp:0,light:0,rootLight:0,schemeWrong:0};
              let mountedFrames=0;
              const sample=()=>{
                if(document.querySelector('meta[name="theme-color"]')) {
                  const root=document.documentElement;
                  const rootStyle=getComputedStyle(root);
                  const appMounted=!!document.querySelector('.seasonal-header');
                  const bright=color=>{const nums=color.match(/[0-9.]+/g)?.map(Number)||[];return nums.length>=3&&(nums.length<4||nums[3]>0.05)&&Math.min(...nums.slice(0,3))>150};
                  audit.frames++;
                  if(!appMounted)audit.preApp++;else mountedFrames++;
                  if(!root.classList.contains('dark'))audit.light++;
                  if(bright(rootStyle.backgroundColor)||document.body&&bright(getComputedStyle(document.body).backgroundColor))audit.rootLight++;
                  if(rootStyle.colorScheme!=='dark')audit.schemeWrong++;
                  if(mountedFrames>=20){audit.done=true;return}
                }
                requestAnimationFrame(sample);
              };
              requestAnimationFrame(sample);
            `})).identifier;
            delayThemeBoot=true;
            await send('Network.setCacheDisabled',{cacheDisabled:true});
            await send('Page.reload',{ignoreCache:true});
            await pause(1000);
            const bootResult=await evaluate(`(async()=>{for(let i=0;i<300;i++){if(window.__darkBootAudit?.done)return window.__darkBootAudit;await new Promise(r=>setTimeout(r,50))}return window.__darkBootAudit||{done:false}})()`,18000);
            delayThemeBoot=false;
            await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:boot});
            await send('Network.setCacheDisabled',{cacheDisabled:false});
            const bootOK=!!bootResult.done&&bootResult.preApp>0&&bootResult.light===0&&bootResult.rootLight===0&&bootResult.schemeWrong===0;
            console.log('DARK_BOOT '+JSON.stringify({ok:bootOK,...bootResult}));
            scenarioResults.push({theme,width,route:'/',scenario:'dark-reload',activated:bootOK,visiblePanel:bootOK,...bootResult});
          }
          continue;
        }

        if (seasonalFontAudit) {
          await evaluate('performance.setResourceTimingBufferSize(10000)');
          const catalog=[['newYear','space-grotesk','Space Grotesk'],['tet','dancing-script','Dancing Script'],['womensDay','playfair-display','Playfair Display'],['hungKings','noto-serif','Noto Serif'],['aprilMay','saira','Saira'],['nationalDay','roboto-slab','Roboto Slab'],['midAutumn','lora','Lora'],['vietnamWomensDay','cormorant-garamond','Cormorant Garamond'],['halloween','grenze-gotisch','Grenze Gotisch'],['teachersDay','literata','Literata'],['christmas','fraunces','Fraunces']];
          const chosen=route==='/about'?catalog:catalog.filter(([id])=>['tet','halloween','christmas'].includes(id));
          const initial=await evaluate(`(async()=>{
            const pause=ms=>new Promise(r=>setTimeout(r,ms));
            const wait=async(fn,label)=>{for(let i=0;i<240;i++){const v=fn();if(v)return v;await pause(50)}throw Error('Seasonal typography: '+label)};
            const heading=()=>[...document.querySelectorAll('main h1,main h2,main .page-title')].find(el=>el.id!=='seasonal-event-title'&&el.getClientRects().length&&el.textContent.trim()&&!el.hasAttribute('data-displayed-word'));
            await wait(()=>document.querySelector('.seasonal-header-inner')&&heading()&&!document.body.dataset.seasonalEvent,'normal page');
            await document.fonts.ready;
            const font=el=>getComputedStyle(el).fontFamily;
            const urls=performance.getEntriesByType('resource').filter(e=>e.name.includes('.woff2')).map(e=>e.name);
            const noSeasonal=${JSON.stringify(catalog.map(r=>r[1]))}.every(slug=>!urls.some(url=>url.includes(slug+'-')));
            return {normal:font(heading()).includes('Plus Jakarta Sans Variable'),noSeasonal,body:font(document.body).includes('Plus Jakarta Sans Variable')};
          })()`,25000);
          if(auditStorage) await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:auditStorage.identifier}).catch(()=>{});
          const passedInitial=initial.normal===true&&initial.body===true&&(route!=='/about'||initial.noSeasonal===true);
          scenarioResults.push({theme,width,route,scenario:'normal-font',...initial,activated:passedInitial,visiblePanel:passedInitial});
          for(const [event,slug,family] of chosen){
            const stats=await evaluate(`(async()=>{
              const event=${JSON.stringify(event)}, family=${JSON.stringify(family)}, slug=${JSON.stringify(slug)};
              const key='vocabmaster.seasonal-preview', pause=ms=>new Promise(r=>setTimeout(r,ms));
              const wait=async(f,label)=>{for(let i=0;i<220;i++){const v=f();if(v)return v;await pause(50)}throw Error(event+': '+label)};
              localStorage.setItem(key,event);window.dispatchEvent(new StorageEvent('storage',{key,newValue:event}));
              await wait(()=>document.body.dataset.seasonalEvent===event,'active');
              const heading=await wait(()=>[...document.querySelectorAll('main h1,main h2,main .page-title')].find(el=>el.id!=='seasonal-event-title'&&el.getClientRects().length&&el.textContent.trim()&&!el.hasAttribute('data-displayed-word')),'page title');
              const probe=document.createElement('h2');probe.id='seasonal-font-glyph-probe';
              probe.style.cssText='position:fixed;top:0;left:0;max-width:95%;font-size:24px;line-height:1.5;opacity:.01;pointer-events:none;z-index:-1';
              probe.textContent='VocabMaster – Tiếng Việt: Chúc mừng lễ hội, Nguyễn, Đặng, Ất, Ữ, ễ, ộ, ợ, ỵ.';
              document.body.append(probe);
              const style=getComputedStyle(probe), matches=el=>!!el&&getComputedStyle(el).fontFamily.includes(family+' Variable');
              const loaded=await document.fonts.load(style.fontWeight+' 24px "'+family+' Variable"',probe.textContent);
              await document.fonts.ready;
              await new Promise(requestAnimationFrame);
              const banner=document.querySelector('#seasonal-event-title');
              const brand=[...document.querySelectorAll('.seasonal-header .seasonal-brand-name')].find(el=>el.getClientRects().length);
              const body=getComputedStyle(document.body).fontFamily.includes('Plus Jakarta Sans Variable');
              const words=[...document.querySelectorAll('[data-displayed-word]')];
              const protectedWords=words.every(el=>getComputedStyle(el).fontFamily.includes('Plus Jakarta Sans Variable'));
              const fields=[...document.querySelectorAll('input,textarea,select')];
              const protectedFields=fields.every(el=>!matches(el));
              const fit=document.documentElement.scrollWidth<=document.documentElement.clientWidth+2;
              const artTarget=location.pathname==='/'?document.querySelector('[data-seasonal-heading-live]'):heading;
              const art=!!await wait(()=>artTarget?.dataset.seasonalHeadingArt&&artTarget.style.getPropertyValue('--heading-art-image').includes('data:image/png'),'heading artwork');
              const file=[...performance.getEntriesByType('resource')].some(e=>e.name.includes(slug+'-')&&e.name.includes('.woff2')&&new URL(e.name).origin===location.origin);
              return {title:matches(heading),banner:matches(banner),brand:matches(brand),probe:matches(probe),loaded:loaded.length>0,file,body,protectedWords,protectedFields,fit,art};
            })()`,25000);
            const doc=(await send('DOM.getDocument')).root.nodeId;
            const nodeId=(await send('DOM.querySelector',{nodeId:doc,selector:'#seasonal-font-glyph-probe'})).nodeId;
            const glyphs=nodeId?(await send('CSS.getPlatformFontsForNode',{nodeId})).fonts:[];
            const actualGlyphs=glyphs.length>0&&glyphs.every(font=>font.isCustomFont&&font.familyName.includes(family)&&font.glyphCount>0);
            await evaluate("document.querySelector('#seasonal-font-glyph-probe')?.remove()");
            const pass=Object.values(stats).every(v=>v===true)&&actualGlyphs;
            if(!pass)console.error('SEASONAL_FONT_FAIL '+JSON.stringify({event,theme,width,route,...stats,actualGlyphs,glyphs:glyphs.map(g=>({family:g.familyName,custom:g.isCustomFont,glyphs:g.glyphCount}))}));
            scenarioResults.push({theme,width,route,event,scenario:'seasonal-font',activated:pass,visiblePanel:pass,...stats,actualGlyphs});
          }
          const restored=await evaluate(`(async()=>{
            const key='vocabmaster.seasonal-preview';localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key,newValue:null}));
            for(let i=0;i<180;i++){
              if(!document.body.dataset.seasonalEvent&&!document.querySelector('[data-seasonal-heading-art]')){
                const h=document.querySelector('main h1,main h2,main .page-title');return !!h&&getComputedStyle(h).fontFamily.includes('Plus Jakarta Sans Variable');
              }
              await new Promise(r=>setTimeout(r,50));
            }
            return false;
          })()`,15000);
          scenarioResults.push({theme,width,route,scenario:'seasonal-font-restored',activated:restored===true,visiblePanel:restored===true});
          const eventRows=scenarioResults.filter(row=>row.route===route&&row.theme===theme&&row.width===width&&row.scenario==='seasonal-font');
          console.log('SEASONAL_FONTS '+JSON.stringify({theme,width,route,total:eventRows.length,passed:eventRows.filter(row=>row.activated).length,normal:passedInitial,restored}));
          continue;
        }
        if (fontAudit) {
          const result = await evaluate(`(async()=>{
            const route=${JSON.stringify(route)}, mode=${JSON.stringify(theme)}, locale=${JSON.stringify(locale)};
            const wait=async f=>{for(let i=0;i<300;i++){if(f())return;await new Promise(r=>setTimeout(r,50))}throw Error('Typography: route not mounted '+route+' (path='+location.pathname+', lang='+document.documentElement.lang+', dark='+document.documentElement.classList.contains('dark')+', mounted='+!!document.querySelector('#app')?.__vue_app__+')')};
            await wait(()=>location.pathname===route&&document.querySelector('#app')?.__vue_app__&&document.documentElement.lang===locale&&document.documentElement.classList.contains('dark')===(mode==='dark')&&[...document.querySelectorAll('#app h1,#app h2,#app h3')].some(el=>el.textContent.trim()));
            await document.fonts.ready;
            const family=el=>getComputedStyle(el).fontFamily;
            const matches=el=>family(el).includes('Plus Jakarta Sans Variable');
            const visible=el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
            const headings=[...document.querySelectorAll('#app h1,#app h2,#app h3')].filter(visible);
            const controls=[...document.querySelectorAll('#app button,#app input,#app select,#app textarea')].filter(el=>visible(el)&&!el.closest('.font-chinese,.font-mono,.font-ipa')&&!el.classList.contains('font-mono')&&!el.classList.contains('font-ipa'));
            const fonts=performance.getEntriesByType('resource').filter(e=>/\\.woff2(?:\\?|$)/i.test(e.name));
            const localFonts=fonts.every(e=>new URL(e.name).origin===location.origin);
            const firstParty=localFonts&&[...document.styleSheets].every(s=>!s.href||new URL(s.href).origin===location.origin);
            const faceLoaded=[...document.fonts].some(f=>f.family.includes('Plus Jakarta Sans Variable')&&f.status==='loaded');
            const bodyFont=matches(document.body), headingFont=headings.length>0&&headings.every(matches), controlFont=controls.every(matches);
            const fit=document.documentElement.scrollWidth<=innerWidth+2;
            if(route==='/'){
              const host=document.createElement('div');host.id='font-audit-probes';host.style.cssText='position:fixed;top:0;left:0;pointer-events:none;opacity:0.01;z-index:-1;font-size:24px;font-weight:600';
              const rows=[['latin','VocabMaster Professional'],['vi','Tiếng Việt: học từ vựng, Nguyễn, Đặng'],['ipa','/θ ð ʃ ʒ ŋ ɪ ɛ æ ə ʊ ɜː ʧ ʤ/'],['zh','词汇学习 中文练习'],['ko','한국어 어휘 학습']];
              for(const [id,value] of rows){const span=document.createElement('div');span.id='font-audit-'+id;span.textContent=value;if(id==='ipa')span.style.fontFamily='var(--app-font-ipa)';host.append(span)}
              document.body.append(host);
              await Promise.all([...host.children].map(el=>document.fonts.load('600 24px '+family(el),el.textContent)));
              await document.fonts.ready;
              await new Promise(requestAnimationFrame);
            }
            return {bodyFont,headingFont,controlFont,faceLoaded,firstParty,fit,headingCount:headings.length,controlCount:controls.length,initialFontFiles:fonts.length};
          })()`,45000);
          if(auditStorage) await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:auditStorage.identifier}).catch(()=>{});
          let glyphs=true, glyphReport;
          if(route==='/'&&!result.exception){
            glyphReport={};
            const doc=(await send('DOM.getDocument')).root.nodeId;
            for(const [id,name] of [['latin','Plus Jakarta Sans'],['vi','Plus Jakarta Sans'],['ipa','Noto Sans'],['zh','Noto Sans SC'],['ko','Noto Sans KR']]){
              const nodeId=(await send('DOM.querySelector',{nodeId:doc,selector:'#font-audit-'+id})).nodeId;
              const fonts=nodeId?(await send('CSS.getPlatformFontsForNode',{nodeId})).fonts:[];
              const ok=fonts.some(f=>f.isCustomFont&&f.familyName.includes(name)&&f.glyphCount>0)&&fonts.every(f=>f.isCustomFont);
              glyphReport[id]={ok,fonts:fonts.map(f=>({family:f.familyName,custom:f.isCustomFont,glyphs:f.glyphCount}))};
              glyphs&&=ok;
            }
            await evaluate("document.querySelector('#font-audit-probes')?.remove()");
            console.log('GLYPHS '+JSON.stringify(glyphReport));
          }
          const pass=!!result&&!result.exception&&['bodyFont','headingFont','controlFont','faceLoaded','firstParty','fit'].every(k=>result[k]===true)&&glyphs;
          if(!pass)console.log('FONT FAIL '+JSON.stringify({theme,width,route,...result,glyphs,pass}));
          scenarioResults.push({theme,width,route,scenario:'typography',...result,glyphs,activated:pass,visiblePanel:pass});
          continue;
        }
        if (heroContrastAudit) {
          // Ensure the first navigation has the seeded account and locale, even
          // when the initial browser document is still hydrating.
          await pause(1800);
          if(auditStorage) await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:auditStorage.identifier}).catch(()=>{});
          const result = await evaluate(`(async()=>{
            const q=s=>document.querySelector(s);
            const pause=ms=>new Promise(r=>setTimeout(r,ms));
            const wait=async(f,name)=>{for(let i=0;i<300;i++){const v=f();if(v)return v;await pause(50)}throw Error('Home hero: '+name)};
            const copy=await wait(()=>q('[data-home-hero-copy]'),'hero');
            const pinia=await wait(()=>q('#app')?.__vue_app__?.config.globalProperties.$pinia,'pinia');
            const {useAuthStore}=await import('/src/stores/auth.store.ts');
            const auth=useAuthStore(pinia);
            auth.setAuth({id:'audit-user',fullName:'Mobile Audit',email:'audit@example.invalid',totalWords:12,totalScore:100,normalPatternEnabled:true,seasonalThemesEnabled:false,theme:'${theme}'},'mobile-audit-only');
            await wait(()=>q('.normal-theme-backdrop'),'pattern');
            const title=copy.querySelector('h1'), brand=copy.querySelector('[data-home-hero-brand]'), subtitle=copy.querySelector('[data-home-hero-subtitle]');
            const read=(el,prop)=>getComputedStyle(el).getPropertyValue(prop);
            const expected=()=>{const el=document.createElement('span');copy.append(el);el.style.color='var(--normal-ink)';const v=read(el,'color');el.remove();return v};
            const ink=expected();
            const colorCorrect=[title,brand,subtitle].every(el=>read(el,'color')===ink);
            const solidBrand=read(brand,'background-image')==='none'&&read(brand,'-webkit-text-fill-color')===ink;
            const shadow=read(title,'text-shadow')!=='none'&&read(subtitle,'text-shadow')!=='none';
            const readableWeight=Number(read(subtitle,'font-weight'))>=500;
            const art=q('.normal-theme-backdrop');
            const artBefore=read(art,'background-image');
            const patternVisible=artBefore.includes('flow-')&&read(art,'display')!=='none';
            const initial=title.textContent;
            await wait(()=>title.textContent!==initial,'typing still running');
            const typing=true;
            await wait(()=>brand.textContent.includes('VocabMaster'),'full brand');
            const caret=q('[data-seasonal-typing-caret]');
            const caretCorrect=caret&&read(caret,'background-color')===ink;
            const fit=title.scrollWidth<=title.clientWidth+2&&subtitle.scrollWidth<=subtitle.clientWidth+2;
            const noBlur=read(copy,'backdrop-filter')==='none';
            auth.updateUser({normalPatternEnabled:false});
            await wait(()=>!q('.normal-theme-backdrop'),'pattern off');
            const off=read(title,'text-shadow')==='none'&&read(subtitle,'text-shadow')==='none'&&read(brand,'background-image')!=='none';
            auth.updateUser({normalPatternEnabled:true});
            await wait(()=>q('.normal-theme-backdrop'),'pattern on');
            const restored=read(title,'text-shadow')!=='none'&&read(q('.normal-theme-backdrop'),'background-image')===artBefore;
            localStorage.setItem('vocabmaster.seasonal-preview','christmas');
            window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:'christmas'}));
            await wait(()=>document.body.dataset.seasonalEvent==='christmas','seasonal preview');
            const isolated=!q('.normal-theme-backdrop')&&!document.body.hasAttribute('data-normal-theme')&&read(brand,'background-image')!=='none';
            localStorage.removeItem('vocabmaster.seasonal-preview');
            window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:null}));
            await wait(()=>q('.normal-theme-backdrop')&&read(title,'text-shadow')!=='none','normal restored');
            return {colorCorrect,solidBrand,shadow,readableWeight,patternVisible,typing,caretCorrect,fit,noBlur,off,restored,isolated};
          })()`,45000);
          console.log('HOME HERO '+JSON.stringify({theme,width,...result}));
          scenarioResults.push({theme,width,route,scenario:'home-hero-contrast',...result,activated:Object.values(result).every(v=>v===true),visiblePanel:true});
          continue;
        }
        if (vocabularySearchFocusAudit) {
          const result = await evaluate(`(async () => {
            const wait = async (predicate, label) => {
              for (let i=0; i<350; i++) {
                const value=predicate();
                if(value)return value;
                await new Promise(resolve=>setTimeout(resolve,45));
              }
              throw new Error('Search focus: '+label+' ('+location.pathname+' '+(document.querySelector('h1')?.textContent||'')+')');
            };
            const wrapper=await wait(()=>document.querySelector('[data-vocabulary-search]'),'search ready');
            const input=wrapper.querySelector('input');
            const icon=wrapper.querySelector('.search-icon');
            const probe=document.createElement('span');
            probe.setAttribute('aria-hidden','true');
            probe.style.display='none';
            wrapper.appendChild(probe);
            const ink=()=>getComputedStyle(icon).color;
            const shadow=element=>getComputedStyle(element).boxShadow;
            const observeEvent=async event=>{
              if(event) localStorage.setItem('vocabmaster.seasonal-preview',event);
              else localStorage.removeItem('vocabmaster.seasonal-preview');
              window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:event}));
              await wait(()=>event?document.body.dataset.seasonalEvent===event:!document.body.dataset.seasonalEvent,'apply event '+event);
            };
            const colors={};
            try {
              await observeEvent(null);
              input.focus({preventScroll:true});
              await wait(()=>ink()==='rgb(99, 102, 241)','ordinary focus remains unchanged');
              for(const event of ['newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','halloween','teachersDay','christmas']) {
                await observeEvent(event);
                probe.style.color='var(--seasonal-ink,var(--seasonal-accent))';
                probe.style.boxShadow='0 0 0 4px color-mix(in srgb,var(--seasonal-accent) var(--search-focus-ring-strength),transparent), 0 4px 12px color-mix(in srgb,var(--seasonal-accent) var(--search-focus-shadow-strength),transparent)';
                input.focus({preventScroll:true});
                await wait(()=>ink()===getComputedStyle(probe).color && shadow(input)===shadow(probe) && shadow(probe)!=='none','matching icon and halo for '+event);
                colors[event]=ink();
              }
              input.blur();
              await wait(()=>ink()==='rgb(156, 163, 175)','unfocused icon stays neutral');
              return {focusPalettes:Object.keys(colors).length,distinctColors:new Set(Object.values(colors)).size,ordinary:true,neutralOnBlur:true,christmas:colors.christmas};
            } finally {probe.remove();}
          })()`,36000);
          console.log('VOCABULARY_SEARCH_FOCUS '+width+' '+theme+' '+JSON.stringify(result));
          if(result?.focusPalettes!==11||result.distinctColors<4||!result.ordinary||!result.neutralOnBlur)throw new Error('Vocabulary search focus audit failed: '+JSON.stringify(result));
          scenarioResults.push({theme,width,route,scenario:'vocabulary-search-focus',activated:true,visiblePanel:true,...result});
          continue;
        }

        if (diagramScrollAudit) {
          const result = await evaluate(`(async () => {
            const q = (selector, scope = document) => scope.querySelector(selector);
            const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
            const wait = async (find, label) => {
              for (let i = 0; i < 240; i++) { const value = find(); if (value) return value; await pause(40); }
              throw new Error('Diagram scroll: ' + label + ' (' + (q('h1')?.textContent ?? location.pathname) + ')');
            };
            const pinia = await wait(() => q('#app')?.__vue_app__?.config.globalProperties.$pinia, 'app did not mount');
            const { useAuthStore } = await import('/src/stores/auth.store.ts');
            useAuthStore(pinia).setAuth({id:'audit-user', fullName:'Mobile Audit', email:'audit@example.invalid',
              vocabularyLayout:'tree', vocabularyTreeDiagram:true, totalWords:23}, 'mobile-audit-only');
            const root = await wait(() => {
              const node = q('[data-vocabulary-tree][data-diagram]');
              return node?.clientWidth && node;
            }, 'diagram did not load');
            const desktop = innerWidth >= 1024;
            const christmas = ${theme === 'dark'};
            if (christmas) {
              localStorage.setItem('vocabmaster.seasonal-preview','christmas');
              window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:'christmas'}));
              await wait(() => q('.seasonal-frame-bottom')?.getBoundingClientRect().height > 0, 'Christmas frame did not load');
            }
            if (!root.querySelector('.tree-count') || ![...root.querySelectorAll('.tree-count')].some(el => el.textContent.trim() === '18')) {
              q('.tree-picker button', root).click();
              const category = await wait(() => q('[data-mode="category"]')?.closest('[role=option]'), 'category grouping did not load');
              category.click();
            }
            const branch = await wait(() => [...root.querySelectorAll('.tree-branch')].find(node => node.querySelector('.tree-count')?.textContent.trim() === '18'), 'long branch is missing');
            const button = q('.tree-disclosure', branch), parent = q('.tree-node', branch), children = q('.tree-children', branch);
            if (desktop) await wait(() => root.clientWidth >= 864, 'desktop diagram has not settled');
            const headerBottom = () => Math.max(q('header.seasonal-header').getBoundingClientRect().bottom, q('.seasonal-frame-top')?.getBoundingClientRect().bottom ?? 0);
            const frameTop = () => Math.min(innerHeight, q('.seasonal-frame-bottom')?.getBoundingClientRect().top ?? innerHeight);
            const expanded = () => button.getAttribute('aria-expanded') === 'true';
            const headings = [...root.querySelectorAll('.tree-roots > .tree-branch > .tree-node')];
            const index = headings.indexOf(parent);
            const columns = getComputedStyle(q('.tree-roots',root)).gridTemplateColumns.split(' ').length;
            const fixedNodes = [q('.tree-toolbar',root), ...headings.slice(0, Math.ceil((index+1)/columns)*columns)];
            const layoutY = node => {
              let top = 0;
              for (let el = node; el && el !== root; el = el.offsetParent) top += el.offsetTop;
              return top;
            };
            const position = y => window.scrollTo({top: scrollY + parent.getBoundingClientRect().top - y, behavior:'instant'});
            const startsClosed = !root.querySelector('.tree-disclosure[aria-expanded="true"]') && children.inert && getComputedStyle(children).display === 'none';
            const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
            const motions = [];
            const originalAnimate = children.animate;
            children.animate = function(frames, timing) {
              motions.push({frames,timing});
              return originalAnimate.call(this, frames, timing);
            };
            if (expanded()) button.click();
            await pause(480);
            position(frameTop() - 74);
            await pause(550);
            const actualScroll = window.scrollTo;
            const scrolls = [];
            window.scrollTo = (...args) => {
              const call = {...args[0], headingTop:parent.getBoundingClientRect().top};
              const value = actualScroll.apply(window, args);
              if (call.behavior === 'instant') call.headingAfter = parent.getBoundingClientRect().top;
              scrolls.push(call);
              return value;
            };
            const beforeOpen = scrollY;
            const initialHeadingTop = layoutY(parent);
            const plot = q('.tree-plot',root);
            const foldedHeight = plot.offsetHeight;
            const offsets = fixedNodes.map(layoutY);
            const trunk = await wait(() => q('.diagram-art > .tree-wood[d^="M "]',root), 'trunk has not rendered');
            const trunkPath = trunk.getAttribute('d');
            const sampleCrown = () => [0, 12, 24, 36].map(distance => {
              const point = trunk.getPointAtLength(distance);
              return [point.x, point.y];
            });
            const crown = sampleCrown();
            const sameCrown = () => sampleCrown().every(([x,y],i) => Math.hypot(x-crown[i][0], y-crown[i][1]) < .1);
            motions.length = 0;
            button.click();
            await wait(expanded, 'did not open');
            await pause(620);
            const box = () => parent.getBoundingClientRect();
            const fits = (top,bottom) => top >= headerBottom() + 18 && bottom <= frameTop() - 18;
            const clearance = Number((frameTop() - box().bottom).toFixed(1));
            const headingAnchored = !desktop || layoutY(parent) === initialHeadingTop;
            const opened = !scrolls.length && (!desktop || Math.abs(scrollY - beforeOpen) <= 1) &&
              !children.inert && getComputedStyle(children).visibility === 'visible';
            await wait(() => root.querySelectorAll('.diagram-art .tree-twig').length === 5, 'only the opened branch has five drawn twigs');
            const growsOnlyOnOpen = plot.offsetHeight > foldedHeight && trunk.getAttribute('d') !== trunkPath;
            const stableWhileOpen = sameCrown();
            const upperLayoutStable = offsets.every((top,i) => top === layoutY(fixedNodes[i]));
            const visibleWords = children.querySelectorAll('.tree-leaf').length;
            const detailStable = async () => {
              const calls = scrolls.length;
              q('.tree-leaf',children).click();
              const reader = await wait(() => q('[data-tree-inspector]'), 'reader did not open');
              const arrow = q('.reader-pager .vocab-pager > button:last-child',reader);
              if (!arrow || arrow.disabled) throw new Error('Shared reader pagination is missing');
              arrow.click(); await pause(150);
              q('.reader-close',reader).click(); await pause(150);
              return scrolls.length === calls;
            };
            const readerDidNotRequestPageScroll = await detailStable();
            position(headerBottom() + 8); await pause(120);
            scrolls.length = 0;
            const beforeClose = scrollY;
            button.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft', bubbles:true, cancelable:true}));
            await wait(() => !expanded(), 'did not close from keyboard');
            await pause(620);
            const closed = desktop ? Math.abs(scrollY - beforeClose) > 5 && fits(box().top, box().bottom) : scrolls.length === 0;
            const validFade = motion => motion.frames.length === 2 && motion.frames.every(frame =>
              typeof frame.opacity === 'number' && typeof frame.clipPath === 'string' &&
              Object.keys(frame).every(key => key === 'opacity' || key === 'clipPath'));
            const motionPass = reducedMotion ? motions.length === 0 : motions.length === 2 &&
              motions.every(validFade) && motions[0].frames[0].opacity < motions[0].frames[1].opacity &&
              motions[1].frames[0].opacity > motions[1].frames[1].opacity;
            const trunkStable = stableWhileOpen && sameCrown();
            await wait(() => !root.querySelector('.diagram-art .tree-twig'), 'closed branches leave no drawn twigs');
            const cleanAfterClose = getComputedStyle(children).display === 'none' && children.inert &&
              plot.offsetHeight === foldedHeight && !children.getAnimations().length;
            delete children.animate;
            window.scrollTo = actualScroll;
            return {desktop, christmas, opened, closed, readerDidNotRequestPageScroll, visibleWords, reducedMotion, motionPass, cleanAfterClose, upperLayoutStable, trunkStable, startsClosed, headingAnchored, growsOnlyOnOpen, clearance: desktop ? clearance : null};
          })()`);
          console.log('DIAGRAM_SCROLL ' + theme + ' ' + width + ' ' + JSON.stringify(result));
          if (!result?.opened || !result.closed || !result.readerDidNotRequestPageScroll || !result.motionPass || !result.cleanAfterClose || !result.upperLayoutStable || !result.trunkStable || !result.startsClosed || !result.headingAnchored || !result.growsOnlyOnOpen || result.visibleWords !== 5) throw new Error('Diagram scroll regression: ' + JSON.stringify({result, errors:errors.slice(-3), warnings:consoleWarnings.slice(-5)}));
          scenarioResults.push({theme,width,route,scenario:'diagram-scroll',activated:true,visiblePanel:true,...result});
          continue;
        }

        if (treeGroupsAudit) {
          const result = await evaluate(`(async () => {
            const q = (s, scope=document) => scope.querySelector(s);
            const qa = (s, scope=document) => [...scope.querySelectorAll(s)];
            const wait = async (predicate,state) => {
              for (let i=0; i<400; i++) {
                const value=predicate();
                if (value) return value;
                await new Promise(resolve=>setTimeout(resolve,45));
              }
              throw new Error('Vocabulary group browsing: ' + state + ' (' + location.pathname + ' ' +
                (q('vite-error-overlay')?.shadowRoot?.textContent?.slice(0,250) ||
                 q('h1')?.textContent || document.body.textContent?.trim().slice(0,120)) + ')');
            };
            const entry = await wait(() => q('[data-vocabulary-layout-toggle] button:last-child:not(:disabled)'), 'tree control');
            if (entry.getAttribute('aria-pressed') !== 'true') entry.click();
            const root = await wait(() => q('[data-vocabulary-tree]')?.getClientRects().length && q('[data-vocabulary-tree]'), 'tree ready');
            const names = () => qa('.tree-roots > .tree-branch .branch-name',root).map(node=>node.textContent.trim());
            const next = () => q('.tree-root-pagination .vocab-pager > button:last-child',root);
            const prev = () => q('.tree-root-pagination .vocab-pager > button:first-child',root);
            const page = () => Number(q('.tree-root-pagination [aria-current="page"]',root)?.textContent.trim());
            const select = q('.tree-picker button',root);
            select.scrollIntoView({block:'center',behavior:'instant'});
            await new Promise(resolve=>setTimeout(resolve,200));
            select.click();
            const category = await wait(() => q('[data-mode="category"]')?.closest('[role=option]'), 'group by category');
            category.click();
            await wait(() => page() === 1 && names().length === 4 && prev().disabled, 'first four groups');
            const pager = q('.tree-root-pagination .vocab-pager--compact',root);
            const groupList = q('.tree-roots',root);
            const numbered = qa('.vocab-pager__pages button',pager);
            const sharedPager = qa(':scope > button',pager).length === 2 && numbered.length === 3 &&
              numbered.every(button => button.getBoundingClientRect().width > 0) &&
              pager.getBoundingClientRect().top >= groupList.getBoundingClientRect().bottom;
            numbered[2].click();
            await wait(() => page() === 3, 'numbered navigation from below the list');
            prev().click();
            await wait(() => page() === 2, 'back after numbered jump');
            prev().click();
            await wait(() => page() === 1, 'return to first page');
            const assertCollapsed = () => {
              if (q('.tree-disclosure[aria-expanded="true"]',root) || q('.tree-leaves:not([hidden]) .tree-leaf',root)) {
                throw new Error('Unopened parent groups must stay collapsed');
              }
            };
            assertCollapsed();
            const seenPages = [names()];
            for (let current = 2; current <= 5; current++) {
              next().click();
              await wait(() => page() === current && names().length === (current === 5 ? 1 : 4), 'groups on page ' + current);
              assertCollapsed();
              seenPages.push(names());
            }
            if (!next().disabled) throw new Error('Last page must disable next group page');
            for (let current = 4; current >= 1; current--) {
              prev().click();
              await wait(() => page() === current, 'back to page ' + current);
            }
            const [firstNames, secondNames] = seenPages;
            if (root.clientWidth >= 864) {
              const lastBranch = qa('.tree-roots > .tree-branch',root).at(-1);
              const lastHeading = q('.tree-disclosure',lastBranch);
              if (lastHeading.getAttribute('aria-expanded') !== 'true') lastHeading.click();
              const lastWord = await wait(() => q('.tree-leaf',lastBranch), 'last word in fourth group');
              lastWord.click();
              await wait(() => q('.reader-location span',root)?.textContent.trim() === firstNames.at(-1), 'reader selects fourth group');
              q('.reader-pager .vocab-pager > button:last-child',root).click();
              await wait(() => page() === 2 && q('.reader-location span',root)?.textContent.trim() === secondNames[0], 'reader follows next group page');
            }
            const finder = q('.tree-root-finder button',root);
            finder.scrollIntoView({block:'center',behavior:'instant'});
            await new Promise(resolve=>setTimeout(resolve,200));
            finder.click();
            const list = await wait(() => document.getElementById(finder.getAttribute('aria-controls')), 'group finder');
            const input = q('input[type=search]',list.closest('[data-seasonal-dropdown]'));
            input.value = 'cau vong';
            input.dispatchEvent(new Event('input',{bubbles:true}));
            const match = await wait(() => {
              const options = qa('[role=option]',list);
              return options.length === 1 && options[0].textContent.includes('Nhóm 17') && options[0];
            }, 'find group with unaccented term');
            match.click();
            const heading = await wait(() => qa('.tree-disclosure',root).find(node=>node.textContent.includes('Nhóm 17') && node.getAttribute('aria-expanded') === 'true'), 'target open');
            await wait(() => document.activeElement === heading, 'focus target group');
            const fork = q('.tree-twisty-fork',heading);
            const tip = q('.tree-twisty-tip',heading);
            const angle = () => {
              const matrix = new DOMMatrix(getComputedStyle(fork).transform);
              return Math.atan2(matrix.b,matrix.a) * 180 / Math.PI;
            };
            const fill = () => Number(getComputedStyle(tip).fillOpacity);
            await wait(() => angle() === 0 && fill() === 1, 'expanded branch icon settles');
            const animated = matchMedia('(prefers-reduced-motion:no-preference)').matches;
            const folder = q('.tree-folder',heading);
            const folderLeft = folder.getBoundingClientRect().left;
            const checkMotion = async (expanded, target) => {
              heading.click();
              await wait(() => heading.getAttribute('aria-expanded') === String(expanded), 'toggle group');
              if (animated) {
                if (!fork.getAnimations().some(a => a.transitionProperty === 'transform')) {
                  throw new Error('Branch fork must transition in both directions');
                }
                await wait(() => angle() > -25 && angle() < -1, 'branch swings through intermediate angles');
              }
              await wait(() => Math.abs(angle() - target) < .01 && fill() === Number(expanded), 'icon settles after toggle');
              if (Math.abs(folder.getBoundingClientRect().left - folderLeft) > 1) throw new Error('Motion must not shift the group header');
            };
            await checkMotion(false,-26);
            await checkMotion(true,0);
            const palettes = new Set();
            for (const event of ['newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','halloween','teachersDay','christmas']) {
              localStorage.setItem('vocabmaster.seasonal-preview',event);
              window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:event}));
              await wait(() => document.body.dataset.seasonalEvent === event, 'palette ' + event);
              const icon = getComputedStyle(q('.tree-twisty',heading));
              const folder = getComputedStyle(q('.tree-folder',heading));
              const node = getComputedStyle(tip);
              if (icon.color !== folder.color || node.fill !== node.stroke) throw new Error('Branch ink does not match the palette: ' + event);
              palettes.add(icon.color + '/' + node.stroke);
            }
            if (palettes.size < 3) throw new Error('Branch colors must vary by event');
            const branchShell = heading.closest('.tree-branch');
            const branchNode = q('.tree-node',branchShell);
            const outer = getComputedStyle(root,'::before');
            const shape = parseFloat(getComputedStyle(branchShell).borderInlineStartWidth) === 0 &&
              getComputedStyle(root).borderInlineStartColor === 'rgba(0, 0, 0, 0)' &&
              parseFloat(outer.borderInlineStartWidth) === 0 && parseFloat(outer.borderInlineEndWidth) === 0 &&
              outer.backgroundImage.startsWith('linear-gradient(') && outer.insetInlineStart === outer.insetInlineEnd &&
              getComputedStyle(branchNode,'::before').borderBlockStartStyle === 'solid' &&
              !!q('.tree-root-junction[aria-hidden="true"]',branchNode);
            if (!shape) throw new Error('Tree frame styles: ' + JSON.stringify({
              rowBorder:getComputedStyle(branchShell).borderInlineStartWidth, frameColor:getComputedStyle(root).borderInlineStartColor,
              frameEdges:[outer.borderInlineStartWidth,outer.borderInlineEndWidth], baseline:outer.backgroundImage,
              elbow:getComputedStyle(branchNode,'::before').borderBlockStartStyle,
              junction:!!q('.tree-root-junction',branchNode)
            }));
            const noOverflow = root.scrollWidth <= root.clientWidth + 2;
            const jumped = page() === 5;
            for (let current = 4; current >= 1; current--) {
              prev().click();
              await wait(() => page() === current, 'return to linked groups on page ' + current);
            }
            const branches = qa('.tree-roots > .tree-branch',root).slice(0,2);
            const nodeContents = branches.map(branch => q('.tree-node-content',branch));
            const revealTargets = [[root,'outer tree frame',true],...nodeContents.map((node,index)=>[node,'group content '+index,false])];
            const frameGap = () => branches[1].getBoundingClientRect().top - branches[0].getBoundingClientRect().top;
            const connectedDistance = frameGap();
            const hasReveal = (element, rises) => element.getAnimations().some(animation => {
              const frames = animation.effect?.getKeyframes() ?? [];
              const moves = frames.some(frame => frame.transform !== undefined ||
                String(frame.translate ?? '').split(' ').some(value => Math.abs(parseFloat(value)) > .1));
              return moves === rises && frames.some(frame => Number(frame.opacity) === 0) &&
                frames.some(frame => Number(frame.opacity) === 1);
            });
            // Give the mocked route enough runway below the last group to take the whole frame out of view.
            const runway = document.createElement('div');
            runway.style.height = (innerHeight + 180) + 'px';
            runway.setAttribute('aria-hidden','true');
            document.body.append(runway);
            try {
              document.activeElement?.blur();
              for (let pass = 0; pass < 2; pass++) {
                window.scrollTo({top:scrollY + root.getBoundingClientRect().bottom + 140,behavior:'instant'});
                for (const [frame,label] of revealTargets) {
                  await wait(() => frame.dataset.scrollReveal === 'outside', label + ' leaves the viewport');
                }
                root.scrollIntoView({block:'start',behavior:'instant'});
                if (animated) {
                  await Promise.all(revealTargets.map(([frame,label,rises]) =>
                    wait(() => frame.dataset.scrollReveal === 'entering' && hasReveal(frame,rises), label + ' uses the expected scroll motion')));
                  if (branches.some(branch => branch.getAnimations().length) || Math.abs(frameGap() - connectedDistance) > 1) {
                    throw new Error('A guide moved independently of the tree while scrolling');
                  }
                }
                for (const [frame,label] of revealTargets) {
                  await wait(() => frame.dataset.scrollReveal === 'visible', label + ' is visible again');
                }
              }
            } finally {
              runway.remove();
            }
            if (q('[data-vocabulary-tree]') !== root) throw new Error('Tree frame must replay without remounting');
            return {distinct: new Set(seenPages.flat()).size === 17, jumped,noOverflow,sharedPager,motion:true,eventPalettes:palettes.size,outerReveal:true,parentReveal:true,openFrame:shape,connectedWhileRevealing:true};
          })()`, 45000);
          console.log('VOCABULARY_TREE_GROUPS ' + width + ' ' + theme + ' ' + JSON.stringify(result));
          if (!result?.distinct || !result.jumped || !result.noOverflow || !result.sharedPager) throw new Error('Vocabulary group browsing failed: ' + JSON.stringify({result,errors:errors.slice(-3)}));
          scenarioResults.push({theme,width,route,scenario:'vocabulary-tree-groups',activated:true,visiblePanel:true,...result});
          if (treeFrameScreenshot && width >= 1024 && theme === 'dark') {
            await evaluate(`(async () => {
              const root=document.querySelector('[data-vocabulary-tree]');
              const prev=()=>root.querySelector('.tree-root-pager button:first-child');
              for(let i=0;i<4;i++){if(!prev()?.disabled)prev()?.click();await new Promise(r=>setTimeout(r,90))}
              for(const button of root.querySelectorAll('.tree-disclosure[aria-expanded="true"]')) button.click();
              root.scrollIntoView({block:'center',behavior:'instant'});
              await new Promise(r=>setTimeout(r,950));
            })()`);
            const rect=await evaluate(`(()=>{const r=document.querySelector('[data-vocabulary-tree]').getBoundingClientRect();return {x:Math.max(0,r.left+scrollX),y:Math.max(0,r.top+scrollY),width:r.width,height:r.height,scale:1}})()`);
            const snap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:rect});
            writeFileSync(resolve(tmpdir(),'vocabulary-tree-frame.png'),Buffer.from(snap.data,'base64'));
          }
          continue;
        }
        if (treeLongAudit) {
          const writesBefore = treePinWrites;
          const result = await evaluate(`(async () => {
            const q = (s, scope = document) => scope.querySelector(s);
            const qa = (s, scope = document) => [...scope.querySelectorAll(s)];
            const wait = async (predicate, state) => {
              for (let i = 0; i < (state === 'tree tab' || state === 'tree' ? 400 : 160); i++) {
                const value = predicate();
                if (value) return value;
                await new Promise(resolve => setTimeout(resolve, 45));
              }
              throw new Error('Long vocabulary branch: ' + state + ' (' + location.pathname + ': ' +
                (document.querySelector('vite-error-overlay')?.shadowRoot?.textContent?.slice(0, 450) ||
                 document.querySelector('h1')?.textContent || document.body.textContent?.trim().slice(0, 180)) + ')');
            };
            const treeTab = await wait(() => q('[data-vocabulary-layout-toggle] button:last-child:not(:disabled)'), 'tree tab');
            if (treeTab.getAttribute('aria-pressed') !== 'true') treeTab.click();
            const root = await wait(() => q('[data-vocabulary-tree]')?.getClientRects().length && q('[data-vocabulary-tree]'), 'tree');
            const trigger = q('.tree-picker button', root);
            trigger.scrollIntoView({block:'center',behavior:'instant'});
            await new Promise(resolve => setTimeout(resolve, 200));
            trigger.click();
            const category = await wait(() => q('[data-mode="category"]')?.closest('[role=option]'), 'category option');
            category.click();
            const branch = await wait(() => qa('.tree-branch', root).find(node => q('.tree-count',node)?.textContent.trim() === '18'), '18-word category');
            const leaves = () => qa('.tree-leaves:not([hidden]) .tree-leaf',branch);
            const pager = () => q('.tree-inline-pager .vocab-pager--compact',branch);
            const prev = () => pager()?.querySelector(':scope > button:first-child');
            const next = () => pager()?.querySelector(':scope > button:last-child');
            const index = () => pager()?.querySelector('[aria-current=page]')?.textContent.trim();
            const headline = q('.tree-disclosure',branch);
            if (headline.getAttribute('aria-expanded') !== 'false' || leaves().length) throw new Error('Branch opened without an explicit action');
            if (${treeFoldAudit}) {
              const panel = q('.tree-children',branch);
              const scroll = () => headline.scrollIntoView({block:'center',behavior:'instant'});
              localStorage.setItem('vocabmaster.seasonal-preview','christmas');
              window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:'christmas'}));
              await wait(()=>document.body.dataset.seasonalEvent==='christmas','Christmas preview');
              scroll();
              await wait(()=>root.dataset.scrollReveal==='visible'&&q('.tree-node-content',branch)?.dataset.scrollReveal==='visible','scroll reveal is settled');
              headline.dispatchEvent(new PointerEvent('pointerenter'));
              await wait(()=>panel.dataset.treeWarm==='true'&&qa('.tree-leaf',panel).length===5,'closed branch warms without opening');
              if (!panel.inert || panel.getClientRects().length || leaves().length) throw new Error('Warming exposed a closed group');
              const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
              const sample=async opening=>{
                let last=await tick(), gap=0, armed=false, animated=false, layoutChanges=0;
                const flow=()=>panel.classList.contains('tree-children--floating')?0:panel.offsetHeight;
                let lastFlow=flow();
                const start=performance.now(), heights=[];
                headline.click();
                while(performance.now()-start<2000){
                  const now=await tick();
                  const parts=getComputedStyle(panel).clipPath.match(/[0-9.]+(?:px|%)/g)||[];
                  const bottom=parts[2]||'0px';
                  const box=panel.getBoundingClientRect().height;
                  const cut=bottom.endsWith('%')?box*parseFloat(bottom)/100:parseFloat(bottom);
                  const height=Math.max(0,box-cut);
                  const full=flow();
                  if(full!==lastFlow)layoutChanges++;
                  lastFlow=full;
                  heights.push(height);
                  gap=Math.max(gap,now-last);
                  last=now;
                  if(panel.hasAttribute('data-tree-disclosure-motion'))armed=true;
                  if(panel.getAnimations().some(animation=>animation.effect?.getKeyframes().some(frame=>frame.clipPath!==undefined)))animated=true;
                  if(now-start>=350 && armed && !panel.hasAttribute('data-tree-disclosure-motion')) break;
                }
                const max=Math.max(...heights);
                return {gap:Math.round(gap),armed,animated,layoutChanges,intermediate:heights.some(height=>height>3&&height<max-3),
                  final:Math.round(heights.at(-1)),direction:opening?'open':'close'};
              };
              const opening=await sample(true);
              await wait(()=>leaves().length===5&&index()==='1','first group still paginates');
              if (!opening.armed || !opening.animated || !opening.intermediate || opening.final<=0 || opening.layoutChanges!==1) throw new Error('Opening skipped the intermediate height: '+JSON.stringify(opening));
              if (root.dataset.split==='true') {
                await wait(()=>q('[data-tree-detail] .tree-record',root),'automatic detail appears after the fold');
              }
              const closing=await sample(false);
              await wait(()=>!leaves().length&&panel.inert,'closed group hides and disables its words');
              if (!closing.armed || !closing.animated || !closing.intermediate || closing.final!==0 || closing.layoutChanges!==1) throw new Error('Closing skipped the intermediate height: '+JSON.stringify(closing));
              const warmOpening=await sample(true);
              const warmClosing=await sample(false);
              if(warmOpening.layoutChanges!==1||warmClosing.layoutChanges!==1)throw new Error('Repeat toggle resized the branch repeatedly');
              headline.click();
              await new Promise(resolve=>setTimeout(resolve,80));
              headline.click();
              await wait(()=>!leaves().length&&!panel.hasAttribute('data-tree-disclosure-motion'),'rapid reversal cleans up');
              localStorage.removeItem('vocabmaster.seasonal-preview');
              return {opening,closing,warmOpening,warmClosing,reversed:true};
            }
            headline.click();
            await wait(() => leaves().length === 5 && index() === '1', 'first five words');
            if (${treeInnerPagerAudit}) {
              const buttons=qa(':scope > button',pager());
              const numbered=qa('.vocab-pager__pages button',pager());
              const footer=q('.tree-branch-pagination',branch);
              if(buttons.length!==2||numbered.map(button=>button.textContent.trim()).join(',')!=='1,2,3'||
                 footer.children.length!==1||footer.firstElementChild!==pager().parentElement||
                 getComputedStyle(footer).borderTopWidth!=='0px'||!prev().disabled) {
                throw new Error('Inner branch must show only the shared numbered pager with previous/next');
              }
              numbered[1].click();
              await wait(()=>index()==='2'&&leaves().length===5,'second page shows five words');
              next().click();
              await wait(()=>index()==='3'&&leaves().length===5,'third page shows five words');
              next().click();
              await wait(()=>index()==='4'&&leaves().length===3&&next().disabled,'last page shows the remaining three words');
              const finalNumbers=qa('.vocab-pager__pages button',pager());
              if(finalNumbers.map(button=>button.textContent.trim()).join(',')!=='2,3,4') throw new Error('Shared page buttons follow the last page');
              finalNumbers[0].click();
              await wait(()=>index()==='2'&&leaves().length===5,'numbered button returns to page two');
              const bounds=footer.getBoundingClientRect();
              const controls=pager().getBoundingClientRect();
              const fit=controls.left>=bounds.left-.5&&controls.right<=bounds.right+.5&&root.scrollWidth<=root.clientWidth+2;
              prev().click();
              await wait(()=>index()==='1'&&leaves().length===5,'return to the first five');
              const outline=q('.tree-outline',root);
              const style=getComputedStyle(outline);
              const wide=root.dataset.split==='true';
              if(wide&&(style.overflowY!=='auto'||style.scrollbarWidth!=='none')) throw new Error('The left outline must scroll without painting a scrollbar');
              if(!wide&&style.overflowY!=='visible') throw new Error('Narrow tree should still scroll with the page');
              let cardHeight=0;
              const card=()=>q('.tree-reader .tree-record',root);
              if(wide){
                leaves()[0].click();
                await wait(()=>card()&&!q('[data-tree-disclosure-motion]',root),'word detail ready');
                cardHeight=card().offsetHeight;
              }
              q('[data-tree-toggle-all]',root).click();
              await wait(()=>qa('.tree-branch[data-open="true"]',root).length===4&&!q('[data-tree-disclosure-motion]',root),'all four groups open');
              if(wide && Math.abs(card().offsetHeight-cardHeight)>2) throw new Error('Opening all groups stretched the word detail card');
              const last=qa('.tree-leaves:not([hidden]) .tree-leaf',outline).at(-1);
              if(wide){
                const pageY=window.scrollY;
                outline.scrollTo({top:outline.scrollHeight,behavior:'instant'});
                await wait(()=>outline.scrollTop>0&&last.getBoundingClientRect().bottom<=outline.getBoundingClientRect().bottom+1,'the last child is reachable inside the outline');
                if(Math.abs(window.scrollY-pageY)>1) throw new Error('Scrolling inside the left pane must not move the page');
              }else{
                last.scrollIntoView({block:'center',behavior:'instant'});
                await wait(()=>last.getBoundingClientRect().top>=0&&last.getBoundingClientRect().bottom<=innerHeight&&outline.scrollTop===0,'last child is reachable with page scroll');
              }
              return {numberedWithoutRange:true,fit,selectedPage:index(),scrollVerified:true,hiddenScrollbar:wide?style.scrollbarWidth==='none':null};
            }
            if (${treePinAudit}) {
              const leafName = leaf => q('.leaf-word',leaf)?.textContent.trim();
              const title = 'Word from group 10';
              const pinButton = () => qa('[data-tree-detail] button',root).find(button=>button.textContent.includes(String.fromCodePoint(0x1f4cc)));
              const showing = () => q('.leaf-row[data-active="true"] .leaf-word',branch)?.textContent.trim() === title && !!pinButton();
              if(leafName(leaves()[0])!=='Word from group 2')throw new Error('Existing pin must be first before the test');
              next().click();
              await wait(() => index()==='2' && leaves().some(leaf=>leafName(leaf)===title), 'target on the second page');
              leaves().find(leaf=>leafName(leaf)===title).click();
              await wait(showing,'open target card');
              pinButton().click();
              await wait(() => index()==='1' && leafName(leaves()[0])===title &&
                leafName(leaves()[1])==='Word from group 2' && !!q('.leaf-pin',leaves()[0]) && showing(), 'new pin moves above older pin and stays open');
              pinButton().click();
              await wait(() => index()==='2' && leaves().some(leaf=>leafName(leaf)===title && !q('.leaf-pin',leaf)) &&
                showing(), 'unpin restores position and keeps the same word open');
              prev().click();
              await wait(() => index()==='1' && leafName(leaves()[0])==='Word from group 2','former pin is no longer first');
              return {pinnedImmediately:true,unpinnedImmediately:true,keptSameTree:q('[data-vocabulary-tree]')===root};
            }
            const isWide = root.dataset.split === 'true';
            const firstIds = leaves().map(el=>el.textContent.trim());
            const branchCheck = q('.tree-check',branch);
            const branchMark = q('.tree-tick-mark',branch);
            const branchDash = q('.tree-tick-dash',branch);
            const hasMark = el => getComputedStyle(el).display !== 'none';
            const leafCheck = q('.tree-item input',branch);
            if (hasMark(branchMark) || hasMark(branchDash)) throw new Error('Unchecked branch must show no mark');
            leafCheck.click();
            await wait(() => branchCheck.indeterminate && hasMark(branchDash) && !hasMark(branchMark), 'partial selection with dash');
            if (!hasMark(q('.tree-tick-mark', leafCheck.parentElement))) throw new Error('Selected word must show a checkmark');
            branchCheck.click();
            await wait(() => branchCheck.checked && !branchCheck.indeterminate && hasMark(branchMark) && !hasMark(branchDash) &&
              qa('.tree-item input',branch).every(input => input.checked), 'select whole branch');
            next().click();
            await wait(() => index() === '2' && leaves().length === 5, 'second page');
            const secondIds = leaves().map(el=>el.textContent.trim());
            const selectedAcross = qa('.tree-item input',branch).every(input => input.checked);
            const glyph = q('.tree-twisty svg',headline);
            const tip = q('.tree-twisty-tip',glyph);
            const filledTip = () => Number(getComputedStyle(tip).fillOpacity) === 1;
            await wait(() => qa('circle',glyph).length === 3 && filledTip(), 'open group has a three-node branch glyph with a filled tip');
            headline.click();
            await wait(() => leaves().length === 0 && Number(getComputedStyle(tip).fillOpacity) === 0, 'closed branch glyph has an outlined tip');
            headline.click();
            await wait(() => index() === '2' && leaves().length === 5 && filledTip(), 'reopen remembers page');
            next().click();
            await wait(() => index() === '3' && leaves().length === 5, 'third five words');
            const thirdIds = leaves().map(el=>el.textContent.trim());
            next().click();
            await wait(() => index() === '4' && leaves().length === 3 && next().disabled, 'last three words');
            const lastIds = leaves().map(el=>el.textContent.trim());
            const overflow = root.scrollWidth > root.clientWidth + 2;
            prev().click();
            await wait(() => index() === '3', 'back to third page');
            prev().click();
            await wait(() => index() === '2', 'back to second page');
            prev().click();
            await wait(() => index() === '1' && leaves().length === 5 && prev().disabled, 'back to first five');
            let readerSync = true;
            if (isWide) {
              leaves().at(-1).click();
              const activeText = () => q('.leaf-row[data-active="true"] .tree-leaf',branch)?.textContent.trim();
              await wait(() => activeText() === firstIds.at(-1), 'last word in first page');
              q('.reader-pager .vocab-pager > button:last-child',root).click();
              await wait(() => index() === '2' && activeText() === secondIds[0], 'reader advances branch page');
            }
            readerSync = readerSync && (!isWide || index() === '2');
            const finder = q('.tree-branch-finder button',branch);
            await wait(() => finder?.getClientRects().length, 'branch finder');
            const bounds = finder.getBoundingClientRect();
            const surface = q('.tree-find-surface',finder).getBoundingClientRect();
            const frame = branch.getBoundingClientRect();
            const outline = q('.tree-outline',root).getBoundingClientRect();
            const insetMeasurements = [frame.left - outline.left, bounds.width, surface.left - bounds.left, bounds.right - surface.right, frame.right - surface.right];
            const sharedTarget = parseFloat(getComputedStyle(document.documentElement).fontSize) * 2.5;
            const hoverInsets = insetMeasurements.every((gap,index) => gap >= [15,sharedTarget - 1,3,3,12][index]);
            const openFinder = async () => {
              finder.scrollIntoView({block:'center',behavior:'instant'});
              await new Promise(resolve => setTimeout(resolve, 200));
              finder.click();
              return wait(() => document.getElementById(finder.getAttribute('aria-controls')), 'finder list');
            };
            let paintedInset = false;
            let colors;
            const find = async query => {
              const list = await openFinder();
              const surfaceColor = getComputedStyle(q('.tree-find-surface',finder)).backgroundColor;
              const triggerColor = getComputedStyle(finder).backgroundColor;
              colors = [surfaceColor,triggerColor];
              paintedInset = paintedInset || (surfaceColor !== 'rgba(0, 0, 0, 0)' && triggerColor === 'rgba(0, 0, 0, 0)');
              const input = q('input[type=search]',list.closest('[data-seasonal-dropdown]'));
              input.value = query;
              input.dispatchEvent(new Event('input',{bubbles:true}));
              const match = await wait(() => {
                const options = qa('[role=option]',list);
                return options.length === 1 && options[0].textContent.includes('Word from group 18') && options[0];
              }, 'find via ' + query);
              match.click();
              await wait(() => index() === '4' && q('.leaf-row[data-active="true"] .tree-leaf',branch)?.textContent.includes('Word from group 18'),'jump opens exact word');
            };
            await find('tiep tuc dac biet');
            prev().click();
            await wait(() => index() === '3', 'go away from opened word');
            const resumeList = await openFinder();
            const resume = await wait(() => {
              const firstOption = q('[role=option]',resumeList);
              return firstOption?.textContent.includes('Word from group 18') && firstOption;
            }, 'resume is first in finder');
            const footer = q('.tree-branch-pagination',branch).getBoundingClientRect();
            const leafList = q('.tree-leaves',branch).getBoundingClientRect();
            const compact = footer.height <= 42 && footer.top >= leafList.bottom - 1 &&
              finder.closest('.tree-node') && !q('.tree-branch-tools',branch);
            resume.click();
            await wait(() => index() === '4' && q('.leaf-row[data-active="true"] .tree-leaf',branch)?.textContent.includes('Word from group 18'), 'resume exact word');
            prev().click();
            await wait(() => index() === '3', 'go away before synonym lookup');
            await find('rare jump synonym');
            const finderFit = root.scrollWidth <= root.clientWidth + 2;
            let repeatedReveal = null;
            if (${treeRevealAudit}) {
              prev().click();
              await wait(() => index() === '3', 'third page before scroll audit');
              prev().click();
              await wait(() => index() === '2', 'second page before scroll audit');
              prev().click();
              await wait(() => index() === '1', 'five words before scroll audit');
              const outline = q('.tree-outline',root);
              const leaf = q('.tree-item:last-child .leaf-row',branch);
              document.activeElement?.blur();
              const rewind = () => {
                outline.scrollTo({top:0,behavior:'instant'});
                window.scrollTo({top:0,behavior:'instant'});
              };
              for (let repeat = 0; repeat < 2; repeat++) {
                rewind();
                await wait(() => leaf.dataset.scrollReveal === 'outside', 'word outside viewport');
                leaf.scrollIntoView({block:'center',behavior:'instant'});
                await wait(() => leaf.dataset.scrollReveal === 'entering', 'word animates during scroll');
                await wait(() => leaf.dataset.scrollReveal === 'visible', 'word animation settles');
              }
              repeatedReveal = leaf === q('.tree-item:last-child .leaf-row',branch) &&
                !!q('.tree-node-content',branch)?.dataset.scrollReveal && !!q('.tree-toolbar',root).dataset.scrollReveal;
            }
            const distinct = new Set([...firstIds,...secondIds,...thirdIds,...lastIds]).size === 18;
            return {selectedAcross,distinct,readerSync,findAndResume:true,compact:!!compact,hoverInsets: hoverInsets && paintedInset,repeatedReveal,...(!hoverInsets || !paintedInset ? {insetMeasurements,colors} : {}),fit:!overflow && finderFit};
          })()`, 42000);
          if (treeInnerPagerAudit) {
            if (result.hiddenScrollbar === true) {
              const point = await evaluate(`(() => {
                const outline=document.querySelector('.tree-outline');
                const workspace=outline.closest('.tree-workspace');
                const spacer=document.createElement('div');
                spacer.id='tree-wheel-audit-runway';
                spacer.style.height='110vh';
                workspace.closest('[data-vocabulary-tree]').after(spacer);
                outline.scrollIntoView({block:'center',behavior:'instant'});
                outline.scrollTop=0;
                const box=outline.getBoundingClientRect(), right=workspace.getBoundingClientRect();
                const header=document.querySelector('header');
                const y=Math.round(Math.max(box.top+35,(header?.getBoundingClientRect().bottom??0)+20));
                const x=Math.round(box.left+box.width/2);
                return {x,y,outsideX:Math.min(innerWidth-24,Math.round((right.right+box.right)/2)),
                  target:outline.contains(document.elementFromPoint(x,y)),room:outline.scrollHeight-outline.clientHeight};
              })()`);
              const position = () => evaluate(`(() => {
                const pane=document.querySelector('.tree-outline');
                return {page:window.scrollY,pane:pane.scrollTop};
              })()`);
              const wheel = async (deltaY, x=point.x) => {
                await send('Input.dispatchMouseEvent',{type:'mouseWheel',x,y:point.y,deltaX:0,deltaY});
                await new Promise(resolve=>setTimeout(resolve,240));
                return position();
              };
              try {
                if(!point.target||point.room<60) throw new Error('Cannot exercise a real wheel over the scrollable tree outline');
                const before=await position();
                const inside=await wheel(75);
                if(inside.pane<=before.pane+10||Math.abs(inside.page-before.page)>2) throw new Error('Wheel inside the outline must move only the left list');
                await evaluate("(() => { const pane=document.querySelector('.tree-outline'); pane.scrollTop=pane.scrollHeight; })()");
                const bottom=await position();
                const pastBottom=await wheel(480);
                if(Math.abs(pastBottom.page-bottom.page)>2||Math.abs(pastBottom.pane-bottom.pane)>2) throw new Error('Wheel chained to the page at the bottom of the outline');
                await evaluate("(() => { document.querySelector('.tree-outline').scrollTop=0; })()");
                const top=await position();
                if(top.page<40) throw new Error('Not enough room to test upward page chaining');
                const pastTop=await wheel(-480);
                if(Math.abs(pastTop.page-top.page)>2||pastTop.pane>2) throw new Error('Wheel chained to the page at the top of the outline');
                const outside=await wheel(170,point.outsideX);
                if(outside.page<=top.page+10) throw new Error('Scrolling outside the outline should still move the page');
                result.wheelContainedAtBothEdges=true;
              } finally {
                await evaluate("document.getElementById('tree-wheel-audit-runway')?.remove()");
              }
            }
            console.log('VOCABULARY_TREE_INNER_PAGER ' + width + ' ' + theme + ' ' + JSON.stringify(result));
            if (!result?.numberedWithoutRange || !result.scrollVerified || !result.fit || result.selectedPage!=='1') throw new Error('Tree inner pagination audit failed: ' + JSON.stringify(result));
            scenarioResults.push({theme,width,route,scenario:'vocabulary-tree-inner-pager',activated:true,visiblePanel:true,...result});
            continue;
          }
          if (treeFoldAudit) {
            console.log('VOCABULARY_TREE_FOLD ' + width + ' ' + theme + ' ' + JSON.stringify(result));
            if (!result?.reversed) throw new Error('Vocabulary Tree fold audit failed: ' + JSON.stringify({result,errors:errors.slice(-3)}));
            scenarioResults.push({theme,width,route,scenario:'vocabulary-tree-fold',activated:true,visiblePanel:true,...result});
            continue;
          }
          if (treePinAudit) {
            console.log('VOCABULARY_TREE_PIN ' + width + ' ' + theme + ' ' + JSON.stringify({...result, writes:treePinWrites-writesBefore}));
            if (!result?.pinnedImmediately || !result.unpinnedImmediately || !result.keptSameTree || treePinWrites-writesBefore!==2) throw new Error('Vocabulary Tree pin audit failed: ' + JSON.stringify(result));
            scenarioResults.push({theme,width,route,scenario:'vocabulary-tree-pin',activated:true,visiblePanel:true,...result});
            continue;
          }
          console.log('VOCABULARY_TREE_LONG ' + width + ' ' + theme + ' ' + JSON.stringify(result));
          if (!result?.selectedAcross || !result.distinct || !result.readerSync || !result.fit || !result.compact || !result.hoverInsets || (treeRevealAudit && !result.repeatedReveal)) throw new Error('Long vocabulary branch failed: ' + JSON.stringify({result,errors:errors.slice(-3),consoleWarnings:consoleWarnings.slice(-5)}));
          scenarioResults.push({theme,width,route,scenario:'vocabulary-tree-long',activated:true,visiblePanel:true,...result});
          continue;
        }
        if (treeSynonymAudit) {
          const details = await evaluate(`(async () => {
            const q = s => document.querySelector(s);
            const qa = s => [...document.querySelectorAll(s)];
            const wait = async (predicate, label) => {
              for (let i=0;i<300;i++) { const result=predicate(); if(result)return result; await new Promise(r=>setTimeout(r,50)); }
              throw new Error('Tree synonym: '+label);
            };
            const openOriginal = async () => {
              const treeTab=await wait(()=>q('[data-vocabulary-layout-toggle] button:last-child:not(:disabled)'),'tree layout control');
              if(treeTab.getAttribute('aria-pressed')!=='true')treeTab.click();
              await wait(()=>q('[data-vocabulary-tree]')?.getClientRects().length,'root');
              const branch=await wait(()=>qa('.tree-branch').find(el=>el.querySelector('.branch-name')?.textContent.includes('Category with a long descriptive name')),'category branch');
              const disclosure=branch.querySelector('.tree-disclosure');
              if(disclosure.getAttribute('aria-expanded')!=='true')disclosure.click();
              const leaf=await wait(()=>qa('.tree-leaf').find(el=>el.id.endsWith('-word-word1')),'original leaf');
              if(!q('.tree-record [data-displayed-word]')||leaf.getAttribute('aria-current')!=='true')leaf.click();
              await wait(()=>q('.tree-record [data-displayed-word]'),'reader');
              return leaf;
            };
            const leaf=await openOriginal();
            const row=leaf.closest('.leaf-row');
            const leafId=leaf.id;
            const meaning=()=>row.querySelector('.leaf-meaning')?.textContent.trim();
            const label=()=>leaf.querySelector('.leaf-word')?.textContent.trim();
            const reader=()=>q('.tree-record [data-displayed-word]')?.textContent.trim();
            const trigger=()=>q('.tree-record [data-synonym-switch] button');
            const choose=async name=>{
              const btn=await wait(()=>trigger()&&!trigger().disabled&&trigger(),'switch ready');
              btn.scrollIntoView({block:'center',behavior:'instant'});
              await new Promise(r=>setTimeout(r,350));
              btn.click();
              const option=await wait(()=>document.getElementById(btn.getAttribute('aria-controls'))&&[...document.getElementById(btn.getAttribute('aria-controls')).querySelectorAll('[role="option"]')].find(el=>el.querySelector('span')?.textContent.trim()===name),'option '+name);
              option.click();
              await wait(()=>reader()===name,'reader '+name);
              await wait(()=>!trigger()?.disabled,'save complete');
            };
            const original=label()==='architecture'&&meaning()==='kiến trúc'&&reader()==='architecture';
            const check=row.querySelector('input[type=checkbox]');
            check.click();
            await wait(()=>check.checked,'checked');
            const branchCount=row.closest('.tree-branch').querySelector('.tree-count').textContent;
            await choose('design');
            const switched=label()==='design'&&meaning()==='design-specific-meaning'&&reader()==='design';
            const stable=leaf.isConnected&&leaf.id===leafId&&leaf.getAttribute('aria-current')==='true'&&check.checked&&branchCount===row.closest('.tree-branch').querySelector('.tree-count').textContent;
            const checkboxLabel=check.getAttribute('aria-label').includes('design');
            const finder=row.closest('.tree-branch').querySelector('.tree-branch-finder button');
            let finderLabel=false;
            if(finder){finder.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,350));finder.click();const list=await wait(()=>document.getElementById(finder.getAttribute('aria-controls')),'finder options');finderLabel=[...list.querySelectorAll('[role="option"]')].some(el=>el.textContent.includes('design'));finder.click();await wait(()=>finder.getAttribute('aria-expanded')==='false','finder closed');}
            await choose('construction');
            const fallback=label()==='construction'&&meaning()==='kiến trúc'&&reader()==='construction';
            await choose('architecture');
            const restored=label()==='architecture'&&meaning()==='kiến trúc'&&reader()==='architecture'&&check.checked;
            check.click();
            return {original,switched,stable,checkboxLabel,finderLabel,fallback,restored,unselected:!check.checked};
          })()`,45000);
          const persisted=words[0].selectedSynonym===null;
          console.log('TREE SYNONYM '+JSON.stringify({theme,width,...details,persisted}));
          scenarioResults.push({theme,width,route,scenario:'tree-synonym-sync',...details,persisted,activated:Object.values(details).every(v=>v===true)&&persisted,visiblePanel:true});
          words[0].selectedSynonym=null;
          continue;
        }
        if (treeAudit) {
          const details = await evaluate(`(async () => {
            const wait = async (predicate, state) => {
              for (let i = 0; i < 160; i++) {
                const result = predicate();
                if (result) return result;
                await new Promise(resolve => setTimeout(resolve, 50));
              }
              throw new Error('Timed out waiting for vocabulary tree: ' + state + ' (' + document.querySelector('.app-shell')?.dataset.seasonalEvent + ')');
            };
            const q = s => document.querySelector(s);
            const qa = s => [...document.querySelectorAll(s)];
            const root = await wait(() => q('[data-vocabulary-tree]'), 'root');
            const select = await wait(() => {
              const button = q('.tree-picker button[aria-haspopup="listbox"]');
              return button?.getClientRects().length && button;
            }, 'visible grouping trigger');
            select.scrollIntoView({block:'center',behavior:'instant'});
            await new Promise(resolve => setTimeout(resolve, 220));
            select.click();
            const panel = await wait(() => document.getElementById(select.getAttribute('aria-controls')), 'shared listbox');
            const bounds = panel.getBoundingClientRect();
            const viewport = window.visualViewport;
            const dropdown = panel.getAttribute('role') === 'listbox' && !root.querySelector('select') &&
              panel.querySelectorAll('[role="option"]').length === 4 &&
              bounds.left >= (viewport?.offsetLeft ?? 0) + 5 && bounds.right <= (viewport?.width ?? innerWidth) + (viewport?.offsetLeft ?? 0) - 5;
            const focused = await wait(() => panel.contains(document.activeElement) && document.activeElement, 'listbox focus');
            focused.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));
            const last = panel.querySelector('[role="option"]:last-child');
            await wait(() => document.activeElement === last, 'last dropdown option');
            last.click();
            await wait(() => select.getAttribute('aria-expanded') === 'false' && document.activeElement === select, 'dropdown focus restored');
            if (q('.tree-disclosure[aria-expanded="true"]',root)) throw new Error('New grouping must not open a parent automatically');
            q('.tree-disclosure',root).click();
            const first = await wait(() => q('.tree-leaves:not([hidden]) .tree-leaf'), 'first leaf');
            first.click();
            const card = await wait(() => q('.tree-record'), 'detail card');
            const split = root.dataset.split === 'true';
            const wrap = q('[data-tree-detail]');
            const overflows = node => node.scrollWidth > node.clientWidth + 2;
            const inside = (node, box) => {
              const a = node.getBoundingClientRect(), b = box.getBoundingClientRect();
              return a.left >= b.left - 1 && a.right <= b.right + 1;
            };
            const sizes = {root:[root.scrollWidth,root.clientWidth],card:[card.scrollWidth,card.clientWidth],
              detailFits:inside(wrap,root), outside:qa('.tree-controls > *,.tree-record-actions button').filter(node => !inside(node,root)).map(node => node.className)};
            const layout = !overflows(root) && !overflows(card) && sizes.detailFits &&
              !sizes.outside.length && split === (root.clientWidth >= 864);
            const actions = !!card.querySelector('[data-vocabulary-edit]') && !!card.querySelector('[data-displayed-word]') &&
              !!card.querySelector('.tree-example') && !!card.querySelector('.tree-record-media');
            const outline = q('.tree-outline').getBoundingClientRect();
            const firstBranch = q('.tree-branch').getBoundingClientRect();
            const branchGaps = [firstBranch.top - outline.top, firstBranch.left - outline.left, outline.right - firstBranch.right];
            const branchInset = branchGaps[0] >= 13 && branchGaps.slice(1).every(gap => gap >= 11);
            const countGap = qa('.tree-count').every(count => {
              const box = count.getBoundingClientRect();
              const branch = count.closest('.tree-branch').getBoundingClientRect();
              const selection = count.closest('.tree-node').querySelector('.tree-tick').getBoundingClientRect();
              return branch.right - box.right >= 48 && selection.left - box.right >= 4;
            });
            const getColor = selector => getComputedStyle(q(selector)).color;
            const setEvent = name => {
              localStorage.setItem('vocabmaster.seasonal-preview',name);
              window.dispatchEvent(new StorageEvent('storage', {key:'vocabmaster.seasonal-preview',newValue:name}));
            };
            const colors = [];
            for (const event of ['newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','halloween','teachersDay','christmas']) {
              setEvent(event);
              await wait(() => document.body.dataset.seasonalEvent === event, event);
              const branchInk = getColor('.tree-folder');
              const countInk = getColor('.tree-count');
              const tagInk = getColor('.tree-tag');
              colors.push(new Set([branchInk,countInk,tagInk,getColor('.tree-emblem')]).size >= 3 &&
                getColor('[data-tree-difficulty]') === countInk && getColor('.tree-category') === branchInk);
            }
            const cardPalette = node => ['category','tag','medium'].map(type => {
              const style = getComputedStyle(node.querySelector('[data-vocab-chip="' + type + '"]'));
              return [style.color,style.backgroundColor,style.boxShadow];
            }).concat([[getComputedStyle(node).backgroundImage,getComputedStyle(node).backgroundColor]]);
            const treePalette = JSON.stringify(cardPalette(card));
            const branchCheck = q('.tree-check');
            branchCheck.click();
            await wait(() => branchCheck.checked && q('.tree-leaves:not([hidden]) .tree-tick input')?.checked, 'branch selection');
            branchCheck.click();
            await wait(() => !branchCheck.checked && !q('.tree-leaves:not([hidden]) .tree-tick input')?.checked, 'clear branch selection');
            const activate = q('[data-tree-toggle-all]');
            activate.click();
            await wait(() => qa('.tree-leaves:not([hidden])').length === 2);
            const branch = qa('.tree-disclosure')[1];
            branch.focus();
            branch.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
            await wait(() => branch.getAttribute('aria-expanded') === 'false');
            activate.click();
            await wait(() => qa('.tree-leaves:not([hidden])').length === 2);
            if (split) {
              const next = q('.reader-pager .vocab-pager__pages button:nth-child(2)');
              next.click();
              await wait(() => q('[data-tree-difficulty="easy"]'));
            } else {
              first.click();
              await wait(() => !q('[data-tree-detail]'), 'mobile close');
            }
            const christmasParity = [];
            const layoutButtons = qa('[data-vocabulary-layout-toggle] button');
            for (const button of [layoutButtons[1], layoutButtons[0]]) {
              await wait(() => !button.disabled, 'layout available');
              button.click();
              await wait(() => !q('[data-vocabulary-tree]') && !button.disabled &&
                button.getAttribute('aria-pressed') === 'true', 'layout switched');
              const ordinaryCard = await wait(() => qa('.vocabulary-page [data-seasonal-card]').find(node =>
                node.querySelector('[data-vocab-chip="medium"]') && node.querySelector('[data-vocab-chip="category"]')), 'regular card');
              christmasParity.push(JSON.stringify(cardPalette(ordinaryCard)) === treePalette);
            }
            return {layout,actions,colors,split,dropdown,countGap,branchInset,christmasParity,
              ...(!layout ? {sizes} : {}),...(!branchInset ? {branchGaps} : {})};
          })()`, 35000);
          console.log('VOCABULARY_TREE ' + width + ' ' + theme + ' ' + JSON.stringify(details));
          if (!details?.layout || !details.actions || !details.dropdown || !details.countGap || !details.branchInset || !details.colors.every(Boolean) || !details.christmasParity.every(Boolean)) throw new Error('Vocabulary tree audit failed: ' + JSON.stringify(details));
          scenarioResults.push({theme,width,route,scenario:'vocabulary-tree',activated:true,visiblePanel:true,...details});
          continue;
        }
        if (dateDisclosureAudit) {
          const result = await auditDateGroupDisclosure({ evaluate });
          const pass = result?.checks?.quickReopen === true && Object.values(result.checks).every(v => v === true);
          console.log('DATE_DISCLOSURE ' + width + ' ' + theme + ' ' + JSON.stringify(result));
          scenarioResults.push({theme,width,route,scenario:'date-group-disclosure',activated:pass,visiblePanel:pass,...result});
          continue;
        }
        if (backgroundPickerAudit) {
          const check = await auditBackgroundPicker({ evaluate, pause, route, width });
          const pass = check?.personalSecond === true && Object.values(check).every(value => value === true);
          console.log('BACKGROUND_PICKER ' + route + ' ' + width + ' ' + theme + ' ' + JSON.stringify(check));
          scenarioResults.push({theme,width,route,scenario:'background-picker',activated:pass,visiblePanel:pass});
          continue;
        }
        if (seasonalHeadingAudit) {
          await pause(2500)
          if(!await evaluate("!!document.querySelector('.app-shell')")){await send('Page.reload',{ignoreCache:true});await pause(4500)}
          if (process.argv.includes('--christmas-bar-snow-visual')) {
            const key='vocabmaster.seasonal-preview'
            await evaluate(`(()=>{localStorage.setItem('${key}','christmas');window.dispatchEvent(new StorageEvent('storage',{key:'${key}'}))})()`)
            await evaluate(`(async()=>{for(let i=0;i<100;i++){if(document.body.dataset.seasonalEvent==='christmas'&&document.querySelector('.seasonal-header-inner'))return;localStorage.setItem('vocabmaster.seasonal-preview','christmas');window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview'}));await new Promise(r=>setTimeout(r,120))}})()`,15000)
            await pause(900)
            const targets=await evaluate(`(()=>{
              const selector="[data-christmas-snow-bar],[data-vocabulary-search],.filters-toggle,.dropdown-trigger,.app-choice-tab[aria-pressed='true'],.app-choice-tab[aria-selected='true'],[data-seasonal-tab][aria-pressed='true'],[data-seasonal-tab][aria-selected='true']"
              const list=[...document.querySelectorAll(selector)].filter(el=>el.offsetWidth>0&&el.offsetHeight>0&&(getComputedStyle(el,'::before').backgroundImage.includes('snow-bar/')||getComputedStyle(el).backgroundImage.includes('snow-bar/')))
              const header=document.querySelector('.seasonal-header-inner');if(header&&header.offsetHeight>0)list.unshift(header)
              window.__snowVisualTargets=list
              return list.map((el,i)=>({i,label:el.getAttribute('data-christmas-snow-bar')||el.id||String(el.className).split(' ').slice(0,2).join(' ')||el.tagName}))
            })()`)
            const prefix='christmas-snow-'+(process.argv.includes('--snow-before')?'before':'after')+'-'+theme+'-'+width+'-'+route.replace(/[^a-z0-9]/gi,'_')
            const names=[]
            for(const target of targets){
              await evaluate(`window.__snowVisualTargets[${target.i}].scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})`)
              await pause(1000)
              const clip=await evaluate(`(()=>{
                const el=window.__snowVisualTargets[${target.i}], r=el.getBoundingClientRect()
                const l=Math.max(0,r.left-12),t=Math.max(0,r.top-16),right=Math.min(innerWidth,r.right+12),bottom=Math.min(innerHeight,r.bottom+12)
                if(right<=l||bottom<=t)return null
                return {x:l,y:t,width:right-l,height:bottom-t}
              })()`)
              if(!clip)continue
              const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true})
              const name=prefix+'-'+target.i+'.png'
              writeFileSync(resolve(tmpdir(),name),Buffer.from(shot.data,'base64'))
              names.push({name,label:target.label,clip})
            }
            writeFileSync(resolve(tmpdir(),prefix+'.json'),JSON.stringify(names))
            console.log('SNOW_VISUAL '+route+' '+theme+' '+JSON.stringify({captured:names.length}))
            scenarioResults.push({theme,width,route,scenario:'christmas-bar-snow-visual',activated:true,visiblePanel:true})
            continue
          }
          if (process.argv.includes('--christmas-bar-snow')) {
            const audit = await evaluate(`(async()=>{
              const wait=ms=>new Promise(r=>setTimeout(r,ms)),key='vocabmaster.seasonal-preview'
              const selector="[data-christmas-snow-bar]:not([data-christmas-snow-bar='inset'],[data-christmas-snow-bar='progress']),[data-vocabulary-search],.filters-toggle,.dropdown-trigger,.app-choice-tab[aria-pressed='true'],.app-choice-tab[aria-selected='true'],[data-seasonal-tab][aria-pressed='true'],[data-seasonal-tab][aria-selected='true']"
              const visible=el=>el.getClientRects().length>0&&el.offsetWidth>0&&el.offsetHeight>0&&getComputedStyle(el).visibility!=='hidden'
              const isSnow=s=>s.includes('snow-bar/')
              const setEvent=async id=>{
                if(id)localStorage.setItem(key,id);else localStorage.removeItem(key)
                window.dispatchEvent(new StorageEvent('storage',{key}))
                for(let i=0;i<80;i++){if((document.body.dataset.seasonalEvent||null)===id)return true;await wait(80)}
                return false
              }
              if(!await setEvent('christmas'))return {pass:false,reason:'Christmas not enabled'}
              await wait(300)
              const theme=document.documentElement.classList.contains('dark')?'dark':'light'
              const hosts=[...document.querySelectorAll(selector)].filter(visible)
              const fields=[...document.querySelectorAll('input,textarea,select')].filter(el=>visible(el)&&isSnow(getComputedStyle(el).backgroundImage))
              const styles=hosts.map(el=>getComputedStyle(el,'::before'))
              const decorated=styles.filter(s=>isSnow(s.backgroundImage))
              const allSafe=decorated.every(s=>s.pointerEvents==='none'&&s.position==='absolute'&&s.backgroundRepeat.split(',').every(v=>v.trim()==='no-repeat'))
              const themeOK=decorated.every(s=>s.backgroundImage.includes('snow-bar/'+theme+'-'))&&fields.every(el=>getComputedStyle(el).backgroundImage.includes('snow-bar/'+theme+'-'))
              const assetUrls=[...new Set([...decorated.map(s=>s.backgroundImage),...fields.map(el=>getComputedStyle(el).backgroundImage)].flatMap(s=>s.split('"').filter(v=>v.includes('snow-bar/')&&v.startsWith('http'))))]
              const loaded=await Promise.all(assetUrls.map(async url=>{try{const image=new Image();image.src=url;await image.decode();return image.naturalWidth>0&&image.naturalHeight>0}catch{return false}}))
              const sheet=[...document.styleSheets].find(s=>s.ownerNode?.getAttribute('data-vite-dev-id')?.includes('christmas-bar-snow.css'))
              const boxes=hosts.map(el=>[el.offsetWidth,el.offsetHeight,el.offsetLeft,el.offsetTop])
              const pageWidth=document.documentElement.scrollWidth
              let noLayoutShift=false
              if(sheet){sheet.disabled=true;noLayoutShift=hosts.every((el,i)=>[el.offsetWidth,el.offsetHeight,el.offsetLeft,el.offsetTop].every((n,j)=>n===boxes[i][j]))&&document.documentElement.scrollWidth===pageWidth;sheet.disabled=false}
              const otherEvent=await setEvent('halloween')
              const noOtherSnow=[...document.querySelectorAll(selector)].every(el=>!isSnow(getComputedStyle(el,'::before').backgroundImage))&&[...document.querySelectorAll('input,textarea,select')].every(el=>!isSnow(getComputedStyle(el).backgroundImage))
              await setEvent(null)
              const offClean=[...document.querySelectorAll(selector)].every(el=>!isSnow(getComputedStyle(el,'::before').backgroundImage))&&[...document.querySelectorAll('input,textarea,select')].every(el=>!isSnow(getComputedStyle(el).backgroundImage))
              return {pass:hosts.length>0&&decorated.length===hosts.length&&allSafe&&themeOK&&loaded.length>0&&loaded.every(Boolean)&&noLayoutShift&&otherEvent&&noOtherSnow&&offClean,hosts:hosts.length,decorated:decorated.length,fields:fields.length,allSafe,themeOK,assetsLoaded:loaded.length>0&&loaded.every(Boolean),assetCount:loaded.length,noLayoutShift,otherEvent,noOtherSnow,offClean,path:location.pathname}
            })()`,25000)
            console.log('CHRISTMAS_BAR_SNOW '+route+' '+theme+' '+JSON.stringify(audit))
            scenarioResults.push({theme,width,route,scenario:'christmas-bar-snow',activated:audit?.pass===true,visiblePanel:audit?.pass===true,...audit})
            continue
          }
          if (process.argv.includes('--heading-contour')) {
            const audit = await evaluate(`(async()=>{
              const wait=ms=>new Promise(r=>setTimeout(r,ms)), key='vocabmaster.seasonal-preview'
              localStorage.setItem(key,'christmas');window.dispatchEvent(new StorageEvent('storage',{key}))
              for(let i=0;i<100&&document.body.dataset.seasonalEvent!=='christmas';i++)await wait(100)
              const dark=document.documentElement.classList.contains('dark')
              const fixture=document.createElement('section')
              fixture.id='snow-contour-fixture'
              fixture.style.cssText='position:fixed;left:14px;top:14px;z-index:999999;padding:22px;display:grid;grid-template-columns:repeat(8,75px);gap:9px;background:'+(dark?'#101010':'#f5f5f5')+';color:'+(dark?'white':'#182331')
              const glyphs=Array.from('WVwvAMNYXCGOSUacdeghmnrstyzíệ')
              const rows=glyphs.map(g=>{
                const h=document.createElement('h2')
                h.style.cssText='font:700 52px/1.15 Arial,sans-serif;text-align:center;margin:0;white-space:pre;overflow:visible'
                h.textContent=g;fixture.append(h);return h
              })
              const spaced=document.createElement('h2')
              spaced.style.cssText='grid-column:1/-1;font:700 48px/1.2 Arial,sans-serif;white-space:pre;margin:10px 0 0;text-align:left'
              spaced.textContent='W    V    O    A';fixture.append(spaced);document.body.append(fixture)
              for(let i=0;i<100&&[...rows,spaced].some(h=>h.dataset.seasonalHeadingArt!=='snow');i++)await wait(100)
              const results=[]
              for(const h of [...rows,spaced]){
                const css=getComputedStyle(h),art=css.getPropertyValue('--heading-art-image')
                const url=art.match(/data:image\\/png;base64,[^"')]+/)?.[0]
                if(!url){results.push({glyph:h.textContent,pass:false,reason:'missing'});continue}
                const img=new Image();img.src=url;await img.decode()
                const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height
                const ctx=cv.getContext('2d');ctx.drawImage(img,0,0)
                const snow=ctx.getImageData(0,0,cv.width,cv.height).data
                const w=cv.width,ht=cv.height,s=w/parseFloat(css.getPropertyValue('--heading-art-w'))
                const artX=parseFloat(css.getPropertyValue('--heading-art-x')),artY=parseFloat(css.getPropertyValue('--heading-art-y'))
                const r=document.createRange();r.selectNodeContents(h)
                const rect=r.getBoundingClientRect(),parent=h.getBoundingClientRect()
                ctx.clearRect(0,0,w,ht)
                ctx.save();ctx.scale(s,s)
                ctx.font=[css.fontStyle,css.fontWeight,css.fontSize,css.fontFamily].join(' ')
                ctx.textAlign='left';ctx.textBaseline='alphabetic'
                const metrics=ctx.measureText(h.textContent)
                const ascent=metrics.fontBoundingBoxAscent,descent=metrics.fontBoundingBoxDescent
                const baseline=rect.top-parent.top-artY+(rect.height-ascent-descent)*.5+ascent
                ctx.translate(rect.left-parent.left-artX,baseline)
                ctx.scale(rect.width/metrics.width,1);ctx.fillText(h.textContent,0,0);ctx.restore()
                const glyph=ctx.getImageData(0,0,w,ht).data
                let supported=0,covered=0,clipped=0,ink=0,emptyCols=0
                for(let x=0;x<w;x++){
                  let top=-1,hasSnow=false
                  for(let y=0;y<ht;y++){
                    const a=snow[(y*w+x)*4+3]
                    if(a>100){ink++;hasSnow=true;if(x===0||x===w-1||y===0||y===ht-1)clipped++}
                    if(top<0&&glyph[(y*w+x)*4+3]>140)top=y
                  }
                  if(!hasSnow)emptyCols++
                  if(top<0)continue
                  supported++
                  for(let y=Math.max(0,top-Math.ceil(s*5));y<=Math.min(ht-1,top+Math.ceil(s*2));y++){
                    if(snow[(y*w+x)*4+3]>65){covered++;break}
                  }
                }
                const ratio=supported?covered/supported:0
                results.push({glyph:h.textContent,pass:ink>0&&clipped===0&&ratio>=.95,coverage:+ratio.toFixed(3),clipped,emptyCols})
              }
              return {pass:results.every(r=>r.pass),glyphs:results.length,failed:results.filter(r=>!r.pass),lowestCoverage:Math.min(...results.map(r=>r.coverage||0))}
            })()`,30000)
            const clip=await evaluate(`(()=>{const r=document.querySelector('#snow-contour-fixture').getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1}})()`)
            const shot=await send('Page.captureScreenshot',{format:'png',clip,captureBeyondViewport:true})
            writeFileSync(resolve(tmpdir(),'snow-contour-'+theme+'.png'),Buffer.from(shot.data,'base64'))
            await evaluate("document.querySelector('#snow-contour-fixture')?.remove()")
            console.log('HEADING_CONTOUR '+theme+' '+JSON.stringify(audit))
            scenarioResults.push({theme,width,route,scenario:'heading-contour',activated:audit?.pass===true,visiblePanel:audit?.pass===true,...audit})
            continue
          }
          if (process.argv.includes('--heading-typewriter')) {
            const audit = await evaluate(`(async()=>{
              const wait=ms=>new Promise(r=>setTimeout(r,ms))
              const key='vocabmaster.seasonal-preview'
              const lines=()=>[...document.querySelectorAll('[data-seasonal-heading-live]')]
              for(let i=0;i<120 && lines().length!==2;i++)await wait(100)
              if(lines().length!==2)return {pass:false,reason:'Missing live lines'}
              document.querySelector('[data-seasonal-heading-live-container]').scrollIntoView({block:'center',behavior:'instant'})
              localStorage.setItem(key,'christmas');window.dispatchEvent(new StorageEvent('storage',{key}))
              for(let i=0;i<100 && document.body.dataset.seasonalEvent!=='christmas';i++)await wait(100)
              await wait(650)
              const history=new Map(),previous=new Map(),gaps=[],intervals=[]
              let typed=0,deleted=0,cleared=0,reused=0,changed=0,stale=0
              function sample(){
                for(const el of lines()){
                  const text=el.textContent.trim(),prior=previous.get(el)
                  if(prior?.text===text)continue
                  const image=el.style.getPropertyValue('--heading-art-image'),art=el.dataset.seasonalHeadingArt==='snow'
                  if(prior){
                    changed++
                    if(text.length>prior.text.length)typed++
                    if(text.length<prior.text.length)deleted++
                    if(text&&!art)gaps.push(text)
                    if(text&&art&&prior.text&&text.length!==prior.text.length&&image===prior.image)stale++
                    if(!text){if(!art&&!image)cleared++;else stale++}
                  }
                  const cacheKey=JSON.stringify([el.dataset.seasonalHeadingLive,text,!!el.querySelector('[data-seasonal-typing-caret]')])
                  if(text&&image&&history.get(cacheKey)===image)reused++
                  if(text&&image)history.set(cacheKey,image)
                  previous.set(el,{text,image})
                }
              }
              const observer=new MutationObserver(sample)
              for(const el of lines())observer.observe(el,{characterData:true,childList:true,subtree:true})
              sample()
              const begin=performance.now();let last=begin
              await new Promise(done=>{const tick=t=>{intervals.push(t-last);last=t;if(t-begin<10000)requestAnimationFrame(tick);else done()};requestAnimationFrame(tick)})
              observer.disconnect()
              intervals.sort((a,b)=>a-b)
              return {pass:typed>10&&deleted>10&&cleared>0&&reused>5&&gaps.length===0&&stale===0,typed,deleted,cleared,reused,changed,missingSnow:gaps.length,stale,frameMedian:+intervals[Math.floor(intervals.length*.5)].toFixed(1),frameP95:+intervals[Math.floor(intervals.length*.95)].toFixed(1)}
            })()`,25000)
            console.log('HEADING_TYPEWRITER '+theme+' '+JSON.stringify(audit))
            scenarioResults.push({theme,width,route,scenario:'heading-typewriter',activated:audit?.pass===true,visiblePanel:audit?.pass===true,...audit})
            continue
          }
          const audit = await evaluate(`(async () => {
            const wait = ms => new Promise(r => setTimeout(r,ms))
            const selector = 'main h1,main h2,main h3,main h4,main h5,main h6,main [role="heading"]'
            const target = () => [...document.querySelectorAll(selector)].find(el=>el.id!=='seasonal-event-title' && el.offsetWidth>0 && el.textContent.trim() && !el.closest('[aria-hidden="true"]'))
            const preview = id => {const key='vocabmaster.seasonal-preview';if(id)localStorage.setItem(key,id);else localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key}))}
            for(let i=0;i<140 && !target();i++)await wait(100)
            const h=target()
            if(!h)return {pass:false,reason:'No page heading',path:location.pathname,headingCount:document.querySelectorAll('h1,h2,h3').length,mainCount:document.querySelectorAll('main').length,appMounted:!!document.querySelector('.app-shell'),title:document.title}
            h.scrollIntoView({block:'center',behavior:'instant'})
            await wait(1100)
            const initialText=h.textContent,initialChildren=h.children.length
            const originalWidth=h.offsetWidth,originalHeight=h.offsetHeight
            const allEvents = ${route==='/about'&&!process.argv.includes('--heading-scale')?JSON.stringify(['christmas','halloween','newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','teachersDay']):JSON.stringify(['christmas'])}
            const styles=[]
            for(const id of allEvents){
              preview(id)
              for(let i=0;i<80;i++){
                if(document.body.dataset.seasonalEvent===id && h.dataset.seasonalHeadingArt && getComputedStyle(h,'::before').backgroundImage.includes('data:image/png'))break
                await wait(100)
              }
              const image=getComputedStyle(h,'::before').backgroundImage
              const url=image.match(/data:image\\/png;base64,[^"')]+/)?.[0]
              let ink=0,visible=false
              if(url){
                const img=new Image();img.src=url;await img.decode()
                const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height
                const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,img.width,img.height).data
                for(let j=3;j<pixels.length;j+=4)if(pixels[j]>120)ink++
                visible=ink>10
              }
              styles.push({id,active:document.body.dataset.seasonalEvent===id,material:h.dataset.seasonalHeadingArt,visible})
            }
            preview('christmas')
            await wait(1200)
            const image=getComputedStyle(h,'::before').backgroundImage
            const observer=new MutationObserver(()=>{})
            let updates=0
            const counter=new MutationObserver(rs=>updates+=rs.length)
            counter.observe(h,{attributes:true,attributeFilter:['style','data-seasonal-heading-art']})
            const t0=performance.now(),intervals=[];let last=t0
            await new Promise(done=>{const tick=t=>{intervals.push(t-last);last=t;if(t-t0<650)requestAnimationFrame(tick);else done()};requestAnimationFrame(tick)})
            counter.disconnect();observer.disconnect()
            const unchanged=image===getComputedStyle(h,'::before').backgroundImage
            const sameText = location.pathname==='/' || h.textContent===initialText
            const sameChildren = location.pathname==='/' || h.children.length===initialChildren
            // Seasonal display fonts intentionally change glyph metrics. Verify the title remains within its container instead of comparing two different fonts.
            const sameLayout = h.offsetWidth>0 && h.offsetHeight>0 && h.scrollWidth<=h.clientWidth+2 && document.documentElement.scrollWidth<=document.documentElement.clientWidth+2
            const r=h.getBoundingClientRect()
            window.__seasonalHeadingAuditTarget=h
            return {pass:styles.every(v=>v.active&&v.visible)&&sameText&&sameChildren&&sameLayout&&unchanged&&updates===0,styles,sameText,sameChildren,sameLayout,unchanged,updates,frameMedian:intervals.sort((a,b)=>a-b)[Math.floor(intervals.length/2)],path:location.pathname}
          })()`,45000)
          console.log('SEASONAL_HEADING '+route+' '+theme+' '+JSON.stringify(audit))
          if(route==='/about' && width===1280 && audit?.pass){
            const clip=await evaluate(`(()=>{const r=window.__seasonalHeadingAuditTarget.getBoundingClientRect();return {x:Math.max(0,r.left+scrollX-4),y:Math.max(0,r.top+scrollY-9),width:r.width+8,height:r.height+16,scale:1}})()`)
            const shot=await send('Page.captureScreenshot',{format:'png',clip,captureBeyondViewport:true})
            writeFileSync(resolve(tmpdir(),'seasonal-heading-'+theme+'.png'),Buffer.from(shot.data,'base64'))
          }
          if(audit?.pass && process.argv.includes('--heading-scale')){
            const scale=await evaluate(`(async()=>{
              const fixture=document.createElement('section')
              fixture.style.cssText='position:fixed;top:5px;left:5px;padding:8px;z-index:99999;pointer-events:none;background:'+(document.documentElement.classList.contains('dark')?'#101010':'#ffffff')
              const sizes=[12,16,24,32,48,64]
              const rows=sizes.map(size=>{
                const row=document.createElement('h2')
                row.style.cssText='width:max-content;margin:5px 0;font-family:Arial,sans-serif;font-weight:700;font-size:'+size+'px;line-height:1.2;color:'+(document.documentElement.classList.contains('dark')?'white':'black')
                row.textContent='MMMM';fixture.append(row);return row
              })
              const mixed=document.createElement('h2')
              mixed.style.cssText=rows[4].style.cssText
              mixed.innerHTML='MM<span style="margin-left:12px;font-size:12px">MM</span>'
              fixture.append(mixed);document.body.append(fixture)
              try{
                for(let i=0;i<80 && [...rows,mixed].some(r=>r.dataset.seasonalHeadingArt!=='snow');i++)await new Promise(r=>setTimeout(r,100))
                const measure=async(row,span)=>{
                  const css=getComputedStyle(row),image=css.getPropertyValue('--heading-art-image')
                  const url=image.match(/data:image\\/png;base64,[^"')]+/)?.[0]
                  if(!url)return 0
                  const img=new Image();img.src=url;await img.decode()
                  const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height
                  const ctx=cv.getContext('2d');ctx.drawImage(img,0,0)
                  const data=ctx.getImageData(0,0,cv.width,cv.height).data
                  const scale=cv.width/parseFloat(css.getPropertyValue('--heading-art-w'))
                  const start=span?Math.max(0,Math.floor((span.getBoundingClientRect().left-row.getBoundingClientRect().left-parseFloat(css.getPropertyValue('--heading-art-x')))*scale)):0
                  const end=span?Math.min(cv.width,Math.ceil((span.getBoundingClientRect().right-row.getBoundingClientRect().left-parseFloat(css.getPropertyValue('--heading-art-x')))*scale)):cv.width
                  const columns=[]
                  for(let x=start;x<end;x++){let thickness=0;for(let y=0;y<cv.height;y++){const i=(y*cv.width+x)*4;if(data[i]+data[i+1]+data[i+2]>360)thickness+=data[i+3]/255}if(thickness>.04)columns.push(thickness/scale)}
                  columns.sort((a,b)=>a-b)
                  return +(columns[Math.floor(columns.length*.9)]||0).toFixed(2)
                }
                const thickness=await Promise.all(rows.map(r=>measure(r)))
                const mixedSmall=await measure(mixed,mixed.querySelector('span'))
                const art=getComputedStyle(rows[4]).getPropertyValue('--heading-art-image')
                const url=art.match(/data:image\\/png;base64,[^"')]+/)?.[0]
                if(!url)return {pass:false,reason:'Missing snow art'}
                const img=new Image();img.src=url;await img.decode()
                const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height
                const ctx=cv.getContext('2d');ctx.drawImage(img,0,0)
                const data=ctx.getImageData(0,0,cv.width,cv.height).data, samples=[]
                for(let i=0;i<data.length;i+=4)if(data[i+3]>220)samples.push(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722)
                samples.sort((a,b)=>a-b)
                const luminance={median:+(samples[Math.floor(samples.length*.5)]||0).toFixed(1),p95:+(samples[Math.floor(samples.length*.95)]||0).toFixed(1),p05:+(samples[Math.floor(samples.length*.05)]||0).toFixed(1)}
                const night=document.documentElement.classList.contains('dark')
                const lightingOK=night?luminance.median>=100&&luminance.median<=195&&luminance.p95<218&&luminance.p95-luminance.p05>=25:luminance.median>220
                return {pass:thickness.every((v,i)=>v>0&&(i===0||v>thickness[i-1]))&&thickness[0]<1.8&&thickness[1]<2.5&&mixedSmall>0&&mixedSmall<2&&lightingOK,sizes,thickness,mixedSmall,luminance,lightingOK}
              }finally{fixture.remove()}
            })()`,20000)
            console.log('SEASONAL_HEADING_SCALE '+theme+' '+JSON.stringify(scale))
            audit.scale=scale; audit.pass=scale?.pass===true
          }
          if(audit?.pass){
            const cleared=await evaluate(`(async()=>{const k='vocabmaster.seasonal-preview';localStorage.removeItem(k);window.dispatchEvent(new StorageEvent('storage',{key:k}));for(let i=0;i<50;i++){if(!document.body.dataset.seasonalEvent&&!document.querySelector('[data-seasonal-heading-art]'))return true;await new Promise(r=>setTimeout(r,100))}return false})()`)
            audit.pass=cleared; audit.cleared=cleared
          }
          scenarioResults.push({theme,width,route,scenario:'seasonal-heading',activated:audit?.pass===true,visiblePanel:audit?.pass===true,...audit})
          continue
        }
        if (seasonalModelAudit) {
          const audit = await auditSeasonalModels({evaluate,send,pause,width,theme,fallback:seasonalModelFallback})
          scenarioResults.push({theme,width,route,scenario:'seasonal-home-model',activated:audit.pass,visiblePanel:audit.pass,...audit})
          continue
        }
        if (profileHoverAudit) {
          const waitForSelector = (selector, attempts = 100) => evaluate(`(async () => {
            for (let i = 0; i < ${attempts}; i++) {
              if (document.querySelector(${JSON.stringify(selector)})) return true;
              await new Promise(resolve => setTimeout(resolve, 100));
            }
            return false;
          })()`);
          const rowSelector = '[data-seasonal-profile-row]';
          if (!await waitForSelector(rowSelector, 230)) {
            await send('Page.reload', {ignoreCache:true});
            if (!await waitForSelector(rowSelector, 230)) throw new Error('Profile fixture did not render: '+JSON.stringify(await evaluate('({path:location.pathname, headings:[...document.querySelectorAll("h1")].map(el=>el.textContent), hasAccount:!!localStorage.getItem("token")})'))+' '+JSON.stringify(errors));
          }
          await send('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
          // Sample the settled colors, not browser-specific intermediate transition values.
          await evaluate(`document.head.appendChild(document.createElement('style')).textContent =
            '* { transition-duration: 0s !important; scroll-behavior: auto !important; }'`);
          const move = (x, y) => send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
          const hover = async (selector, child, colorToken, metric = false) => {
            await move(0, 0);
            await evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'center',behavior:'instant'})`);
            await pause(400);
            const rect = await evaluate(`(() => {
              const el = document.querySelector(${JSON.stringify(selector)});
              if (!el) return null;
              const r = el.getBoundingClientRect();
              return {x:r.x+r.width/2,y:r.y+r.height/2};
            })()`);
            if (!rect) throw new Error('Missing hover target '+selector);
            await move(Math.round(rect.x), Math.round(rect.y));
            await pause(350);
            return evaluate(`(() => {
              const el = document.querySelector(${JSON.stringify(selector)});
              const target = ${JSON.stringify(child)} ? el.querySelector(${JSON.stringify(child)}) : el;
              const metric = ${metric};
              const style = getComputedStyle(target);
              const sample = target.appendChild(document.createElement('i'));
              sample.style.color = 'var(${colorToken})';
              const expected = getComputedStyle(sample).color;
              sample.remove();
              return {hover:el.matches(':hover'), value:metric ? style.borderTopColor : style.color, expected, shadow:metric ? style.boxShadow : undefined};
            })()`);
          };
          const row = '[data-seasonal-profile-row]:first-child';
          const icon = '[data-seasonal-profile-row-icon]';
          const metric = '[data-seasonal-profile] [data-seasonal-metrics] > div';
          const close = '[data-seasonal-dialog][data-seasonal-profile] header button[data-seasonal-profile-action], [data-seasonal-dialog-header] button[data-seasonal-profile-action]';
          const editButton = 'button[data-seasonal-profile-action].group';
          const originalRow = await hover(row,icon,'--profile-hover-ink');
          const originalMetric = await hover(metric,null,'--profile-metric-accent',true);
          const cases = [];
          for (const event of ['christmas','teachersDay']) {
            const active = await evaluate(`(async () => {
              localStorage.setItem('vocabmaster.seasonal-preview',${JSON.stringify(event)});
              window.dispatchEvent(new Event('vocabmaster:seasonal-preview-changed'));
              window.dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview'}));
              for(let i=0;i<60;i++) {
                if(document.body.dataset.seasonalEvent===${JSON.stringify(event)}) return true;
                await new Promise(resolve=>setTimeout(resolve,100));
              }
              return false;
            })()`);
            if (!active) throw new Error('Seasonal preview did not activate: '+event);
            const rowColors = await hover(row,icon,'--profile-hover-ink');
            const metricColors = await hover(metric,null,'--profile-metric-accent',true);
            const secondMetric = await hover(metric+':nth-child(2)',null,'--profile-metric-accent',true);
            const actionColors = await hover(editButton,null,'--profile-hover-ink');
            await evaluate(`document.querySelector(${JSON.stringify(editButton)}).click()`);
            if (!await waitForSelector(close)) throw new Error('Profile editor did not open');
            const closeColors = await hover(close,null,'--profile-hover-ink');
            await evaluate(`document.querySelector(${JSON.stringify(close)}).click()`);
            await pause(450);
            const themed = [rowColors,metricColors,secondMetric,actionColors,closeColors]
              .every(item=>item.hover && item.value===item.expected);
            const pass = themed && rowColors.value!==originalRow.value &&
              metricColors.shadow!==originalMetric.shadow && secondMetric.shadow!==originalMetric.shadow &&
              (event!=='christmas' || secondMetric.shadow!==metricColors.shadow);
            cases.push({event,pass,rowColors,metricColors,secondMetric,actionColors,closeColors});
          }
          console.log('PROFILE_HOVER '+theme+' '+JSON.stringify({originalRow,originalMetric,cases}));
          const pass = originalRow.hover && originalMetric.hover && cases.every(item=>item.pass);
          scenarioResults.push({theme,width,route,scenario:'profile-seasonal-hover',activated:pass,visiblePanel:pass});
          continue;
        }
        if (seasonalAudit && route === '/profile') {
          for (let attempt=0;attempt<2;attempt++) {
            const ready=await evaluate(`(async()=>{for(let i=0;i<300;i++){if(document.querySelector('[data-seasonal-preview-action]'))return true;await new Promise(r=>setTimeout(r,100))}return false})()`,35000);
            if(ready===true) break;
            await evaluate(`localStorage.setItem('token','mobile-audit-only');localStorage.setItem('theme',${JSON.stringify(theme)});localStorage.setItem('locale',${JSON.stringify(locale)})`);
            await send('Page.navigate',{url:base+route},30000);
          }
        }
        let m
        for (let attempt = 0; attempt < 12; attempt++) {
          m = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          if (m?.viewport && m.visibleCount > 6) break
          await pause(250)
        }
        if (!m?.viewport) console.log('NOT_RENDERED '+theme+' '+width+' '+route+' '+JSON.stringify(m))
        if (practiceMobileAudit && route === '/practice') {
          const {auditPracticeMobile}=await import('./practice-mobile-interactions.mjs');
          const check=await auditPracticeMobile({send,evaluate,pause,submissions:practiceSubmissions,words,base});
          console.log('PRACTICE_MOBILE '+JSON.stringify({theme,width,...check}));
          scenarioResults.push({theme,width,route,scenario:'practice-mobile',activated:check.passed,visiblePanel:check.passed,...check});
          continue;
        }
        if (gameModalAudit && route === '/practice') {
          const check = await evaluate(`(async()=>{
            const sleep=ms=>new Promise(r=>setTimeout(r,ms));
            const wait=async fn=>{for(let i=0;i<160;i++){const value=fn();if(value)return value;await sleep(100)}return null};
            const cases=[];
            for(const mode of ['snake','ball_shooting']){
              const button=await wait(()=>document.querySelector('[data-practice-mode="'+mode+'"]'));
              if(!button){cases.push({mode,pass:false,reason:'mode'});break}
              button.click();
              const setup=await wait(()=>document.querySelector('section footer button:not([disabled])'));
              if(!setup){cases.push({mode,pass:false,reason:'setup'});break}
              setup.click();
              const dialog=await wait(()=>document.querySelector('dialog.practice-game-modal:modal'));
              if(!dialog){cases.push({mode,pass:false,reason:'dialog'});break}
              const start=await wait(()=>dialog.querySelector(mode==='snake'?'.snake-start-button':'.start-button'));
              if(!start){cases.push({mode,pass:false,reason:'game load'});break}
              start.click();
              const word=await wait(()=>dialog.querySelector(mode==='snake'?'.snake-current-word':'.question-meaning')?.textContent?.trim());
              await sleep(350);
              const canvas=dialog.querySelector('canvas'), cr=canvas?.getBoundingClientRect(), dr=dialog.getBoundingClientRect();
              const question=dialog.querySelector(mode==='snake'?'.snake-current-word':'.question-display');
              const clear=!!question&&!!cr&&question.getBoundingClientRect().bottom<=cr.top+1;
              const blur=getComputedStyle(dialog,'::backdrop').backdropFilter.includes('blur');
              const locked=getComputedStyle(document.documentElement).overflowY==='hidden';
              const fits=dr.left>=0&&dr.top>=0&&dr.right<=innerWidth+1&&dr.bottom<=innerHeight+1&&!!cr&&cr.width>200&&cr.height>200;
              const topLayer=dialog.matches(':modal')&&dialog.parentElement===document.body;
              const visible=!!word&&!!canvas&&canvas.width>0&&canvas.height>0;
              const verifyScroll=()=>{
                const bar=getComputedStyle(dialog,'::-webkit-scrollbar'),track=getComputedStyle(dialog,'::-webkit-scrollbar-track'),thumb=getComputedStyle(dialog,'::-webkit-scrollbar-thumb');
                return bar.width==='6px'&&track.backgroundColor==='rgba(0, 0, 0, 0)'&&thumb.borderTopLeftRadius==='9999px'&&thumb.backgroundImage.includes('linear-gradient')&&thumb.backgroundImage===getComputedStyle(document.body,'::-webkit-scrollbar-thumb').backgroundImage;
              };
              const fitSnake=mode==='snake'&&innerWidth<768;
              const verifyFit=()=>{
                const dpad=dialog.querySelector('.dpad'),rect=dialog.getBoundingClientRect(),board=dialog.querySelector('.snake-board');
                const inside=el=>{const r=el.getBoundingClientRect();return r.top>=rect.top&&r.bottom<=rect.bottom+1&&r.left>=rect.left&&r.right<=rect.right+1};
                const buttons=[...dpad.querySelectorAll('button')];
                const play=dialog.querySelector('.practice-game-content');
                return getComputedStyle(play).position==='sticky'&&getComputedStyle(dialog).overflowY==='auto'&&inside(board)&&inside(dpad)&&inside(question)&&buttons.length===4&&buttons.every(b=>inside(b)&&b.getBoundingClientRect().width>=40&&b.getBoundingClientRect().height>=40)&&getComputedStyle(canvas).objectFit==='contain'&&canvas.width%20===0&&canvas.height%20===0&&getComputedStyle(dpad).touchAction==='none';
              };
              const normalScroll=fitSnake?verifyFit():verifyScroll();
              let scrollWorks;
              if(fitSnake){
                const pad=dialog.querySelector('.dpad-up');
                const before=[question,canvas,pad].map(el=>el.getBoundingClientRect().top);
                const fitted=dialog.scrollHeight<=dialog.clientHeight+1;
                // Force overflow in the test only, so sticky behavior is tested
                // even when the real play view fits without scrolling.
                const filler=document.createElement('div');filler.style.cssText='height:260px;flex:none';dialog.append(filler);
                dialog.scrollTop=130;await sleep(100);
                const pinned=dialog.scrollTop>0&&[question,canvas,pad].every((el,i)=>Math.abs(el.getBoundingClientRect().top-before[i])<=1);
                pad.click();
                scrollWorks=fitted&&pinned&&verifyFit();
                filler.remove();dialog.scrollTop=0;
              }else{
                const filler=document.createElement('div');filler.style.height='350px';dialog.querySelector('.practice-game-content').append(filler);
                dialog.scrollTop=100;await sleep(100);scrollWorks=dialog.scrollTop>0;
                filler.remove();dialog.scrollTop=0;
              }
              const key='vocabmaster.seasonal-preview';
              localStorage.setItem(key,'christmas');window.dispatchEvent(new StorageEvent('storage',{key,newValue:'christmas'}));
              const festive=!!await wait(()=>document.body.dataset.seasonalEvent==='christmas');
              const christmasScroll=festive&&(fitSnake?verifyFit():verifyScroll());
              localStorage.removeItem(key);window.dispatchEvent(new StorageEvent('storage',{key,newValue:null}));
              await wait(()=>!document.body.dataset.seasonalEvent);
              dialog.querySelector('.practice-game-close').click();
              const warning=await wait(()=>dialog.querySelector('.practice-game-exit-dialog:modal .game-exit-confirmation'));
              const protectedClose=dialog.open&&!!warning;
              warning?.querySelector('button:last-child')?.click();
              const closed=!!await wait(()=>!document.querySelector('dialog.practice-game-modal')&&getComputedStyle(document.documentElement).overflowY!=='hidden');
              cases.push({mode,clear,blur,locked,fits,topLayer,visible,protectedClose,closed,normalScroll,christmasScroll,scrollWorks,canvasWidth:Math.round(cr?.width??0),canvasHeight:Math.round(cr?.height??0),pass:clear&&blur&&locked&&fits&&topLayer&&visible&&protectedClose&&closed&&normalScroll&&christmasScroll&&scrollWorks});
            }
            return {cases,passed:cases.length===2&&cases.every(c=>c.pass)};
          })()`,75000);
          console.log('GAME_MODAL '+JSON.stringify({theme,width,...check}));
          scenarioResults.push({theme,width,route,scenario:'game-modal',activated:check.passed,visiblePanel:check.passed,...check});
          continue;
        }
        if (snakeBoardAudit && route === '/practice') {
          const check = await evaluate(`(async()=>{
            const wait=async fn=>{for(let i=0;i<160;i++){const result=fn();if(result)return result;await new Promise(r=>setTimeout(r,100))}return null};
            const mode=await wait(()=>document.querySelector('[data-practice-mode="snake"]'));
            if(!mode)return {ready:false,reason:'mode'};
            mode.click();
            const setup=await wait(()=>document.querySelector('section footer button:not([disabled])'));
            if(!setup)return {ready:false,reason:'setup'};
            setup.click();
            const start=await wait(()=>document.querySelector('.snake-start-button'));
            if(!start)return {ready:false,reason:'start'};
            start.click();
            const word=await wait(()=>document.querySelector('.snake-current-word .stat-value'));
            if(!word)return {ready:false,reason:'word'};
            await new Promise(r=>setTimeout(r,350));
            const canvas=document.querySelector('.snake-canvas'),board=document.querySelector('.snake-board'),target=document.querySelector('.snake-current-word');
            const cr=canvas.getBoundingClientRect(),br=board.getBoundingClientRect(),tr=target.getBoundingClientRect();
            return {ready:true,clear:tr.bottom<=cr.top&&!board.contains(target)&&!board.querySelector('.snake-word-overlay'),wholeGrid:canvas.width%20===0&&canvas.height%20===0,large:cr.width>=br.width-3&&cr.height>= (innerWidth<768?380:500),height:Math.round(cr.height),boardWidth:Math.round(cr.width),noOverflow:document.documentElement.scrollWidth<=innerWidth+2,dpad:innerWidth<768?getComputedStyle(document.querySelector('.dpad')).display!=='none':getComputedStyle(document.querySelector('.dpad')).display==='none'};
          })()`,60000);
          const passed=check.ready&&check.clear&&check.wholeGrid&&check.large&&check.noOverflow&&check.dpad;
          console.log('SNAKE_BOARD '+JSON.stringify({theme,width,...check,passed}));
          scenarioResults.push({theme,width,route,scenario:'snake-board',...check,activated:!!passed,visiblePanel:!!check.ready});
          continue;
        }
        if (learningStatusAudit) {
          const check = await evaluate(`(async()=>{
            const wait=async fn=>{for(let i=0;i<100;i++){if(fn())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const ring=()=>document.querySelector('.learning-status-ring[data-state="review"]');
            if(location.pathname==='/vocabulary/by-date'){
              await wait(()=>document.querySelector('[data-date-header]'));
              await wait(()=>document.querySelector('[data-date-group-toggle]'));
              const toggle=document.querySelector('[data-date-group-toggle]');
              if(toggle?.getAttribute('aria-expanded')!=='true')toggle?.click();
              const category=()=>document.querySelector('button.w-full.flex.items-center.justify-between.gap-2.p-2.rounded-lg');
              await wait(category);
              if(!document.querySelector('.learning-status-ring'))category()?.click();
              await new Promise(r=>setTimeout(r,600));
            }
            const ready=await wait(ring);
            if(!ready)return {ready:false,location:location.pathname,ringCount:document.querySelectorAll('.learning-status-ring').length};
            const el=ring();el.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,400));
            el.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));
            const tooltip=()=>document.querySelector('.learning-status-tooltip');
            const opened=await wait(()=>tooltip()&&getComputedStyle(tooltip()).visibility==='visible');
            const rect=tooltip()?.getBoundingClientRect();
            const fits=!!rect&&rect.left>=0&&rect.top>=0&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1;
            const rows=tooltip()?.querySelectorAll('.skill-row').length===6;
            const forgotten=tooltip()?.querySelector('.forgot-row strong')?.textContent==='3';
            const score=el.querySelector('.ring-number')?.textContent==='44%';
            const style=tooltip()?getComputedStyle(tooltip()):null;
            const rgb=color=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3)};
            const neutral=color=>{const [r,g,b]=rgb(color);return Math.max(r,g,b)-Math.min(r,g,b)<=5};
            const dark=!!style&&neutral(style.backgroundColor)&&neutral(style.color)&&
              (document.documentElement.classList.contains('dark')?rgb(style.backgroundColor)[0]<45&&rgb(style.color)[0]>240:rgb(style.backgroundColor)[0]>245&&rgb(style.color)[0]<25);
            const scroll=tooltip()?.querySelector('.tooltip-scroll');
            const compact=!!rect&&rect.width<=321&&rect.height<=531&&scroll&&scroll.scrollWidth<=scroll.clientWidth+1;
            const sharedScrollbar=!!scroll&&scroll.classList.contains('scrollbar-custom')&&getComputedStyle(scroll).scrollbarWidth==='auto'&&getComputedStyle(scroll,'::-webkit-scrollbar').width==='8px';
            const fixedSummary=!!scroll&&tooltip().querySelector('.assessment').parentElement===tooltip()&&!scroll.contains(tooltip().querySelector('.assessment'))&&tooltip().querySelector('.tooltip-heading').parentElement===tooltip();
            const grade=tooltip()?.querySelector('.overall-grade')?.getAttribute('data-grade')==='2'&&tooltip()?.querySelector('.assessment')?.getAttribute('data-grade')==='2'&&tooltip()?.querySelector('.grade-scale .filled')?.parentElement.querySelectorAll('.filled').length===2&&tooltip()?.querySelector('.overall-grade')?.textContent===tooltip()?.querySelector('.final-grade')?.textContent;
            const review=!!tooltip()?.querySelector('.review-note');
            const described=el.getAttribute('aria-describedby')===tooltip()?.id;
            const untrained=!!document.querySelector('.learning-status-ring[data-state="untrained"]');
            const noOverflow=document.documentElement.scrollWidth<=innerWidth+2;
            return {ready,opened,fits,rows,forgotten,score,dark,compact,sharedScrollbar,fixedSummary,grade,review,described,untrained,noOverflow};
          })()`,30000)
          const batches=learningBatches.length>0&&learningBatches.every(ids=>ids.length<=100&&new Set(ids).size===ids.length)&&learningBatches.some(ids=>ids.length>=2);
          const first={...check,batches};
          if(check.opened && route==='/vocabulary'){
            mkdirSync(screenshotFolder,{recursive:true});
            const snap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
            writeFileSync(resolve(screenshotFolder,'learning-status-tooltip-'+width+'-'+theme+'.png'),Buffer.from(snap.data,'base64'));
          }
          const touch = await evaluate(`(async()=>{
            const wait=async fn=>{for(let i=0;i<40;i++){if(fn())return true;await new Promise(r=>setTimeout(r,50))}return false};
            const el=document.querySelector('.learning-status-ring[data-state="review"]');
            if(!el)return false;
            document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
            await wait(()=>!document.querySelector('.learning-status-tooltip'));
            el.click();
            const opened=await wait(()=>document.querySelector('.learning-status-tooltip'));
            document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));
            return opened&&await wait(()=>!document.querySelector('.learning-status-tooltip'));
          })()`);
          if(learningThemeAudit && route==='/vocabulary' && check.ready){
            const themesCheck=await evaluate(`(async()=>{
              const sleep=ms=>new Promise(r=>setTimeout(r,ms));
              const wait=async fn=>{for(let i=0;i<70;i++){if(fn())return true;await sleep(80)}return false};
              const ring=()=>document.querySelector('.learning-status-ring[data-state="review"]');
              const tip=()=>document.querySelector('.learning-status-tooltip');
              const rgb=color=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3)};
              const same=(a,b)=>rgb(a).every((x,i)=>Math.abs(x-rgb(b)[i])<=1);
              const luminance=c=>rgb(c).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
              const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
              const color=()=>getComputedStyle(ring()).color;
              const key='vocabmaster.seasonal-preview', normal=color(), cases=[];
              for(const event of ['newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','halloween','teachersDay','christmas']){
                document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
                localStorage.setItem(key,event);
                window.dispatchEvent(new StorageEvent('storage',{key,newValue:event}));
                if(!await wait(()=>document.body.dataset.seasonalEvent===event&&ring())){cases.push({event,pass:false,reason:'activation'});continue;}
                await sleep(180);
                ring().scrollIntoView({block:'center',behavior:'instant'});
                await sleep(250);
                ring().click();
                if(!await wait(()=>tip()&&getComputedStyle(tip()).visibility==='visible')){cases.push({event,pass:false,reason:'tooltip'});continue;}
                const css=getComputedStyle(tip()), rcss=getComputedStyle(ring()), body=getComputedStyle(document.body);
                const accent=body.getPropertyValue('--seasonal-accent').trim();
                const ink=document.documentElement.classList.contains('dark')?'white':'black';
                const palette=['--practice-one','--seasonal-fir','--seasonal-gold','--seasonal-teal'].map((name,i)=>body.getPropertyValue(name).trim()||body.getPropertyValue(['--practice-one','--practice-two','--practice-three','--practice-four'][i]).trim());
                const mix=(c,n)=>'color-mix(in srgb,'+c+' '+n+'%,'+ink+')';
                const tone=mix(accent,44),fill=mix(accent,80);
                const tokens=['--panel-a','--panel-b','--panel-c','--panel-d'].map(n=>css.getPropertyValue(n).trim());
                const colors=Array.from(tip().querySelectorAll('.rating-grid strong')).map(el=>getComputedStyle(el).color);
                const expected=[palette[0],palette[2],palette[1],palette[3]];
                const shared=!!accent&&palette.every(Boolean)&&tokens.every((c,i)=>same(c,palette[i]))&&same(rcss.color,tone)&&same(getComputedStyle(ring().querySelector('.ring-value')).stroke,fill)&&same(getComputedStyle(tip().querySelector('.tooltip-score')).color,mix(palette[0],44))&&same(getComputedStyle(tip().querySelector('.hero-value')).stroke,palette[1])&&colors.every((c,i)=>same(c,mix(expected[i],46)))&&new Set(colors.map(c=>rgb(c).join(','))).size>=3;
                const scroll=tip().querySelector('.tooltip-scroll');
                const scrollbar=!!scroll&&getComputedStyle(scroll).scrollbarWidth==='auto'&&getComputedStyle(scroll,'::-webkit-scrollbar').width==='8px'&&getComputedStyle(scroll,'::-webkit-scrollbar-thumb').backgroundImage.includes('linear-gradient');
                const footerVisible=tip().querySelector('.assessment').getBoundingClientRect().bottom<=tip().getBoundingClientRect().bottom+1;
                const rect=tip().getBoundingClientRect();
                const fits=rect.left>=0&&rect.top>=0&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1;
                const base=css.backgroundColor;
                const legible=contrast(css.color,base)>=4.5&&contrast(getComputedStyle(tip().querySelector('.final-grade')).color,base)>=4.5&&contrast(rcss.color,rcss.backgroundColor)>=4.5&&Array.from(tip().querySelectorAll('.rating-grid strong')).every(el=>contrast(getComputedStyle(el).color,getComputedStyle(el.parentElement).backgroundColor)>=4.5);
                const intact=tip().querySelector('.forgot-row strong')?.textContent==='3'&&tip().querySelector('.assessment')?.getAttribute('data-grade')==='2';
                const changed=!same(color(),normal);
                cases.push({event,pass:shared&&fits&&legible&&intact&&changed&&scrollbar&&footerVisible,shared,fits,legible,intact,changed,scrollbar,footerVisible});
              }
              document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
              localStorage.removeItem(key);
              window.dispatchEvent(new StorageEvent('storage',{key,newValue:null}));
              const restored=await wait(()=>!document.body.dataset.seasonalEvent&&same(color(),normal));
              return {cases,restored,passed:cases.every(c=>c.pass)&&restored};
            })()`,90000);
            console.log('LEARNING_THEME '+JSON.stringify({theme,width,...themesCheck}));
            first.seasonalPalette=themesCheck.passed===true;
          }
          const passed=Object.values(first).every(v=>v===true)&&touch===true;
          const result={theme,width,route,scenario:'vocabulary-learning-status',...first,touch,activated:passed,visiblePanel:check.opened===true};
          console.log('LEARNING_STATUS '+JSON.stringify(result));
          scenarioResults.push(result);
          continue;
        }
        if (datePaginationAudit && route === '/vocabulary/by-date') {
          const check = await evaluate(`(async () => {
            const wait = async f => { for (let i = 0; i < 250; i++) { if (f()) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
            const wrapper = () => document.querySelector('.vocabulary-date-pagination');
            const count = () => document.querySelectorAll('[data-date-header]').length;
            if (!await wait(() => wrapper()?.querySelector('nav') && count() === 5)) return { ready: false, path: location.pathname, count: count(), header: document.querySelector('h1')?.textContent };
            const nav = wrapper().querySelector('nav');
            const key = 'vocabmaster.seasonal-preview';
            localStorage.setItem(key, 'christmas');
            window.dispatchEvent(new StorageEvent('storage', { key, newValue: 'christmas' }));
            const themed = await wait(() => document.body.dataset.seasonalEvent === 'christmas');
            const buttons = [...nav.querySelectorAll('button')];
            const numberButtons = buttons.filter(b => /^[0-9]+$/.test(b.textContent.trim()));
            const originalControls = buttons.length === 6 && numberButtons.map(b => b.textContent.trim()).join(',') === '1,2';
            const outerBorderless = parseFloat(getComputedStyle(wrapper()).borderTopWidth) === 0 && getComputedStyle(wrapper()).boxShadow === 'none';
            const navStyle = getComputedStyle(nav);
            const framelessNav = parseFloat(navStyle.borderTopWidth) === 0 && navStyle.backgroundColor === 'rgba(0, 0, 0, 0)';
            const activeButton = nav.querySelector('button[aria-current="page"]');
            const floatingMarker = Boolean(activeButton && getComputedStyle(activeButton, '::before').transform !== 'none');
            const hiddenStatus = wrapper().querySelector('[role="status"]').classList.contains('sr-only');
            const next = nav.querySelector('button[aria-label="Next page"]');
            const last = nav.querySelector('button[aria-label="Last page"]');
            const previous = nav.querySelector('button[aria-label="Previous page"]');
            const first = nav.querySelector('button[aria-label="First page"]');
            const firstState = first.disabled && previous.disabled && !next.disabled && !last.disabled;
            next.click();
            const nextPage = await wait(() => count() === 4 && next.disabled && last.disabled && !first.disabled && !previous.disabled);
            previous.click();
            const previousPage = await wait(() => count() === 5 && previous.disabled);
            last.click();
            const lastPage = await wait(() => count() === 4 && last.disabled);
            first.click();
            const firstPage = await wait(() => count() === 5 && first.disabled);
            numberButtons[1]?.click();
            const numberPage = await wait(() => count() === 4);
            const fits = nav.getBoundingClientRect().right <= innerWidth && nav.getBoundingClientRect().left >= 0;
            return { originalControls, outerBorderless, framelessNav, floatingMarker, hiddenStatus, firstState, nextPage, previousPage, lastPage, firstPage, numberPage, themed, fits };
          })()`);
          console.log('DATE_PAGINATION ' + theme + ' ' + width + ' ' + JSON.stringify(check));
          if (!check || !Object.values(check).every(Boolean)) throw new Error('Date pagination check failed');
        }
        if (dateProgressAudit && route === '/vocabulary/by-date') {
          const check = await evaluate(`(async () => {
            const sleep = ms => new Promise(r => setTimeout(r, ms));
            const wait = async f => { for (let i = 0; i < 100; i++) { if (f()) return true; await sleep(70); } return false; };
            const rings = () => [...document.querySelectorAll('button[data-date-progress-level]')];
            const panel = () => document.querySelector('.date-group-progress-panel');
            if (!await wait(() => rings().length === 4)) return { rendered: false, path: location.pathname, count: rings().length, heading: document.querySelector('h1')?.textContent?.trim(), body: document.body.innerText.slice(0, 240) };
            const [first] = rings();
            const shell = first.closest('.date-group-header-surface');
            const toggle = shell.querySelector('[data-date-group-toggle]');
            const classicCalendar = Boolean(shell.querySelector('.calendar-card .calendar-fold') &&
              getComputedStyle(shell.querySelector('.calendar-header')).backgroundImage.startsWith('linear-gradient') &&
              getComputedStyle(shell.querySelector('.calendar-body')).backgroundImage.startsWith('linear-gradient'));
            const before = rings().map(r => getComputedStyle(r).color);
            const levels = rings().map(r => r.dataset.dateProgressLevel).join(',') === 'starting,minimum,target,above';
            const arcs = rings().map(r => r.querySelector('[pathLength]')?.getAttribute('stroke-dasharray')).join(',') === '40 100,50 100,100 100,100 100';
            const fit = document.documentElement.scrollWidth <= innerWidth + 2 &&
              rings().every(r => {
                const box = r.getBoundingClientRect();
                const surface = r.closest('.date-group-header-surface');
                const line = surface.getBoundingClientRect();
                const outer = surface.closest('[data-date-header]').getBoundingClientRect();
                const bg = surface.querySelector('[data-date-group-background]').getBoundingClientRect();
                const arrow = surface.querySelector('[data-date-group-chevron]').getBoundingClientRect();
                const date = surface.querySelector('[data-date-group-toggle]').getBoundingClientRect();
                const topic = surface.querySelector('[data-date-group-topic]').getBoundingClientRect();
                const centerAligned = Math.abs((topic.left + topic.right) / 2 - (line.left + line.right) / 2) <= 1;
                const separated = innerWidth >= 768
                  ? date.right < topic.left && topic.right < box.left
                  : topic.bottom < Math.min(date.top, box.top);
                const requiredPadding = innerWidth >= 1024 ? 24 : innerWidth >= 640 ? 20 : 14;
                const requiredY = innerWidth >= 1024 ? 18 : innerWidth >= 640 ? 16 : 14;
                const breathingRoom = date.left - line.left >= requiredPadding - 1 && line.right - arrow.right >= requiredPadding - 1 &&
                  Math.min(date.top, topic.top, box.top) - line.top >= requiredY - 1 &&
                  line.bottom - Math.max(date.bottom, topic.bottom, box.bottom) >= requiredY - 1;
                return centerAligned && separated && breathingRoom && box.width >= 44 && box.left >= line.left && box.right <= bg.left + 1 && bg.right <= arrow.left + 1 &&
                  arrow.right <= line.right && Math.abs(line.left - outer.left) <= 1 && Math.abs(line.right - outer.right) <= 1;
              });
            first.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
            const hover = await wait(() => !!panel());
            const normalSurface = panel() && getComputedStyle(panel()).backgroundColor;
            const popupFits = !!panel() && panel().getBoundingClientRect().left >= 8 && panel().getBoundingClientRect().right <= innerWidth - 8;
            first.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
            const hoverCloses = await wait(() => !panel());
            first.click();
            const tap = await wait(() => !!panel()) && toggle.getAttribute('aria-expanded') === 'false';
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            const escape = await wait(() => !panel());
            toggle.click();
            const expand = await wait(() => toggle.getAttribute('aria-expanded') === 'true');
            const topic = shell.querySelector('[data-date-group-topic]');
            topic.click();
            const editor = await wait(() => !!shell.querySelector('form input[type="text"]') && !!shell.querySelector('.date-group-editor-icon button'));
            const form = shell.querySelector('form');
            const input = form?.querySelector('input[type="text"]');
            const atom = shell.getBoundingClientRect();
            const editingBox = form?.getBoundingClientRect();
            const editingInput = input?.getBoundingClientRect();
            const edIcon = form?.querySelector('.date-group-editor-icon')?.getBoundingClientRect();
            const edColor = form?.querySelector('.date-group-editor-color')?.getBoundingClientRect();
            const edButtons = form?.querySelector('.date-group-editor-actions')?.getBoundingClientRect();
            const editorArrangement = Boolean(editingInput && edIcon && edColor && edButtons &&
              (innerWidth < 360
                ? editingInput.bottom < edIcon.top && Math.abs(edIcon.top - edButtons.top) <= 2
                : edIcon.right <= edColor.left && edColor.right < editingInput.left &&
                  editingInput.right < edButtons.left && Math.abs(editingInput.top - edButtons.top) <= 4));
            if (!editorArrangement) return { editorArrangement: false, geometry: { input: editingInput, icon: edIcon, color: edColor, buttons: edButtons } };
            const editorCompact = Boolean(editingBox && editingInput && editingBox.width <= 310 && editingInput.width <= 170 &&
              Math.abs((editingBox.left + editingBox.right) / 2 - (atom.left + atom.right) / 2) <= 1 &&
              editingBox.width < atom.width - 30 && form.scrollWidth <= form.clientWidth + 1);
            form?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            const editorCloses = await wait(() => !!shell.querySelector('[data-date-group-topic]'));
            const bgButton = shell.querySelector('[data-date-group-background]');
            bgButton.click();
            const bgOpens = await wait(() => bgButton.getAttribute('aria-expanded') === 'true');
            document.querySelector('[class*="z-[9998]"]')?.click();
            const bgCloses = await wait(() => bgButton.getAttribute('aria-expanded') === 'false');
            const seasonal = []; const seasonalDetails = [];
            const events = ${dateLayoutAudit} ? ['halloween'] : ['newYear', 'tet', 'womensDay', 'hungKings', 'aprilMay', 'nationalDay', 'midAutumn', 'vietnamWomensDay', 'teachersDay', 'christmas', 'halloween'];
            for (const event of events) {
              const key = 'vocabmaster.seasonal-preview';
              localStorage.setItem(key, event);
              window.dispatchEvent(new StorageEvent('storage', { key, newValue: event }));
              if (!await wait(() => document.body.dataset.seasonalEvent === event)) { seasonalDetails.push({event, inactive: true}); continue; }
              await sleep(200);
              const palette = rings().map(r => getComputedStyle(r).color);
              first.click();
              if (await wait(() => !!panel())) {
                const label = panel().querySelector('.date-group-progress-tone'); seasonalDetails.push({event, palette, before, surface: getComputedStyle(panel()).backgroundColor, normalSurface, text: getComputedStyle(label).color, firstConnected: first.isConnected});
                if (new Set(palette).size === 4 && palette.some((c, i) => c !== before[i]) &&
                    getComputedStyle(panel()).backgroundColor !== normalSurface &&
                    getComputedStyle(label).color === palette[0] && getComputedStyle(toggle).outlineStyle === 'none') seasonal.push(event);
              }
              if (!panel()) seasonalDetails.push({event, popup: false, firstConnected: first.isConnected}); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
              await wait(() => !panel());
            }
            localStorage.removeItem('vocabmaster.seasonal-preview');
            if (!fit) {
              const rect = el => { const r = el.getBoundingClientRect(); return [r.left, r.right, r.width, r.height]; };
              return { fit, width: innerWidth, scrollWidth: document.documentElement.scrollWidth, geometry: rings().map(r => {
                const surface = r.closest('.date-group-header-surface');
                return [rect(r), rect(surface), rect(surface.closest('[data-date-header]')), rect(surface.querySelector('[data-date-group-background]')), rect(surface.querySelector('[data-date-group-chevron]'))];
              }) };
            }
            if (seasonal.length !== events.length) return { seasonal: false, seasonalDetails }; return { levels, arcs, fit, classicCalendar, hover, popupFits, hoverCloses, tap, escape, expand, editor, editorCompact, editorArrangement, editorCloses, bgOpens, bgCloses, seasonal: seasonal.length === events.length };
          })()`, 35000);
          if (process.argv.includes('--date-progress-screenshot')) {
            if (process.argv.includes('--date-progress-editor-screenshot')) await evaluate("document.querySelector('[data-date-group-topic]').click()");
            const clip = await evaluate(`(() => {
              const r = document.querySelector('.date-group-header-surface').getBoundingClientRect();
              return { x: r.left - 1, y: r.top + scrollY - 1, width: r.width + 2, height: r.height + 2, scale: 1 };
            })()`);
            if (clip && !clip.exception) {
              const snap = await send('Page.captureScreenshot', { format: 'jpeg', quality: 60, clip, captureBeyondViewport: true });
              mkdirSync(screenshotFolder, { recursive: true });
              writeFileSync(resolve(screenshotFolder, (process.argv.includes('--date-progress-editor-screenshot') ? 'date-editor-' : 'date-progress-') + width + '-' + theme + '.jpg'), Buffer.from(snap.data, 'base64'));
            }
          }
          console.log('DATE_PROGRESS ' + theme + ' ' + width + ' ' + JSON.stringify(check));
          if (!check || !Object.values(check).every(Boolean)) throw new Error('Date group progress did not pass: ' + JSON.stringify({errors, consoleWarnings: consoleWarnings.slice(-8)}));
        }
        const entry={route,width,theme,...m}
        results.push(entry)
        if (width <= 390 && screenshots.has(route)) {
          mkdirSync(screenshotFolder,{recursive:true})
          const name = (route==='/'?'home':route.slice(1).replaceAll('/','-'))+'-'+width+'-'+theme+'.png'
          const snap = await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
          writeFileSync(resolve(screenshotFolder,name),Buffer.from(snap.data,'base64'))
        }
        if((m?.scrollWidth||0)>width+2 || (m?.overflowing?.length||0)>0)
          console.log('OVERFLOW '+theme+' '+width+' '+route+' scroll='+m.scrollWidth+' off='+m.overflowing.map(x=>x.node).slice(0,3).join('|'))
        if (seasonalAudit && route === '/profile') {
          const checks = await evaluate(`(async () => {
            const wait = async f => { for(let i=0;i<150;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false };
            const preview=()=>document.querySelector('[data-seasonal-preview-action]');
            const trigger=()=>document.querySelector('[aria-labelledby="seasonal-preferences-title"] button[aria-haspopup="listbox"]');
            const list=()=>[...document.querySelectorAll('[role="listbox"] [role="option"]')];
            const results=[];
            if(!await wait(()=>preview()&&trigger()))return {ready:false,results};
            for(let index=0;index<11;index++){
              document.querySelector('[data-seasonal-preview-exit]')?.click();
              await wait(()=>!document.body.dataset.seasonalEvent);
              let opened=false;
              for(let retry=0;retry<5&&!opened;retry++){
                trigger().scrollIntoView({block:'center',behavior:'instant'});
                await new Promise(r=>setTimeout(r,500));
                if(trigger().getAttribute('aria-expanded')!=='true')trigger().click();
                for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,80));if(list().length===11&&trigger().getAttribute('aria-expanded')==='true'){opened=true;break}}
              }
              if(!opened)return {ready:false,results,options:list().length,rect:trigger().getBoundingClientRect().toJSON()};
              list()[index].click();
              await wait(()=>!document.querySelector('[role="listbox"]'));
              preview().click();
              await wait(()=>document.body.dataset.seasonalEvent && document.querySelector('.seasonal-footer-scene img')?.complete && document.querySelector('.seasonal-hero-secondary')?.complete && document.querySelector('.seasonal-particle'));
              window.scrollTo({top:0,behavior:'instant'});
              await wait(()=>Math.abs(document.querySelector('.seasonal-header').getBoundingClientRect().top)<1);
              await wait(()=>document.querySelector('.seasonal-hero-art')?.naturalWidth>0);
              const footer=document.querySelector('.seasonal-footer');
              const orig=document.querySelector('.seasonal-hero-art');
              const scene=document.querySelector('.seasonal-hero-secondary');
              const footerArt=document.querySelector('.seasonal-footer-scene img');
              const particles=[...document.querySelectorAll('.seasonal-particle')].filter(p=>getComputedStyle(p).display!=='none');
              await new Promise(r=>setTimeout(r,350));
              const frame=document.querySelector('.seasonal-frame');
              const edges=[...document.querySelectorAll('.seasonal-frame-edge')];
              const logos=[...document.querySelectorAll('.seasonal-header .app-brand-link,.seasonal-footer .app-brand-link')];
              const mobileVerticalArt=innerWidth<=767;
              const isSide=e=>e.matches('.seasonal-frame-left,.seasonal-frame-right');
              const frameOk=!!frame&&getComputedStyle(frame).pointerEvents==='none'&&edges.length===4&&edges.every(e=>{
                const bg=getComputedStyle(e).backgroundImage;
                return bg.includes('/decorated-frames/')&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
              })&&(await Promise.all(edges.map(async e=>{
                const image=new Image();
                image.src=getComputedStyle(e).backgroundImage.slice(4,-1).replaceAll('"','');
                try { await image.decode(); return isSide(e)?image.naturalHeight>image.naturalWidth:image.naturalWidth>image.naturalHeight; }
                catch { return false; }
              }))).every(Boolean);
              const shell=document.querySelector('.app-shell');
              const header=document.querySelector('.seasonal-header');
              const shellStyle=getComputedStyle(shell);
              const frameRect=frame?.getBoundingClientRect();
              const near=(a,b)=>Math.abs(a-b)<1.1;
              const edgeRects=edges.map(e=>e.getBoundingClientRect());
              const sideOverscan = mobileVerticalArt
                ? [edgeRects[1],edgeRects[3]].every(r=>r.top<=-128&&r.bottom>=innerHeight+128)
                : near(edgeRects[1]?.right,innerWidth)&&near(edgeRects[3]?.left,0);
              const flush=!!frameRect&&[shellStyle.paddingTop,shellStyle.paddingRight,shellStyle.paddingBottom,shellStyle.paddingLeft,getComputedStyle(header).top].every(v=>v==='0px')&&near(frameRect.left,0)&&near(frameRect.top,0)&&near(frameRect.right,innerWidth)&&near(frameRect.bottom,innerHeight)&&near(edgeRects[0]?.top,0)&&near(edgeRects[0]?.left,0)&&near(edgeRects[0]?.right,innerWidth)&&sideOverscan&&near(edgeRects[2]?.bottom,innerHeight)&&near(edgeRects[1]?.right,innerWidth)&&near(edgeRects[3]?.left,0)&&near(header.getBoundingClientRect().left,0)&&near(footer.getBoundingClientRect().left,0)&&near(header.getBoundingClientRect().width,innerWidth)&&near(footer.getBoundingClientRect().width,innerWidth);
              const artworkOnly=edges.every(e=>{
                const bg=getComputedStyle(e), side=isSide(e);
                return bg.backgroundColor==='rgba(0, 0, 0, 0)'&&bg.backgroundImage.startsWith('url(')&&
                  bg.backgroundRepeat===(side?'repeat-y':'repeat-x')&&bg.backgroundSize===(side?'100% auto':'auto 100%')&&
                  bg.pointerEvents==='none'&&bg.position==='fixed'&&
                  (!mobileVerticalArt||!side||(bg.contain.includes('paint')&&bg.transform!=='none'));
              });
              const headerInner=header.querySelector('.seasonal-header-inner');
              const headBox=headerInner.getBoundingClientRect();
              const brandBox=logos[0]?.getBoundingClientRect();
              const headerSafe=headBox.top>=edgeRects[0].bottom-.5&&headBox.left>=edgeRects[3].right-.5&&headBox.right<=edgeRects[1].left+.5&&brandBox.top>=edgeRects[0].bottom+6;
              // Regression: the bottom garland must stay below BackToTop while scrolling.
              // Run this at several viewport heights to cover mobile toolbar sizes.
              let framePinnedOnScroll=true;
              const maxScroll=Math.max(0,document.documentElement.scrollHeight-innerHeight);
              for(const y of (document.body.dataset.seasonalEvent==='christmas' ? [0,Math.min(150,maxScroll),Math.min(500,maxScroll),maxScroll] : [])) {
                window.scrollTo({top:y,behavior:'instant'});
                await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
                const bottomRail=document.querySelector('.seasonal-frame-bottom');
                const railRect=bottomRail?.getBoundingClientRect();
                const leftRect=document.querySelector('.seasonal-frame-left')?.getBoundingClientRect();
                const rightRect=document.querySelector('.seasonal-frame-right')?.getBoundingClientRect();
                const backButton=document.querySelector('#app-floating-actions .app-floating-action--right');
                const buttonRect=backButton?.getBoundingClientRect();
                if(!bottomRail||getComputedStyle(bottomRail).position!=='fixed'||
                   !near(railRect.bottom,innerHeight)||
                   (mobileVerticalArt && !(leftRect.top<=-128&&rightRect.top<=-128&&leftRect.bottom>=innerHeight+128&&rightRect.bottom>=innerHeight+128))||
                   (!mobileVerticalArt && (!near(leftRect.bottom,innerHeight)||!near(rightRect.bottom,innerHeight)))||
                   (buttonRect&&buttonRect.bottom>railRect.top+1)) framePinnedOnScroll=false;
              }
              if(document.body.dataset.seasonalEvent==='christmas') {
                window.scrollTo({top:0,behavior:'instant'});
                await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
              }
              footer.scrollIntoView({block:'end',behavior:'instant'});
              await wait(()=>Math.abs(footer.getBoundingClientRect().bottom-innerHeight)<2);
              await wait(()=>{
                const b=footer.querySelector('.seasonal-footer-bottom')?.getBoundingClientRect();
                return !!b&&footer.getBoundingClientRect().bottom-b.bottom>=edgeRects[2].height-.5;
              });
              const bottom=footer.querySelector('.seasonal-footer-bottom')?.getBoundingClientRect();
              const footRect=footer.getBoundingClientRect();
              const footerSafe=!!bottom&&footRect.bottom-bottom.bottom>=edgeRects[2].height-.5&&bottom.left>=edgeRects[3].right-.5&&bottom.right<=edgeRects[1].left+.5;
              const footDebug=footerSafe?undefined:{bottom:bottom?.toJSON(),footer:footRect.toJSON(),edge:edgeRects[2].toJSON(),padding:getComputedStyle(footer).padding};
              const logoOk=logos.length===2&&logos.every(e=>getComputedStyle(e).boxShadow==='none'&&getComputedStyle(e).textDecorationLine==='none')&&logos[0].querySelector('svg path')?.getAttribute('d')===logos[1].querySelector('svg path')?.getAttribute('d');
              results.push({frameOk,flush,artworkOnly,headerSafe,footerSafe,framePinnedOnScroll,footDebug,logoOk,id:document.body.dataset.seasonalEvent,footerBg:footer&&getComputedStyle(footer).backgroundColor,original:!!orig?.naturalWidth&&orig.src.includes('.webp'),supplement:!!scene?.naturalWidth&&!!footerArt?.naturalWidth,particles:particles.length,overflow:document.documentElement.scrollWidth>innerWidth+2});
            }
            // Real SPA navigation keeps the active preview and exercises vocabulary tabs.
            const vocabLink=document.querySelector('.seasonal-header a[href="/vocabulary"], .seasonal-footer a[href="/vocabulary"]');
            vocabLink?.click();
            const tabsReady=await wait(()=>document.querySelector('.vocab-tabs-wrapper .app-choice-tab'));
            const tabButtons=[...document.querySelectorAll('.vocab-tabs-wrapper .app-choice-tab')];
            const checkTabs=()=>{const buttons=[...document.querySelectorAll('.vocab-tabs-wrapper .app-choice-tab')];return buttons.length>1&&buttons.filter(b=>b.getAttribute('aria-pressed')==='true').length===1&&buttons.every(b=>{
              const s=getComputedStyle(b,'::after'), transform=new DOMMatrixReadOnly(s.transform);
              const active=b.getAttribute('aria-pressed')==='true';
              return (b.classList.contains('vocabulary-tab-main')?Math.abs(b.getBoundingClientRect().height-36)<.5&&getComputedStyle(b).flexDirection==='row':b.getBoundingClientRect().height<=54)&&(active?s.content!=='none'&&s.position==='absolute'&&s.top==='0px'&&transform.m42<0&&getComputedStyle(b).overflow==='visible'&&s.pointerEvents==='none':s.content==='none'||s.content==='normal');
            });};
            const initialTabs=!!tabsReady&&checkTabs();
            const nextTab=tabButtons.find(b=>b.getAttribute('aria-pressed')==='false');
            nextTab?.click();
            await wait(()=>nextTab?.getAttribute('aria-pressed')==='true');
            const tabsOutside=initialTabs&&nextTab?.getAttribute('aria-pressed')==='true'&&checkTabs();
            document.querySelector('[data-seasonal-preview-exit]')?.click();
            await wait(()=>!document.body.dataset.seasonalEvent);
            return {ready:true,tabsOutside,cleared:!document.body.dataset.seasonalEvent&&!document.querySelector('.seasonal-frame'),results};
          })()`,120000);
          const expectedBg=theme==='dark'?'rgb(0, 0, 0)':'rgb(255, 255, 255)';
          const activated=checks?.ready===true && checks.tabsOutside===true && checks.cleared===true && new Set(checks.results.map(r=>r.id)).size===11 && checks.results.every(r=>r.footerBg===expectedBg && r.original && r.supplement && r.particles>0 && r.frameOk && r.flush && r.artworkOnly && r.headerSafe && r.footerSafe && r.framePinnedOnScroll && r.logoOk && !r.overflow);
          scenarioResults.push({theme,width,route,scenario:'seasonal-all-previews',activated,visiblePanel:activated,...checks});
          console.log('SEASONAL '+theme+' '+width+' '+JSON.stringify({activated,...checks}));
          continue;
        }
        if (defaultLocaleAudit && route === '/login') {
          const initial = await evaluate(`(async () => {
            const wait=async f=>{for(let i=0;i<50;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const root=()=>document.querySelector('[data-language-switcher]');
            const ready=await wait(()=>root()?.querySelector('button'));
            if(!ready)return {ready:false};
            const defaultEnglish=document.documentElement.lang==='en' && !!root().querySelector('.fi-us');
            root().querySelector('button').click();
            await wait(()=>root().querySelectorAll('[data-language-code]').length===4);
            const options=()=>[...root().querySelectorAll('[data-language-code]')];
            const ordered=options().map(x=>x.dataset.languageCode).join(',')==='en,vi,ko,zh-CN';
            const selected=options()[0]?.getAttribute('aria-pressed')==='true';
            options()[1]?.click();
            await wait(()=>document.documentElement.lang==='vi');
            const saved=localStorage.getItem('locale')==='vi'&&document.documentElement.lang==='vi';
            return {ready,defaultEnglish,ordered,selected,saved};
          })()`)
          await send('Page.navigate',{url:base+route},30000)
          await pause(1100)
          const persisted=await evaluate("document.documentElement.lang==='vi' && localStorage.getItem('locale')==='vi'")
          scenarioResults.push({theme,width,route,scenario:'default-language-order',activated:Object.values(initial).every(v=>v===true)&&persisted,visiblePanel:initial.ordered===true,...initial,persisted})
        }
        if (width <= 390 && route === '/login') {
          let linkWorks = false
          for (let attempt = 0; attempt < 12 && !linkWorks; attempt++) {
            linkWorks = await evaluate("Boolean(document.querySelector('a[href=\"/forgot-password\"]'))")
            if (!linkWorks) await pause(150)
          }
          scenarioResults.push({theme,width,route,scenario:'forgot-password-link',visiblePanel:linkWorks})
        }
        if (width <= 390 && route === '/forgot-password') {
          const enter = async (selector, value) => evaluate(`(() => {
            const field=document.querySelector(${JSON.stringify(selector)});
            if (!field) return false;
            const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
            setter.call(field,${JSON.stringify(value)});
            field.dispatchEvent(new Event('input',{bubbles:true}));
            return true;
          })()`)
          const emailEntered = await enter('input[name="email"]','audit@example.invalid')
          await evaluate("document.querySelector('form')?.requestSubmit()")
          await pause(350)
          const otpReady = await evaluate("Boolean(document.querySelector('input[name=\"one-time-code\"]'))")
          let successVisible = false
          if (otpReady) {
            await enter('input[name="one-time-code"]','123456')
            await enter('input[name="new-password"]','a-new-password-strong')
            await enter('input[name="confirm-password"]','a-new-password-strong')
            await evaluate("document.querySelector('form')?.requestSubmit()")
            await pause(350)
            successVisible = await evaluate("Boolean(document.querySelector('a[href=\"/login\"].bg-gradient-to-r'))")
          }
          const detail=await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          scenarioResults.push({theme,width,route,scenario:'forgot-password-3-steps',activated:emailEntered&&otpReady,visiblePanel:successVisible,...detail})
        }

        if (uploadAudit && route === '/vocabulary') {
          tabRequests.length=0;
          const result=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<70;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const modal=()=>document.querySelector('#vocabulary-tab-editor');
            const add=()=>document.querySelector('[data-tab-create]');
            const ready=await wait(()=>add());
            if(!ready)return {ready:false};
            const pick=()=>{
              const data=new DataTransfer();
              const canvas=document.createElement('canvas');canvas.width=canvas.height=2;
              const bytes=Uint8Array.from(atob(canvas.toDataURL().split(',')[1]),c=>c.charCodeAt(0));
              data.items.add(new File([bytes],'icon.png',{type:'image/png'}));
              const input=modal().querySelector('input[type="file"]');
              input.files=data.files; input.dispatchEvent(new Event('change',{bubbles:true}));
            };
            add().click();await wait(()=>modal());pick();
            document.querySelector('[role="dialog"] header button').click();
            const cancelled=await wait(()=>!modal());
            add().click();await wait(()=>modal());pick();pick();
            const name=modal().querySelector('input[type="text"]');
            name.value='Uploaded icon';name.dispatchEvent(new Event('input',{bubbles:true}));
            await wait(()=>!document.querySelector('button[form="vocabulary-tab-editor"]').disabled);
            document.querySelector('button[form="vocabulary-tab-editor"]').click();
            const saved=await wait(()=>!modal()&&document.body.innerText.includes('Uploaded icon'));
            const active=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='English');
            active?.click();
            const edit=()=>document.querySelector('[data-tab-edit]');
            const editable=await wait(()=>edit());edit()?.click();
            const editing=await wait(()=>modal());
            if(!editing)return {ready,cancelled,saved,editable,editing};
            pick();
            document.querySelector('button[form="vocabulary-tab-editor"]').click();
            const updated=await wait(()=>!modal());
            return {ready,cancelled,saved,editable,editing,updated};
          })()`,45000)
          const atomic=tabRequests.length===2&&tabRequests[0].method==='POST'&&tabRequests[1].method==='PATCH'&&tabRequests.every(x=>x.body.iconData?.startsWith('data:image/png;base64,'));
          scenarioResults.push({theme,width,route,scenario:'tab-upload-atomic',...result,atomic,activated:Object.values(result).every(v=>v===true)&&atomic,visiblePanel:result.saved===true});
          continue;
        }
        if (synonymAudit && route === '/vocabulary') {
          const check=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<75;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const root=()=>document.querySelector('[data-word-switcher]');
            const trigger=()=>root()?.querySelector('[data-synonym-switch] button');
            const ready=await wait(()=>trigger());
            if(!ready)return {ready:false};
            const original=root().querySelector('[data-displayed-word]').textContent.trim()==='architecture';
            trigger().scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,350));trigger().click();
            await wait(()=>document.querySelector('[role="option"]'));
            const list=document.querySelector('[role="listbox"]');
            await wait(()=>list.style.maxHeight&&list.scrollHeight>list.clientHeight);
            const fourth=list.children[3], fifth=list.children[4];
            const cap=!!fourth&&!!fifth&&list.clientHeight<=fourth.getBoundingClientRect().bottom-list.getBoundingClientRect().top+list.scrollTop+1&&list.scrollHeight>list.clientHeight;
            list.scrollTop=list.scrollHeight;
            await new Promise(r=>setTimeout(r,150));
            const last=list.lastElementChild;
            const scrolled=!!last&&list.scrollTop>0&&last.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom+1&&document.contains(list);
            list.scrollTop=0;
            [...document.querySelectorAll('[role="option"]')].find(b=>b.querySelector('span')?.textContent.trim()==='design')?.click();
            const switched=await wait(()=>root()?.querySelector('[data-displayed-word]')?.textContent.trim()==='design');
            await wait(()=>!trigger()?.disabled);
            const ipa=root()?.querySelector('[data-displayed-ipa]')?.textContent.trim()==='/design/';
            const posChanged=root()?.querySelector('[data-part-of-speech]')?.textContent.trim()==='Verb';
            const meaningChanged=document.body.innerText.includes('design-specific-meaning');
            const voice=root()?.querySelector('[data-synonym-speak]')?.getAttribute('aria-label')?.endsWith(': design');
            await new Promise(r=>setTimeout(r,250)); trigger()?.click();await wait(()=>document.querySelector('[role="option"]'));
            [...document.querySelectorAll('[role="option"]')].find(b=>b.querySelector('span')?.textContent.trim()==='architecture')?.click();
            const returned=await wait(()=>root()?.querySelector('[data-displayed-word]')?.textContent.trim()==='architecture');
            await wait(()=>!trigger()?.disabled);
            const fit=root().scrollWidth<=root().clientWidth+1;
            const modal=()=>document.querySelector('form[id^="vocabulary-form-"]');
            document.querySelector('button.add-button')?.click();
            const opened=await wait(()=>modal());
            if(!opened)return {ready,original,switched,ipa,voice,returned,fit,opened};
            const set=(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));};
            const inputs=modal().querySelectorAll('input[required]');
            set(inputs[0],'audit-happy');set(inputs[1],'/happy/');set(inputs[2],'happy meaning');
            const section=[...modal().querySelectorAll('section>button')].find(b=>b.textContent.includes('Synonyms'));
            section?.click();await wait(()=>document.querySelector('[data-synonym-editor]'));
            const editor=()=>document.querySelector('[data-synonym-editor]');
            [...editor().querySelectorAll('button')].find(b=>b.textContent.includes('Add synonym'))?.click();
            await wait(()=>editor().querySelector('input'));
            set(editor().querySelectorAll('input')[0],'joyful');await new Promise(r=>setTimeout(r,150));set(editor().querySelectorAll('input')[1],'/joyful/');await new Promise(r=>setTimeout(r,450));
            set(editor().querySelector('[data-synonym-meaning]'),'joyful-specific-meaning');await new Promise(r=>setTimeout(r,150));
            const pos=editor().querySelector('[data-synonym-pos] button');pos.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,300));pos.click();await wait(()=>document.querySelector('[role="option"]'));[...document.querySelectorAll('[role="option"]')].find(b=>b.textContent.trim()==='Adjective')?.click();await new Promise(r=>setTimeout(r,250));
            const add=()=>[...editor().querySelectorAll('button')].find(b=>b.textContent.includes('Add synonym'));
            const editorList=()=>editor().querySelector('[data-synonym-editor-list]');
            for(let i=1;i<5;i++){add()?.click();await wait(()=>editorList().children.length===i+1);set(editorList().lastElementChild.querySelector('input'),'Extra synonym '+i);await new Promise(r=>setTimeout(r,150));}
            await wait(()=>editorList().scrollHeight>editorList().clientHeight&&editorList().scrollTop>0);
            const editScroll=editorList().children.length===5&&editorList().scrollHeight>editorList().clientHeight&&editorList().scrollTop>0&&!editorList().contains(add());
            const save=document.querySelector('[data-vocabulary-save]');
            save?.click();
            const saved=await wait(()=>!modal()&&[...document.querySelectorAll('[data-displayed-word]')].some(el=>el.textContent.trim()==='audit-happy'));
            const edit=document.querySelector('[data-vocabulary-edit]');
            edit?.click();const editing=await wait(()=>modal());
            if(!editing)return {ready,original,switched,ipa,voice,returned,fit,opened,saved,editing};
            const syn=[...modal().querySelectorAll('section>button')].find(b=>b.textContent.includes('Synonyms'));
            syn?.click();await wait(()=>editor()?.querySelector('input'));
            const loaded=editor()?.querySelector('input')?.value==='design';
            if(loaded){set(editor().querySelectorAll('input')[1],'/updated/');await new Promise(r=>setTimeout(r,450));}
            document.querySelector('[data-vocabulary-save]')?.click();
            const edited=await wait(()=>!modal());
            return {ready,original,switched,ipa,voice,returned,fit,opened,saved,editing,loaded,edited,posChanged,cap,scrolled,editScroll,meaningChanged};
          })()`,45000)
          const sent=synonymWrites.some(w=>w.word==='audit-happy'&&w.synonyms?.[0]?.word==='joyful'&&w.synonyms[0].pronunciation==='/joyful/'&&w.synonyms[0].partOfSpeech==='adjective'&&w.synonyms[0].meaning==='joyful-specific-meaning')&&words[0].synonyms[0].pronunciation==='/updated/';
          words[0].synonyms[0].pronunciation='/design/';
          const chose=await evaluate(`(async()=>{const root=document.querySelector('[data-word-switcher]');const btn=root?.querySelector('[data-synonym-switch] button');if(!btn)return false;btn.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,300));btn.click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('[role="option"]')].find(b=>b.querySelector('span')?.textContent.trim()==='design')?.click();for(let i=0;i<60;i++){if(!btn.disabled&&root.querySelector('[data-displayed-word]')?.textContent.trim()==='design')return true;await new Promise(r=>setTimeout(r,100));}return false;})()`);
          const persisted=words[0].selectedSynonym==='design';
          await send('Page.reload',{ignoreCache:true},30000);
          const restored=await evaluate(`(async()=>{for(let i=0;i<80;i++){const root=document.querySelector('[data-word-switcher]');if(root?.querySelector('[data-displayed-word]')?.textContent.trim()==='design'&&root.querySelector('[data-part-of-speech]')?.textContent.trim()==='Verb'&&document.body.innerText.includes('design-specific-meaning'))return true;await new Promise(r=>setTimeout(r,100));}return false;})()`);
          Object.assign(check,{chose,persisted,restored});
          words[0].selectedSynonym=null;
          scenarioResults.push({theme,width,route,scenario:'synonym-switch-save',...check,sent,activated:Object.values(check).every(v=>v===true)&&sent,visiblePanel:check.fit===true});
          continue;
        }
        if (synonymAudit && route === '/srs') {
          const check=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<70;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const btn=(text)=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes(text)&&!b.disabled);
            const started=await wait(()=>btn('Start smart review')||btn('Practice these words'));
            if(!started)return {started};
            (btn('Start smart review')||btn('Practice these words')).click();
            const question=await wait(()=>btn('Show answer'));
            if(!question)return {started,question};
            const hiddenBefore=!document.querySelector('[data-synonym-review]');
            btn('Show answer').click();
            const review=()=>document.querySelector('[data-synonym-review]');
            const ready=await wait(()=>review());
            if(!ready)return {started,question,hiddenBefore,ready};
            const trigger=()=>review().querySelector('button[aria-expanded]');
            const closed=trigger().getAttribute('aria-expanded')==='false'&&!review().querySelector('[data-synonym-review-list]');
            trigger().click();
            const opened=await wait(()=>review().querySelector('[data-synonym-review-list]'));
            const list=review().querySelector('[data-synonym-review-list]');
            await wait(()=>list.style.maxHeight.includes('min(')&&list.scrollHeight>list.clientHeight);
            const bounded=!!list&&list.scrollHeight>list.clientHeight&&list.clientHeight<=list.children[3].getBoundingClientRect().bottom-list.getBoundingClientRect().top+list.scrollTop+1;
            list.scrollTop=list.scrollHeight;await new Promise(r=>setTimeout(r,100));
            const scrolled=list.scrollTop>0&&list.lastElementChild.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom+1;
            const all=!!list&&list.querySelectorAll('button').length===20;
            const meanings=list.querySelector('[data-synonym-review-meaning]')?.textContent.trim()==='specific review meaning'&&list.querySelectorAll('[data-synonym-review-meaning]').length===20;
            const type=!!list&&[...list.querySelectorAll('[data-part-of-speech]')].some(x=>x.textContent.trim()==='Verb');
            const fit=review().scrollWidth<=review().clientWidth+1;
            trigger().click();
            const recollapsed=await wait(()=>trigger().getAttribute('aria-expanded')==='false'&&!review().querySelector('[data-synonym-review-list]'));
            return {started,question,hiddenBefore,ready,closed,opened,bounded,all,type,fit,recollapsed,scrolled,meanings};
          })()`,45000)
          scenarioResults.push({theme,width,route,scenario:'synonym-review-collapse',...check,activated:Object.values(check).every(v=>v===true),visiblePanel:check.fit===true});
          continue;
        }
        if (drawerAudit && route === '/vocabulary') {
          const check=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<100;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const form=()=>document.querySelector('form[id^="vocabulary-form-"]');
            const drawer=()=>document.querySelector('[data-word-drawer]');
            const field=()=>drawer()?.querySelector('[data-drawer-word]');
            const confirm=()=>drawer()?.querySelector('[data-drawer-confirm]');
            const word=()=>form()?.querySelector('input[required]');
            const set=(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))};
            const open=async()=>{form()?.querySelector('button[title="Open Word Drawing"]')?.click();return wait(()=>drawer()?.querySelector('canvas')?.getContext('2d'))};
            if(!await wait(()=>document.querySelector('button.add-button')))return {ready:false};
            document.querySelector('button.add-button').click();
            const ready=await wait(()=>form());
            if(!ready)return {ready};
            set(word(),'original');
            const opened=await open();
            if(!opened)return {ready,opened};
            const canvas=drawer().querySelector('canvas');await new Promise(r=>setTimeout(r,300));
            const initiallyDisabled=confirm().disabled;
            const rect=canvas.getBoundingClientRect(),x=rect.left+rect.width/3,y=rect.top+rect.height/3;
            for(const [type,xx,yy] of [['pointerdown',x,y],['pointermove',x+30,y+30],['pointerup',x+30,y+30]])canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:xx,clientY:yy}));
            const enabled=await wait(()=>!confirm()?.disabled);
            const staleCleared=field().value==='';
            const ctx=canvas.getContext('2d');
            const alphaCount=()=>{const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>8)n++;return n};
            const trace=()=>{for(const [type,xx,yy] of [['pointerdown',x,y],['pointermove',x+30,y+30],['pointerup',x+30,y+30]])canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:xx,clientY:yy}))};
            const tool=name=>drawer().querySelector('[data-drawer-tool="'+name+'"]');
            const background=name=>drawer().querySelector('[data-drawer-background="'+name+'"]');
            const action=name=>[...drawer().querySelectorAll('button')].find(b=>b.textContent.trim()===name);
            const size=drawer().querySelector('input[type="range"]');
            const previewPixel=async()=>{
              const img=drawer().querySelector('img[src^="data:image/png"]');
              if(!img)return null;
              await img.decode();const copy=document.createElement('canvas');copy.width=img.naturalWidth;copy.height=img.naturalHeight;
              const c=copy.getContext('2d');c.drawImage(img,0,0);
              return Array.from(c.getImageData(0,0,1,1).data).join(',');
            };
            const inkBefore=alphaCount();
            const dark=document.documentElement.classList.contains('dark');
            const backgroundPixel=dark?'0,0,0,255':'255,255,255,255';
            const canvasColor=dark?'rgb(0, 0, 0)':'rgb(255, 255, 255)';
            const themePreview=await previewPixel()===backgroundPixel;
            const inkPixel=()=>Array.from(ctx.getImageData(Math.round((x-rect.left)*canvas.width/rect.width),Math.round((y-rect.top)*canvas.height/rect.height),1,1).data);
            const defaultInkCorrect=inkPixel().slice(0,3).every(v=>v===(dark?255:0));
            const colors=await import('/src/components/common/composables/word-drawing/manager-state/drawingColors.ts');
            const palette=[...drawer().querySelectorAll('[data-drawer-color]')].map(b=>b.title);
            const paletteContrast=palette.length>=7&&palette.every(c=>colors.drawingContrast(c,dark)>=4.5);
            const ocr=await import('/src/components/common/composables/word-drawing/manager-handle/drawingRecognition.ts');
            const normalized=ocr.prepareDrawing(canvas);
            const pixels=normalized?.getContext('2d').getImageData(0,0,normalized.width,normalized.height).data;
            const ocrMask=!!pixels&&pixels.some((v,i)=>i%4===0&&v===0)&&pixels.every((v,i)=>i%4!==3||v===255);
            const custom=drawer().querySelector('[data-drawer-custom-color]');
            custom.value=dark?'#000000':'#ffffff';
            custom.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,100));
            const customContrast=colors.drawingContrast(custom.value,dark)>=4.5;
            document.documentElement.classList.toggle('dark',!dark);await new Promise(r=>setTimeout(r,150));
            const liveTheme=getComputedStyle(canvas).backgroundColor===(dark?'rgb(255, 255, 255)':'rgb(0, 0, 0)')&&inkPixel().slice(0,3).every(v=>v===(dark?0:255))&&alphaCount()===inkBefore;
            document.documentElement.classList.toggle('dark',dark);await new Promise(r=>setTimeout(r,150));
            set(size,'30');await new Promise(r=>setTimeout(r,100));
            tool('eraser').click();await new Promise(r=>setTimeout(r,100));
            trace();await new Promise(r=>setTimeout(r,100));
            const erasedTheme=inkBefore>0&&alphaCount()===0&&confirm().disabled&&getComputedStyle(canvas).backgroundColor===canvasColor;
            action('Undo').click();await new Promise(r=>setTimeout(r,100));
            const undoErase=alphaCount()===inkBefore&&!confirm().disabled;
            background('transparent').click();await new Promise(r=>setTimeout(r,100));
            const transparentPreview=await previewPixel()==='0,0,0,0'&&alphaCount()===inkBefore;
            action('Redo').click();await new Promise(r=>setTimeout(r,100));
            const redoErase=alphaCount()===0&&confirm().disabled;
            tool('brush').click();set(size,'5');await new Promise(r=>setTimeout(r,100));
            trace();await new Promise(r=>setTimeout(r,100));
            const brushRestored=alphaCount()>0&&!confirm().disabled;
            set(size,'30');tool('eraser').click();await new Promise(r=>setTimeout(r,100));
            trace();await new Promise(r=>setTimeout(r,100));
            const erasedTransparent=alphaCount()===0&&confirm().disabled&&getComputedStyle(canvas).backgroundColor==='rgba(0, 0, 0, 0)';
            trace();await new Promise(r=>setTimeout(r,100));
            const blankUnchanged=alphaCount()===0&&confirm().disabled;
            background('theme').click();tool('brush').click();set(size,'5');await new Promise(r=>setTimeout(r,100));
            const pen=(type,xx,yy,id=7,primary=true)=>canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'pen',isPrimary:primary,button:0,buttons:type==='pointerup'||type==='pointercancel'?0:1,clientX:xx,clientY:yy}));
            pen('pointerdown',x,y);
            pen('pointermove',x+20,y+20);
            const penInk=alphaCount();
            pen('pointerdown',x+70,y+10,8,false);
            pen('pointermove',x+70,y+50,8,false);
            const secondIgnored=alphaCount()===penInk;
            pen('pointercancel',x+20,y+20);
            pen('pointermove',x+70,y+70);
            await new Promise(r=>setTimeout(r,100));
            const cancelClean=penInk>0&&alphaCount()===penInk&&!confirm().disabled;
            const touchAction=getComputedStyle(canvas).touchAction==='none';
            const latin=await import('/src/components/common/composables/word-drawing/manager-handle/latinRecognition.ts');
            const selectOption=async(selector,label)=>{
              const btn=drawer().querySelector(selector+' button');
              btn.scrollIntoView({block:'center'});btn.click();
              await wait(()=>[...document.querySelectorAll('[role="option"]')].some(b=>b.textContent.trim()===label));
              [...document.querySelectorAll('[role="option"]')].find(b=>b.textContent.trim()===label)?.click();
              await new Promise(r=>setTimeout(r,200));
            };
            await selectOption('[data-drawer-language]','English');
            action('Clear Canvas').click();await new Promise(r=>setTimeout(r,100));
            const wStroke=[[0,0],[24,65],[48,4],[72,64],[96,0]];
            const drawLetter=paths=>{
              const r=canvas.getBoundingClientRect(), scale=Math.min(r.width/160,r.height/100);
              for(const path of paths){
                const point=(p,type)=>canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:9,pointerType:'touch',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:r.left+15+p[0]*scale,clientY:r.top+12+p[1]*scale}));
                point(path[0],'pointerdown');for(const p of path.slice(1))point(p,'pointermove');point(path[path.length-1],'pointerup');
              }
            };
            drawLetter([wStroke]);await new Promise(r=>setTimeout(r,100));
            drawer().querySelector('[data-drawer-recognize]').click();
            const englishW=await wait(()=>field().value==='w');
            const upper=[...drawer().querySelectorAll('[data-drawer-candidates] button')].find(b=>b.textContent.trim()==='W');
            upper?.click();await new Promise(r=>setTimeout(r,100));
            const upperW=field().value==='W';
            const separateVs=!latin.continuousW([[[0,0],[20,60],[40,0]],[[48,0],[68,60],[88,0]]]);
            const reversedW=latin.continuousW([[...wStroke].reverse()]);
            await selectOption('[data-drawer-recognition-unit]','Single character');
            action('Clear Canvas').click();await new Promise(r=>setTimeout(r,100));
            drawLetter([[[0,65],[24,0],[48,65]],[[10,39],[38,39]]]);
            await new Promise(r=>setTimeout(r,150));
            drawer().querySelector('[data-drawer-recognize]').click();
            const letterA=await wait(()=>field().value==='A');
            const letterADebug={value:field().value,options:latin.latinCandidates([[[0,65],[24,0],[48,65]],[[10,39],[38,39]]]),ui:[...drawer().querySelectorAll('[data-drawer-candidates] button')].map(b=>b.textContent.trim())};
            const alphabetSamples=[['V',[[[0,0],[25,65],[50,0]]]],['M',[[[0,65],[0,0],[30,42],[60,0],[60,65]]]],['B',[[[0,65],[0,0],[35,0],[50,16],[28,33],[0,33],[35,33],[52,49],[35,65],[0,65]]]]];
            const alphabetMatches=alphabetSamples.every(([letter,paths])=>latin.latinCandidates(paths).slice(0,3).some(c=>c.hanzi===letter));
            await selectOption('[data-drawer-recognition-unit]','Automatic');
            await selectOption('[data-drawer-language]','\u4e2d\u6587 (\u7b80\u4f53)');
            // Clear the initial test stroke; replay a two-character handwriting sample.
            [...drawer().querySelectorAll('button')].find(b=>b.textContent.trim()==='Clear Canvas')?.click();
            await new Promise(r=>setTimeout(r,100));
            const sample=[
              [[.12,.30],[.12,.49]],[[.12,.30],[.37,.30],[.37,.49]],[[.12,.49],[.37,.49]],[[.245,.17],[.245,.72]],
              [[.70,.20],[.73,.27]],[[.54,.32],[.89,.32]],[[.79,.32],[.76,.45],[.68,.54],[.55,.68]],[[.59,.32],[.65,.46],[.75,.56],[.90,.68]]
            ];
            for(const stroke of sample){
              const point=(p,type)=>canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:2,pointerType:'touch',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:rect.left+p[0]*Math.min(rect.width,rect.height*1.7),clientY:rect.top+p[1]*Math.min(rect.height,rect.width/1.7)}));
              point(stroke[0],'pointerdown');for(const p of stroke.slice(1))point(p,'pointermove');point(stroke[stroke.length-1],'pointerup');
            }
            const autoEnabled=await wait(()=>!confirm()?.disabled&&field().value==='');
            confirm().click();
            const candidates=await wait(()=>drawer()?.querySelector('[data-hanzi-candidates]'));
            const groups=[...drawer().querySelectorAll('[data-hanzi-candidates]>div')];
            const candidateDebug=groups.map(g=>[...g.querySelectorAll("button")].map(b=>b.textContent.trim().codePointAt(0).toString(16)));
            const hasChinese=groups.length===2&&groups[0].innerText.includes('\u4e2d')&&groups[1].innerText.includes('\u6587');
            const first=groups[0]&&[...groups[0].querySelectorAll('button')].find(b=>b.textContent.trim()==='\u4e2d');
            const second=groups[1]&&[...groups[1].querySelectorAll('button')].find(b=>b.textContent.trim()==='\u6587');
            first?.click();second?.click();
            const recognized=field().value==='\u4e2d\u6587';
            if(!recognized)set(field(),'\u4e2d\u6587');
            const image=canvas.toDataURL();
            drawer().querySelector('[data-drawer-mode="keyboard"]').click();await new Promise(r=>setTimeout(r,100));
            drawer().querySelector('[data-drawer-mode="draw"]').click();await new Promise(r=>setTimeout(r,100));
            const preserved=canvas.toDataURL()===image&&field().value==='\u4e2d\u6587';
            confirm().click();const applied=await wait(()=>!drawer()&&word().value==='\u4e2d\u6587');
            await new Promise(r=>setTimeout(r,350)); const reopened=await open();
            if(!reopened)return {ready,opened,initiallyDisabled,enabled,staleCleared,preserved,applied,reopened};
            drawer().querySelector('[data-drawer-mode="keyboard"]').click();await new Promise(r=>setTimeout(r,150));
            set(field(),'\u5b66\u4e60');await new Promise(r=>setTimeout(r,250));
            confirm().click();
            const keyboard=await wait(()=>!drawer()&&word().value==='\u5b66\u4e60');
            return {ready,opened,initiallyDisabled,enabled,staleCleared,preserved,applied,reopened,keyboard,englishW,upperW,separateVs,reversedW,letterA,alphabetMatches,...(!letterA?{letterADebug}:{}),secondIgnored,cancelClean,touchAction,themePreview,defaultInkCorrect,paletteContrast,ocrMask,customContrast,liveTheme,erasedTheme,undoErase,transparentPreview,redoErase,brushRestored,erasedTransparent,blankUnchanged,autoEnabled,candidates,hasChinese,recognized,...(!hasChinese?{candidateDebug}:{}),canvasSized:canvas.width>100&&canvas.height>100};
          })()`,45000)
          // Browser-dispatched touch events exercise native pointer capture, not only synthetic DOM handlers.
          const touchRect=await evaluate(`(async()=>{
            const form=document.querySelector('form[id^="vocabulary-form-"]');
            form?.querySelector('button[title="Open Word Drawing"]')?.click();
            await new Promise(r=>setTimeout(r,450));
            const canvas=document.querySelector('[data-word-drawer] canvas');
            if(!canvas)return null;
            canvas.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,150));
            const r=canvas.getBoundingClientRect();
            const x=Math.round(r.left+r.width*.4),y=Math.round(r.top+r.height*.4);
            window.__drawerTouchCheck={capture:false,touch:false};
            canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')window.__drawerTouchCheck.touch=true});
            canvas.addEventListener('gotpointercapture',()=>{window.__drawerTouchCheck.capture=true});
            return {x,y,scrollY:scrollY};
          })()`);
          if(touchRect){
            await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
            try{
              const {x,y}=touchRect;
              await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
              await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+25,y:y+25,id:0}]});
              await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
              await pause(180);
              const touch=await evaluate(`(()=>{
                const canvas=document.querySelector('[data-word-drawer] canvas');
                const button=document.querySelector('[data-drawer-confirm]');
                const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
                let ink=false;for(let i=3;i<data.length;i+=4)if(data[i]>8){ink=true;break}
                return {nativeTouch:window.__drawerTouchCheck.touch&&ink&&!button.disabled,nativeCapture:window.__drawerTouchCheck.capture,scrollStable:scrollY===${touchRect.scrollY}};
              })()`);
              Object.assign(check,touch);
            }finally{await send('Emulation.setTouchEmulationEnabled',{enabled:false});}
          }else Object.assign(check,{nativeTouch:false,nativeCapture:false,scrollStable:false});
          if(touchRect){
            const pad=await evaluate(`(async()=>{
              const d=document.querySelector('[data-word-drawer]');
              [...d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Clear Canvas')?.click();
              d.querySelector('[data-drawer-touchpad]').click();
              await new Promise(r=>setTimeout(r,150));
              const c=d.querySelector('canvas');c.scrollIntoView({block:'center'});
              await new Promise(r=>setTimeout(r,150));
              const r=c.getBoundingClientRect();
              window.__padInk=()=>{const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<p.length;i+=4)if(p[i]>8)n++;return n};
              return {x:Math.round(r.left+r.width*.35),y:Math.round(r.top+r.height*.35)};
            })()`);
            const move=(x,y)=>send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'none',buttons:0});
            const space=async()=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code:'Space',key:' ',windowsVirtualKeyCode:32});await send('Input.dispatchKeyEvent',{type:'keyUp',code:'Space',key:' ',windowsVirtualKeyCode:32});};
            await move(pad.x,pad.y);
            await move(pad.x+5,pad.y+5);
            const paused=await evaluate('window.__padInk()===0');
            await space();
            await move(pad.x+8,pad.y+8);
            await move(pad.x+35,pad.y+30);
            await space();
            await pause(100);
            const count=await evaluate('window.__padInk()');
            const padDrawn=count>0&&await evaluate("!document.querySelector('[data-drawer-confirm]').disabled");
            await move(pad.x+45,pad.y+45);
            const padPaused=await evaluate('window.__padInk()==='+count);
            await space();
            await move(pad.x+50,pad.y+10);
            await move(pad.x+70,pad.y+30);
            await space();
            const twoStrokes=await evaluate('window.__padInk()>'+count);
            await evaluate("document.querySelector('[data-drawer-touchpad]').click()");
            await move(pad.x+20,pad.y+60);
            const padOff=await evaluate("document.querySelector('[data-drawer-touchpad]').getAttribute('aria-pressed')==='false'");
            Object.assign(check,{padInitiallyPaused:paused,padDrawn,padPaused,twoStrokes,padOff});
          }
          const themeAndIpa=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<60;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const dark=document.documentElement.classList.contains('dark');
            const expected=dark?'rgb(0, 0, 0)':'rgb(255, 255, 255)';
            const drawer=document.querySelector('[data-word-drawer]');
            const drawerTheme=getComputedStyle(drawer.querySelector('[data-learning-modal-shell]')).backgroundColor===expected;
            const toolbar=drawer.querySelector('[data-drawer-toolbar]');
            const canvas=drawer.querySelector('canvas');
            const toolsAbove=toolbar.getBoundingClientRect().bottom<=canvas.getBoundingClientRect().top+1;
            const drawerFit=drawer.querySelector('[data-learning-modal-shell]').scrollWidth<=drawer.querySelector('[data-learning-modal-shell]').clientWidth+1;
            drawer.querySelector('[data-drawer-mode="keyboard"]').click();
            await new Promise(r=>setTimeout(r,200));
            const keyboard=drawer.querySelector('.keyboard-container');
            const keyboardFit=keyboard&&keyboard.scrollWidth<=keyboard.clientWidth+1;
            [...drawer.querySelectorAll('button')].find(b=>b.textContent.trim()==='Cancel')?.click();
            await wait(()=>!document.querySelector('[data-word-drawer]'));
            const form=document.querySelector('form[id^="vocabulary-form-"]');
            form.querySelector('button[title="Open IPA Pronunciation Builder"]').click();
            const ipa=()=>document.querySelector('[data-ipa-modal]');
            const opened=await wait(()=>ipa()?.querySelector('[data-ipa-symbol]'));
            if(!opened)return {drawerTheme,toolsAbove,drawerFit,keyboardFit,ipaOpened:false};
            const shell=ipa().querySelector('[data-learning-modal-shell]');
            const ipaTheme=getComputedStyle(shell).backgroundColor===expected;
            const fit=shell.scrollWidth<=shell.clientWidth+1;
            const input=ipa().querySelector('[data-ipa-input]');
            const scroll=ipa().querySelector('[data-ipa-scroll]');
            ipa().querySelector('[data-ipa-clear]').click();
            const symbols=[...ipa().querySelectorAll('[data-ipa-symbol]')];
            const first=symbols[0].textContent.trim();
            symbols[0].click();symbols[1].click();await new Promise(r=>setTimeout(r,100));
            ipa().querySelector('[data-ipa-backspace]').click();await new Promise(r=>setTimeout(r,100));
            const insert=input.value===first;
            const top=input.getBoundingClientRect().top;
            scroll.scrollTop=scroll.scrollHeight;await new Promise(r=>setTimeout(r,100));
            const fixedInput=input.getBoundingClientRect().top===top;
            input.value='/test/';input.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,100));
            ipa().querySelector('[data-ipa-confirm]').click();
            const applied=await wait(()=>!ipa()&&form.querySelectorAll('input[required]')[1].value==='/test/');
            return {drawerTheme,toolsAbove,drawerFit,keyboardFit,ipaOpened:opened,ipaTheme,ipaFit:fit,ipaInsert:insert,ipaFixed:fixedInput,ipaApplied:applied};
          })()`,30000);
          Object.assign(check,themeAndIpa);
          scenarioResults.push({theme,width,route,scenario:'word-drawer-flow',...check,activated:Object.values(check).every(v=>v===true),visiblePanel:check.opened===true});
          continue;
        }
        if (layoutAudit && route === '/vocabulary') {
          const result=await evaluate(`(async () => {
            let el;
            for(let i=0;i<70;i++){el=document.querySelector('[data-vocabulary-layout-toggle]');if(el)break;await new Promise(r=>setTimeout(r,100));}
            const expected=innerWidth>=768;
            const visible=!!el&&getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().height>0;
            const buttons=el?.querySelectorAll('button').length===2;
            return {expected,visible,buttons,activated:!!el&&visible===expected&&buttons,visiblePanel:!!el&&visible===expected};
          })()`)
          scenarioResults.push({theme,width,route,scenario:'vocabulary-layout-responsive',...result})
          continue
        }
        if (noteAudit && route === '/vocabulary') {
          const check=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<80;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const trigger=()=>document.querySelector('[data-vocabulary-note-trigger]');
            const modal=()=>document.querySelector('[data-vocabulary-note-modal]');
            const save=()=>document.querySelector('[data-vocabulary-note-save]');
            const ready=await wait(()=>trigger());
            if(!ready)return {ready:false};
            trigger().click();
            const opened=await wait(()=>modal());
            if(!opened)return {ready,opened};
            const locked=()=>{
              const root=document.documentElement;
              return root.classList.contains('scroll-lock')&&document.body.classList.contains('scroll-lock')&&getComputedStyle(root).overflowY==='hidden';
            };
            const unlocked=()=>!document.documentElement.classList.contains('scroll-lock')&&!document.body.classList.contains('scroll-lock');
            const pageLocked=locked();
            const gradient=getComputedStyle(save()).backgroundImage.includes('gradient')&&save().classList.contains('from-primary-500')&&save().classList.contains('to-secondary-500');
            const fit=modal().scrollWidth<=innerWidth+1&&save().getBoundingClientRect().right<=innerWidth+1;
            const area=modal().querySelector('textarea');
            area.value='423432';area.dispatchEvent(new Event('input',{bubbles:true}));
            save().click();
            const saved=await wait(()=>!modal()&&document.body.innerText.includes('Note saved successfully'));
            const unlockedOnSave=unlocked();
            trigger()?.click();
            const reopened=await wait(()=>modal()?.querySelector('textarea')?.value==='423432');
            if(reopened){const a=modal().querySelector('textarea');a.value='';a.dispatchEvent(new Event('input',{bubbles:true}));save().click();}
            const cleared=await wait(()=>!modal());
            trigger()?.click();
            const empty=await wait(()=>modal()?.querySelector('textarea')?.value==='');
            const relocked=empty&&locked();
            modal()?.querySelector('button:not([data-vocabulary-note-save])')?.click();
            const unlockedOnCancel=await wait(()=>!modal()&&unlocked());
            return {ready,opened,pageLocked,gradient,fit,saved,unlockedOnSave,reopened,cleared,empty,relocked,unlockedOnCancel};
          })()`,40000)
          scenarioResults.push({theme,width,route,scenario:'vocabulary-note',activated:Object.values(check).every(v=>v===true),visiblePanel:check.fit===true,...check});
          continue
        }
        if (posAudit && route === '/vocabulary') {
          posWrites.length=0;
          const check=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<80;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const modal=()=>document.querySelector('form[id^="vocabulary-form-"]');
            const save=()=>document.querySelector('[data-vocabulary-save]');
            const ready=await wait(()=>document.querySelector('button.add-button')&&document.querySelector('[data-part-of-speech]'));
            if(!ready)return {ready:false};
            const labels=[...document.querySelectorAll('[data-part-of-speech]')].map(x=>x.textContent.trim());
            document.querySelector('button.add-button').click();
            const opened=await wait(()=>modal());
            if(!opened)return {ready,opened};
            const inputs=()=>[...modal().querySelectorAll('input[required]')];
            const set=(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));};
            set(inputs()[0],'architecture'); set(inputs()[1],'/test/'); set(inputs()[2],'building design');
            const blocked=await wait(()=>save()?.disabled&&document.querySelector('[data-vocabulary-duplicate-notice]')?.textContent.includes('already exist'));
            const select=()=>document.querySelector('[data-vocabulary-pos] button[aria-haspopup="listbox"]');
            select()?.scrollIntoView({block:'center'}); await new Promise(r=>setTimeout(r,250)); select()?.click();
            const options=await wait(()=>document.querySelectorAll('[role="option"]').length>=15);
            const verb=[...document.querySelectorAll('[role="option"]')].find(o=>o.textContent.trim()==='Verb');
            verb?.click();
            const allowed=await wait(()=>!save()?.disabled&&document.querySelector('[data-vocabulary-duplicate-notice]')?.textContent.includes('same spelling')||!save()?.disabled&&document.querySelector('[data-vocabulary-duplicate-notice]')?.textContent.includes('existing entries'));
            const fit=modal().scrollWidth<=modal().clientWidth+1;
            set(inputs()[0],'audit-new-verb'); set(inputs()[2],'test verb');
            await wait(()=>!document.querySelector('[data-vocabulary-duplicate-notice]'));
            save()?.click();
            const saved=await wait(()=>!modal()&&[...document.querySelectorAll('[data-part-of-speech]')].some(e=>e.textContent.trim()==='Verb'));
            const toggle=document.querySelector('.filters-toggle');
            if(toggle?.getAttribute('aria-expanded')!=='true')toggle?.click();
            const filter=()=>document.querySelector('[data-vocabulary-pos-filter] button[aria-haspopup="listbox"]');
            await wait(()=>filter());filter()?.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,250));filter()?.click();
            await wait(()=>document.querySelectorAll('[role="option"]').length>=15);
            [...document.querySelectorAll('[role="option"]')].find(o=>o.textContent.trim()==='Verb')?.click();
            const filtered=await wait(()=>[...document.querySelectorAll('[data-part-of-speech]')].length===1&&document.querySelector('[data-part-of-speech]')?.textContent.trim()==='Verb');
            document.querySelector('[data-vocabulary-clear-filters]')?.click();
            return {ready,labels:labels.includes('Noun')&&labels.includes('Adjective'),opened,blocked,options,allowed:!!allowed,fit,saved,filtered};
          })()`,45000)
          scenarioResults.push({theme,width,route,scenario:'vocabulary-pos-duplicate',activated:Object.values(check).every(v=>v===true),visiblePanel:check.fit===true,...check})
          continue
        }
        if (route === '/vocabulary') {
          const filterTest = await evaluate(`(async () => {
            const wait=async fn=>{for(let i=0;i<70;i++){if(fn())return true;await new Promise(r=>setTimeout(r,100))}return false};
            for (let i=0;i<200&&!document.querySelector('.filters-toggle');i++) await new Promise(r=>setTimeout(r,100));
            const toggle = document.querySelector('.filters-toggle');
            if(!toggle)return {ready:false};
            if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();
            const cat=()=>document.querySelector('[data-vocabulary-category-filter] button[aria-haspopup="listbox"]');
            const tag=()=>document.querySelector('[data-vocabulary-tag-filter] button[aria-haspopup="listbox"]');
            const ready=await wait(()=>cat()&&tag());
            const delay=()=>new Promise(r=>setTimeout(r,350));
            const list=()=>document.querySelector('[role="listbox"]');
            const options=()=>[...(list()?.querySelectorAll('[role="option"]')||[])];
            const panel=()=>list()?.parentElement;
            const fit=()=>{const r=panel()?.getBoundingClientRect();return !!r&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.height<=341&&list().scrollHeight>=list().clientHeight};
            const setSearch=value=>{const field=panel()?.querySelector('input[type="search"]');if(field){field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));}};
            await delay();
            const initialHeight=document.querySelector('.filters-content').getBoundingClientRect().height;
            cat()?.scrollIntoView({block:'center'}); await delay(); cat()?.click();
            const totalIs=(count)=>options().length>0&&options().length<=16&&options().every(option=>Number(option.getAttribute('aria-setsize'))===count);
            const manyCats=await wait(()=>totalIs(150));
            const keyboard=(key)=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
            panel()?.querySelector('input[type="search"]')?.focus();
            keyboard('ArrowDown');
            const firstFocused=await wait(()=>document.activeElement?.getAttribute('aria-posinset')==='1');
            keyboard('End');
            const endFocused=await wait(()=>document.activeElement?.getAttribute('aria-posinset')==='150'&&list()?.scrollTop>0);
            keyboard('Home');
            const homeFocused=await wait(()=>document.activeElement?.getAttribute('aria-posinset')==='1'&&list()?.scrollTop===0);
            const keyboardFit=firstFocused&&endFocused&&homeFocused;
            const catFit=fit()&&list().scrollHeight>list().clientHeight;
            const dark=document.documentElement.classList.contains('dark');
            const scrollbarCheck=(el,expectedSize)=>{
              if(!el)return false;
              const thumb=getComputedStyle(el,'::-webkit-scrollbar-thumb');
              const track=getComputedStyle(el,'::-webkit-scrollbar-track');
              return thumb.backgroundImage.includes('rgb(102, 126, 234)') && thumb.backgroundImage.includes('rgb(168, 85, 247)') &&
                track.backgroundColor===(dark?'rgba(255, 255, 255, 0.05)':'rgb(243, 244, 246)') &&
                getComputedStyle(el,'::-webkit-scrollbar').width===expectedSize;
            };
            const dropdownTheme=scrollbarCheck(list(),'8px');
            const probe=document.createElement('div');
            probe.style.cssText='position:fixed;top:0;left:0;width:100px;height:80px;overflow:auto;z-index:-1';
            const child=document.createElement('div');
            child.style.cssText='width:200px;height:200px';
            probe.appendChild(child);document.body.appendChild(probe);
            const globalTheme=scrollbarCheck(probe,'8px');
            const rootTheme=scrollbarCheck(document.documentElement,'10px');

            probe.className='scrollbar-thin';
            const thinTheme=scrollbarCheck(probe,'6px');
            probe.className='scrollbar-hide';
            const hiddenPreserved=getComputedStyle(probe).scrollbarWidth==='none' && getComputedStyle(probe,'::-webkit-scrollbar').display==='none';
            probe.remove();
            setSearch('do an');
            const accent=await wait(()=>options().length===1&&options()[0].textContent.includes('X'.repeat(20)));
            options()[0]?.click();
            setSearch('Category 001');
            await wait(()=>options().length===1);
            options()[0]?.click();
            setSearch('');
            await wait(()=>totalIs(150));
            panel()?.querySelector('[data-select-chosen-only]')?.click();
            const selectedOnly=await wait(()=>options().length===2&&options().every(o=>o.getAttribute('aria-selected')==='true'));
            cat()?.click(); await wait(()=>!list());
            const compact=cat()?.textContent.includes('2 selected')&&document.querySelector('.filters-content').getBoundingClientRect().height<=initialHeight+90;
            tag()?.scrollIntoView({block:'center'}); await delay(); tag()?.click();
            const manyTags=await wait(()=>totalIs(200));
            const savedTagList=list();
            if(savedTagList) savedTagList.scrollTop=savedTagList.scrollHeight;
            const reachesLast=await wait(()=>options().some(option=>option.getAttribute('aria-posinset')==='200'));
            const tagFit=fit()&&list().scrollHeight>list().clientHeight;
            setSearch('LongTag');
            const longName=await wait(()=>options().length===1);
            const longFit=fit()&&options()[0]?.scrollWidth<=options()[0]?.clientWidth+1;
            options()[0]?.click();
            setSearch('nonexistent-tag');
            const noMatch=await wait(()=>options().length===0&&list()?.textContent.includes('No matching items'));
            document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
            const closed=await wait(()=>!list()&&tag()?.getAttribute('aria-expanded')==='false');
            const retained=cat()?.textContent.includes('2 selected')&&tag()?.textContent.includes('LongTag');
            document.querySelector('[data-vocabulary-clear-filters]')?.click();
            const cleared=await wait(()=>!document.querySelector('[data-vocabulary-clear-filters]')&&cat()?.textContent.includes('Choose categories')&&tag()?.textContent.includes('Choose tags'));
            const pos=document.querySelector('[data-vocabulary-pos-filter] button[aria-haspopup="listbox"]');
            pos?.scrollIntoView({block:'center',behavior:'instant'});
            await delay();
            pos?.click();
            const posOpened=await wait(()=>pos?.getAttribute('aria-expanded')==='true'&&options().length>=15);
            document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
            const posClosed=await wait(()=>!list()&&pos?.getAttribute('aria-expanded')==='false');
            const cachedPanel=document.querySelector('[data-select-panel="'+pos?.id+'"]');
            const cachedInert=!!cachedPanel?.inert;
            pos?.click();
            const reused=await wait(()=>!!cachedPanel&&panel()===cachedPanel&&!cachedPanel.inert);
            pos?.click();
            await wait(()=>!list());
            const reusedMenu=cachedInert&&reused;
            toggle.click();
            return {ready,manyCats,catFit,dropdownTheme,globalTheme,rootTheme,thinTheme,hiddenPreserved,accent,selectedOnly,compact,manyTags,tagFit,longName,longFit,noMatch,closed,retained,cleared,keyboardFit,reachesLast,posOpened,posClosed,reusedMenu};
          })()`,60000)
          scenarioResults.push({theme,width,route,scenario:'vocabulary-searchable-filters',activated:Object.values(filterTest).every(v=>v===true),visiblePanel:filterTest.catFit===true&&filterTest.tagFit===true,...filterTest})
          if (filtersOnly) {
            console.log('VOCABULARY_ADVANCED_FILTERS ' + width + ' ' + theme + ' ' + JSON.stringify(filterTest));
            if (!Object.values(filterTest).every(value => value === true)) throw new Error('Vocabulary advanced filters failed: ' + JSON.stringify({filterTest,errors:errors.slice(-3),warnings:consoleWarnings.slice(-4)}));
            if (filterMotion) {
              const trace = await evaluate(`(async () => {
                const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
                const wait=async fn=>{for(let i=0;i<120;i++){if(fn())return;await new Promise(r=>setTimeout(r,25))}throw new Error('motion fixture not ready')};
                const toggle=document.querySelector('.filters-toggle');
                if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();
                await new Promise(r=>setTimeout(r,420));
                const getTriggers=()=>['category','tag','pos'].map(name=>document.querySelector('[data-vocabulary-'+name+'-filter] button[aria-haspopup="listbox"]'));
                const summarize=(runs)=>({
                  visibleMax:Math.round(Math.max(...runs.map(run=>run.visible))),
                  visibleMedian:Math.round(runs.map(run=>run.visible).sort((a,b)=>a-b)[Math.floor(runs.length/2)]),
                  gapMax:Math.round(Math.max(...runs.map(run=>run.gap))),
                  shiftMax:Math.round(Math.max(...runs.map(run=>run.shift))*10)/10,
                  missed: runs.filter(run=>run.visible<0).length
                });
                const run=async (trigger,opening)=>{
                  const popup=()=>document.querySelector('[data-select-panel="'+trigger.id+'"]')||
                    document.getElementById(trigger.id+'-list')?.closest('[data-seasonal-dropdown]');
                  await tick();
                  let start=performance.now(), last=start, visible=-1, gap=0, top, shift=0;
                  trigger.click();
                  while(performance.now()-start<260){
                    const now=await tick();
                    gap=Math.max(gap,now-last);
                    last=now;
                    const el=popup();
                    const style=el?getComputedStyle(el):null;
                    const opacity=style&&style.display!=='none'?Number(style.opacity):0;
                    if((opening?opacity>=0.08:opacity<=0.92)&&visible<0)visible=now-start;
                    if(el&&opacity>=0.08){
                      const y=el.getBoundingClientRect().top;
                      if(top===undefined)top=y;else shift=Math.max(shift,Math.abs(y-top));
                    }
                  }
                  return {visible,gap,shift};
                };
                const measurements={};
                for(const event of ['ordinary','christmas']){
                  if(event!=='ordinary'){
                    localStorage.setItem('vocabmaster.seasonal-preview',event);
                    dispatchEvent(new StorageEvent('storage',{key:'vocabmaster.seasonal-preview',newValue:event}));
                    await wait(()=>document.body.dataset.seasonalEvent===event);
                  }
                  const selectors=getTriggers();
                  if(selectors.some(trigger=>!trigger))throw new Error('missing advanced filter triggers');
                  const opening=[],closing=[];
                  let idleGapMax=0;
                  for(const trigger of selectors){
                    trigger.scrollIntoView({block:'center',behavior:'instant'});
                    await new Promise(r=>setTimeout(r,300));
                    let previous=await tick();
                    for(let i=0;i<8;i++){
                      const frame=await tick();
                      idleGapMax=Math.max(idleGapMax,frame-previous);
                      previous=frame;
                    }
                    for(let i=0;i<3;i++){
                      opening.push(await run(trigger,true));
                      closing.push(await run(trigger,false));
                    }
                  }
                  const shellFrames=async()=>{
                    const frame=()=>document.querySelector('.filters-disclosure')||document.querySelector('.filters-content');
                    const height=()=>{
                      const el=frame();
                      if(!el)return 0;
                      const parts=getComputedStyle(el).clipPath.match(/[0-9.]+px/g)||[];
                      return Math.max(0,el.getBoundingClientRect().height-(parseFloat(parts[2])||0));
                    };
                    const flowHeight=()=> {
                      const el=frame();
                      return el?.classList.contains('filters-disclosure--floating')?0:(el?.offsetHeight||0);
                    };
                    await tick();
                    const start=performance.now(), initial=height();
                    let first=-1,gap=0,step=0,previous=start,previousHeight=initial;
                    let layoutChanges=0,previousFlow=flowHeight();
                    toggle.click();
                    while(performance.now()-start<390){
                      const now=await tick(), current=height();
                      if(first<0&&Math.abs(current-initial)>1)first=now-start;
                      gap=Math.max(gap,now-previous);
                      step=Math.max(step,Math.abs(current-previousHeight));
                      previous=now;
                      previousHeight=current;
                      const flow=flowHeight();
                      if(flow!==previousFlow)layoutChanges++;
                      previousFlow=flow;
                    }
                    return {first:Math.round(first),gap:Math.round(gap),maxStep:Math.round(step),layoutChanges};
                  };
                  const shellClose=await shellFrames();
                  const shellOpen=await shellFrames();
                  measurements[event]={open:summarize(opening),close:summarize(closing),idleGapMax:Math.round(idleGapMax),shellOpen,shellClose};
                }
                localStorage.removeItem('vocabmaster.seasonal-preview');
                return measurements;
              })()`, 35000);
              console.log('VOCABULARY_FILTER_MOTION ' + width + ' ' + theme + ' ' + JSON.stringify(trace));
              if (!trace?.ordinary || !trace?.christmas ||
                Object.values(trace).some(event => event.open.missed || event.close.missed) ||
                (width >= 1024 && (trace.christmas.shellOpen.layoutChanges !== 1 || trace.christmas.shellClose.layoutChanges !== 1))) {
                throw new Error('Advanced filter frame probe did not observe all toggles.');
              }
            }
            continue;
          }
        }
        if (width <= 390 && (route === '/vocabulary' || route === '/srs')) {
          const selector = route === '/vocabulary' ? 'button.add-button' : '[id^="srs-size-trigger-"]'
          let activated = false
          for (let attempt = 0; attempt < 20 && !activated; attempt++) {
            activated = await evaluate(`(() => {const button=document.querySelector(${JSON.stringify(selector)});if(!button)return false;button.click();return true})()`)
            if (!activated) await pause(250)
          }
          await pause(500)
          const detail = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          const visiblePanel = await evaluate(`Boolean(document.querySelector(${JSON.stringify(route === '/vocabulary' ? 'div.fixed.inset-0.z-50' : '[role="listbox"]')}))`)
          const check = {theme,width,route,scenario:route==='/vocabulary'?'create-modal':'session-size-dropdown',activated,visiblePanel,...detail}
          scenarioResults.push(check)
          if (width <= 320) {
            const snap = await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
            writeFileSync(resolve(screenshotFolder, (route==='/vocabulary'?'vocabulary-create-modal':'srs-session-dropdown')+'-'+width+'-'+theme+'.png'),Buffer.from(snap.data,'base64'))
          }
        }
        if (width <= 390 && route === '/vocabulary') {
          const result = await evaluate(`(async () => {
            const modal = document.querySelector('div.fixed.inset-0.z-50');
            const buttons = [...(modal?.querySelectorAll('button[id^="form-section-heading-"]') || [])];
            const tick = () => new Promise(resolve => setTimeout(resolve, 60));
            const collapsed = buttons.length === 3 && buttons.every(button => button.getAttribute('aria-expanded') === 'false');
            if (!collapsed) return { collapsed, retained: false, opened: false };
            buttons[0].click(); await tick();
            const field = modal.querySelector('textarea');
            if (!field) return { collapsed, retained: false, opened: false };
            field.value = 'Accordion test example';
            field.dispatchEvent(new Event('input', { bubbles: true }));
            await tick();
            buttons[0].click(); await tick();
            const summary = buttons[0].textContent.includes('Accordion test example');
            buttons[0].click(); await tick();
            const retained = modal.querySelector('textarea')?.value === 'Accordion test example';
            buttons[0].click(); await tick();
            buttons[1].click(); await tick();
            const classification = modal.querySelectorAll('button[aria-haspopup="listbox"]').length === 3;
            buttons[1].click(); await tick();
            buttons[2].click(); await tick();
            const media = !!modal.querySelector('input[type="file"]');
            buttons[2].click(); await tick();
            return { collapsed, retained: retained && summary, opened: classification && media };
          })()`)
          scenarioResults.push({theme,width,route,scenario:'vocabulary-optional-sections',activated:result.collapsed && result.retained,visiblePanel:result.opened,...result})
        }
        if (width <= 390 && route === '/vocabulary') {
          // Revisit the page to close the creation modal before testing selection flows.
          await send('Page.navigate',{url:base+route},30000)
          await pause(1800)
          for(let i=0;i<20;i++){if(await evaluate("Boolean(document.querySelector('button[title=Select]'))"))break;await pause(250)}
          const selected = await evaluate("(() => { const toggle=document.querySelector('button[title=\"Select\"]'); if(!toggle)return false; toggle.click();return true; })()")
          await pause(250)
          const barVisible = await evaluate("Boolean([...document.querySelectorAll('div.fixed')].find(el=>String(el.className).includes('left-1/2')))")
          const bulkActivated = await evaluate("(() => {const bar=[...document.querySelectorAll('div.fixed')].find(el=>String(el.className).includes('left-1/2'));const action=bar?.querySelector('button');if(!action)return false;action.click();return true})()")
          await pause(450)
          const bulkModal = await evaluate("Boolean(document.querySelector('[role=\"dialog\"][aria-modal=\"true\"]'))")
          const bulkDetail = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          scenarioResults.push({theme,width,route,scenario:'bulk-action-modal',selected,barVisible,activated:bulkActivated,visiblePanel:bulkModal,...bulkDetail})
          if (width <= 320 && bulkModal) {
            const snap = await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
            writeFileSync(resolve(screenshotFolder,'vocabulary-bulk-modal-'+width+'-'+theme+'.png'),Buffer.from(snap.data,'base64'))
          }
          await send('Page.navigate',{url:base+route},30000)
          await pause(1800)
          for(let i=0;i<20;i++){if(await evaluate("Boolean(document.querySelector('button.min-h-9.max-w-full'))"))break;await pause(250)}
          const managerActivated = await evaluate("(() => {const button=[...document.querySelectorAll('button')].find(el=>el.classList.contains('min-h-9')&&el.classList.contains('max-w-full'));if(!button)return false;button.click();return true})()")
          await pause(500)
          const managerOpened = await evaluate("Boolean(document.querySelector('[role=\"dialog\"][aria-modal=\"true\"]'))")
          const backdropClickKeepsOpen = await evaluate("(() => {const overlay=document.querySelector('[role=\"dialog\"]');if(!overlay)return false;overlay.dispatchEvent(new MouseEvent('click',{bubbles:true}));return Boolean(document.querySelector('[role=\"dialog\"]'))})()")
          const managerDetail = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          scenarioResults.push({theme,width,route,scenario:'per-word-tab-manager',activated:managerActivated,visiblePanel:managerOpened,backdropClickKeepsOpen,...managerDetail})
          if (width <= 320 && managerOpened) {
            const snap = await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
            writeFileSync(resolve(screenshotFolder,'vocabulary-tab-manager-'+width+'-'+theme+'.png'),Buffer.from(snap.data,'base64'))
          }
        }
        if (width <= 390 && route === '/profile') {
          const accountActivated = await evaluate("(() => {const b=[...document.querySelectorAll('header button[aria-haspopup=\"true\"]')].find(el=>String(el.className).includes('lg:hidden'));if(!b)return false;b.click();return true})()")
          await pause(1700)
          const visiblePanel = await evaluate("Boolean(document.querySelector('header nav.flex.flex-col a[href=\"/profile\"]'))")
          const longNameClipped = await evaluate("(() => {const name=[...document.querySelectorAll('header span')].find(el=>el.textContent?.includes('Mobile Audit')||el.textContent?.includes('Người dùng trải nghiệm'));if(!name)return null;return name.getBoundingClientRect().right <= window.innerWidth+2})()")
          const accountDetail = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          scenarioResults.push({theme,width,route,scenario:'mobile-account-menu',activated:accountActivated,visiblePanel,longNameClipped,...accountDetail})
          if (width <= 320) {
            const snap = await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
            writeFileSync(resolve(screenshotFolder,'mobile-account-menu-'+width+'-'+theme+'.png'),Buffer.from(snap.data,'base64'))
          }
        }
        if (width <= 390 && route === '/profile') {
          const activated = await evaluate("(() => {const b=[...document.querySelectorAll('header button.group')].find(el=>el.getBoundingClientRect().width>0);if(!b)return false;b.click();return true})()")
          await pause(240)
          const panel = await evaluate("(() => {const e=[...document.querySelectorAll('header div.absolute')].find(el=>String(el.className).includes('w-56')&&String(el.className).includes('right-0'));if(!e)return null;const r=e.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),fits:r.left>=-2&&r.right<=window.innerWidth+2}})()")
          const detail = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          scenarioResults.push({theme,width,route,scenario:'mobile-language-popover',activated,visiblePanel:Boolean(panel),panel,...detail})
          if(width<=320 && panel) {
            const snap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
            writeFileSync(resolve(screenshotFolder,'mobile-language-popover-'+width+'-'+theme+'.png'),Buffer.from(snap.data,'base64'))
          }
        }
        if (route.startsWith('/categories/audit-')) {
          const detail = await evaluate(`(async () => {
            const wait=async fn=>{for(let i=0;i<80;i++){if(fn())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const hero=()=>document.querySelector('[data-category-detail-hero]');
            const icon=()=>document.querySelector('[data-category-detail-icon]');
            const custom=location.pathname.endsWith('audit-custom'); const empty=custom||location.pathname.endsWith('audit-empty');
            const ready=await wait(()=>hero()&&icon()&&document.querySelector('[data-category-detail-count]'));
            if(!ready)return {ready:false};
            const content=await wait(()=>empty?document.querySelector('[data-category-detail-empty]'):document.querySelectorAll('[title="View word details"]').length===2);
            const r=icon().getBoundingClientRect();
            const large=r.width>=79&&r.height>=79&&icon().querySelector('svg,img')?.getBoundingClientRect().width>=47;
            const contrast=custom?await wait(()=>icon().querySelector('img')?.naturalWidth===512):getComputedStyle(icon()).color===(empty?'rgb(255, 255, 255)':'rgb(0, 0, 0)');
            const count=document.querySelector('[data-category-detail-count]').textContent.trim().startsWith(empty?'0':'2');
            const back=!!document.querySelector('header a[href="/categories"]');
            const fit=hero().scrollWidth<=hero().clientWidth+1&&hero().getBoundingClientRect().right<=innerWidth+1;
            const populated=empty?!!document.querySelector('[data-category-detail-empty] a[href="/vocabulary"]'):document.querySelectorAll('.category-icon').length===3;
            return {ready,content,large,contrast,count,back,fit,populated};
          })()`,20000)
          scenarioResults.push({theme,width,route,scenario:'category-detail-layout',activated:Object.values(detail).every(v=>v===true),visiblePanel:detail.fit===true,...detail})
        }
        if (route === '/categories') {
          const visual = await evaluate(`(async () => {
            const wait=async fn=>{for(let i=0;i<60;i++){if(fn())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const cards=()=>[...document.querySelectorAll('.category-card')];
            const ready=await wait(()=>cards().length===8); if(!ready)return {ready:false};
            const icons=()=>cards().map(c=>c.querySelector('[data-category-card-icon]'));
            const largeIcons=icons().every(el=>{const r=el?.getBoundingClientRect(); const child=el?.querySelector('svg,img')?.getBoundingClientRect();return r?.width>=75&&r?.height>=75&&child?.width>=45&&child?.height>=45});
            const foreground=el=>getComputedStyle(el).color;
            const brightContrast=foreground(icons()[1])==='rgb(0, 0, 0)';
            const darkContrast=foreground(icons()[2])==='rgb(255, 255, 255)';
            const image=await wait(()=>{const el=icons()[3]?.querySelector('img');return el?.complete&&el?.naturalWidth===512});
            const fallback=!!icons()[4]?.querySelector('svg')&&getComputedStyle(icons()[4]).backgroundColor==='rgb(102, 126, 234)';
            const fit=cards().every(c=>{const r=c.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&c.scrollWidth<=c.clientWidth+1&&c.querySelector('a[href*="/categories/"]')});
            const aligned=cards().every(c=>cards().filter(o=>Math.abs(o.getBoundingClientRect().top-c.getBoundingClientRect().top)<2).every(o=>Math.abs(o.getBoundingClientRect().height-c.getBoundingClientRect().height)<2));
            const visibleActions=cards().every(c=>getComputedStyle(c.querySelector('[data-category-card-actions]')).opacity==='1');
            return {ready,largeIcons,brightContrast,darkContrast,image,fallback,fit,aligned,visibleActions};
          })()`,30000)
          scenarioResults.push({theme,width,route,scenario:'category-card-visual',activated:Object.values(visual).every(v=>v===true),visiblePanel:visual.fit===true,...visual})
          if (process.argv.includes('--category-card-only')) continue
        }
        if (route === '/categories') {
          const actions = await evaluate(`(async () => {
            const wait = async (condition) => {for(let i=0;i<60;i++){if(condition())return true;await new Promise(r=>setTimeout(r,100))}return false}
            const cards = () => [...document.querySelectorAll('.category-card')];
            const initial = await wait(()=>cards().length===8 && document.querySelector('button[aria-label="Next page"]'));
            document.querySelector('button[aria-label="Next page"]')?.click();
            const next = await wait(()=>cards().length===8 && cards()[0]?.querySelector('h3')?.textContent.trim()==='Topic 09');
            const toggle = document.querySelector('[data-category-search-panel] > button');
            const collapsed = toggle?.getAttribute('aria-expanded') === 'false' && !document.querySelector('input[id^="category-search-"]');
            const compactHeight = toggle?.getBoundingClientRect().height || 0;
            toggle?.click();
            const opened = await wait(()=>document.querySelector('input[id^="category-search-"]'));
            const search = document.querySelector('input[id^="category-search-"]');
            if (!search) return {initial,next,search:false};
            search.value = 'Travel'; search.dispatchEvent(new Event('input',{bubbles:true}));
            const searchOk = await wait(()=>cards().length===1 && cards()[0]?.querySelector('h3')?.textContent.trim()==='Travel');
            document.querySelector('button[data-category-advanced]')?.click();
            const advanced = await wait(()=>document.querySelectorAll('button[aria-haspopup="listbox"]').length>=4);
            const contentSelect = document.querySelector('[data-category-content-filter] button[aria-haspopup="listbox"]');
            contentSelect?.scrollIntoView({block:'center'});
            await new Promise(r=>setTimeout(r,250));
            contentSelect?.click();
            await wait(()=>document.getElementById(contentSelect?.getAttribute('aria-controls'))?.querySelector('[role="option"]'));
            const opts = [...(document.getElementById(contentSelect?.getAttribute('aria-controls'))?.querySelectorAll('[role="option"]')||[])];
            opts[1]?.click();
            const empty = await wait(()=>cards().length===0 && !document.querySelector('[aria-busy="true"]'));
            toggle?.click();
            const collapsedAgain = await wait(()=>toggle?.getAttribute('aria-expanded')==='false' && !document.querySelector('input[id^="category-search-"]'));
            const keepsFilters = collapsedAgain && cards().length===0 && toggle.textContent.includes('2');
            toggle?.click();
            const restored = await wait(()=>document.querySelector('input[id^="category-search-"]')?.value==='Travel' && document.querySelector('button[data-category-advanced]')?.getAttribute('aria-expanded')==='true');
            // Reset via the active filter button above the search panel.
            const reset = document.querySelector('[data-category-reset]');
            reset?.click();
            const resetOk = await wait(()=>cards().length===8);
            toggle?.click(); await wait(()=>!document.querySelector('input[id^="category-search-"]')); return {initial,next,search:searchOk,advanced,empty,reset:resetOk,collapsed,compactHeight,opened,collapsedAgain,keepsFilters,restored};
          })()`,25000)
          const filtersLayout = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          scenarioResults.push({theme,width,route,scenario:'category-pagination-filters',activated:actions.initial && actions.next && actions.search && actions.advanced && actions.empty && actions.reset && actions.collapsed && actions.compactHeight<=50 && actions.opened && actions.collapsedAgain && actions.keepsFilters && actions.restored,visiblePanel:actions.advanced,...actions,...filtersLayout})
        }
        if (route === '/categories') {
          const smart = await evaluate(`(async () => {
            const wait = async condition => {for(let i=0;i<60;i++){if(condition())return true;await new Promise(r=>setTimeout(r,100))}return false}
            const cards = () => [...document.querySelectorAll('.category-card')];
            const toggle = document.querySelector('[data-category-search-panel] > button');
            const compact = toggle?.getAttribute('aria-expanded')==='false' && toggle.textContent.includes('2') && !document.querySelector('[data-category-smart]');
            toggle?.click();
            await wait(()=>document.querySelector('[data-category-advanced]'));
            const advanced = document.querySelector('[data-category-advanced]');
            if(advanced?.getAttribute('aria-expanded')!=='true') advanced?.click();
            const opened = await wait(()=>document.querySelectorAll('[data-category-smart]').length===4 && document.querySelector('[data-category-smart-reminder]'));
            const fit = [...document.querySelectorAll('[data-category-smart]')].every(b=>b.getBoundingClientRect().right<=innerWidth+1 && b.scrollWidth<=b.clientWidth+1);
            const choose = mode => document.querySelector('[data-category-smart="'+mode+'"]')?.click();
            choose('interested');
            const interested = await wait(()=>cards().length===2 && cards()[0]?.querySelector('h3')?.textContent.trim()==='Travel' && document.querySelectorAll('[data-category-smart-reason]').length===2);
            choose('neglected');
            const neglected = await wait(()=>cards().length===2 && cards()[0]?.querySelector('h3')?.textContent.trim()==='Topic 02' && document.querySelectorAll('[data-category-smart-reason]').length===2);
            choose('recommended');
            const recommended = await wait(()=>cards().length===4 && document.querySelectorAll('[data-category-smart-reason]').length===4);
            toggle?.click();
            const retained = await wait(()=>!document.querySelector('[data-category-smart]') && cards().length===4);
            toggle?.click();
            const restored = await wait(()=>document.querySelector('[data-category-smart="recommended"]')?.getAttribute('aria-pressed')==='true');
            document.querySelector('[data-category-reset]')?.click();
            const reset = await wait(()=>cards().length===8 && document.querySelector('[data-category-smart="all"]')?.getAttribute('aria-pressed')==='true' && !document.querySelector('[data-category-smart-reason]'));
            toggle?.click();
            return {compact,opened,fit,interested,neglected,recommended,retained,restored,reset};
          })()`,35000)
          scenarioResults.push({theme,width,route,scenario:'category-smart-filter',activated:Object.values(smart).every(value=>value===true),visiblePanel:smart.opened,...smart})
        }
        if (route === '/categories') {
          const selection = await evaluate(`(async () => {
            const wait = async condition => {for(let i=0;i<60;i++){if(condition())return true;await new Promise(r=>setTimeout(r,100))}return false}
            const cards = () => [...document.querySelectorAll('.category-card')];
            const bar = () => document.querySelector('[data-bulk-action-bar]');
            const count = () => bar()?.querySelector('div.bg-gradient-to-r')?.textContent.trim();
            const checked = () => document.querySelectorAll('[data-category-select][aria-pressed="true"]').length;
            const ready = await wait(()=>cards().length===8 && cards()[0]?.querySelector('h3')?.textContent.trim()==='Travel');
            const mode = () => document.querySelector('[data-category-selection-mode]');
            const defaultHidden = !document.querySelector('[data-category-select]') && mode()?.getAttribute('aria-pressed')==='false' && !!document.querySelector('[data-category-card-actions]');
            mode()?.click();
            const modeOpened = await wait(()=>document.querySelectorAll('[data-category-select]').length===8 && mode()?.getAttribute('aria-pressed')==='true' && !document.querySelector('[data-category-card-actions]'));
            document.querySelector('[data-category-quick-select]')?.click();
            const quickSelect = await wait(()=>count()==='8' && checked()===8);
            mode()?.click();
            const modeClosed = await wait(()=>!bar() && !document.querySelector('[data-category-select]') && !!document.querySelector('[data-category-card-actions]'));
            mode()?.click();
            await wait(()=>document.querySelectorAll('[data-category-select]').length===8);
            cards()[0]?.querySelector('[data-category-select]')?.click();
            const one = await wait(()=>count()==='1' && checked()===1);
            const fit = bar() && bar().getBoundingClientRect().left>=-1 && bar().getBoundingClientRect().right<=innerWidth+1;
            bar()?.querySelector('[data-bulk-select-page]')?.click();
            const all = await wait(()=>count()==='8' && checked()===8);
            document.querySelector('button[aria-label="Next page"]')?.click();
            const retained = await wait(()=>cards()[0]?.querySelector('h3')?.textContent.trim()==='Topic 09' && count()==='8' && checked()===0);
            cards()[0]?.querySelector('[data-category-select]')?.click();
            const acrossPages = await wait(()=>count()==='9' && checked()===1);
            bar()?.querySelector('[data-bulk-select-page]')?.click();
            const both = await wait(()=>count()==='16' && checked()===8);
            bar()?.querySelector('[data-bulk-select-page]')?.click();
            const pageOnly = await wait(()=>count()==='8' && checked()===0);
            document.querySelector('button[aria-label="Previous page"]')?.click();
            const returned = await wait(()=>checked()===8 && count()==='8');
            bar()?.querySelector('[data-category-bulk-pin]')?.click();
            const processed = await wait(()=>!bar() && cards().length===8);
            cards()[0]?.querySelector('[data-category-select]')?.click();
            await wait(()=>count()==='1');
            bar()?.querySelector('[data-bulk-delete]')?.click();
            const confirmation = await wait(()=>[...document.querySelectorAll('body button')].some(b=>b.textContent.trim()==='Delete' && b.closest('[aria-live="assertive"]')));
            const confirmButton = [...document.querySelectorAll('body button')].find(b=>b.textContent.trim()==='Delete' && b.closest('[aria-live="assertive"]'));
            confirmButton?.click();
            const deleted = await wait(()=>!bar() && cards().length===8);
            cards()[0]?.querySelector('[data-category-select]')?.click();
            await wait(()=>count()==='1');
            bar()?.querySelector('[data-bulk-clear]')?.click();
            const cleared = await wait(()=>!bar() && checked()===0 && !document.querySelector('[data-category-select]') && mode()?.getAttribute('aria-pressed')==='false');
            mode()?.click();
            await wait(()=>document.querySelectorAll('[data-category-select]').length===8);
            cards()[0]?.querySelector('[data-category-select]')?.click();
            await wait(()=>count()==='1');
            document.querySelector('[data-category-search-panel] > button')?.click();
            await wait(()=>document.querySelector('input[id^="category-search-"]'));
            const input = document.querySelector('input[id^="category-search-"]');
            if(input){input.value='Travel';input.dispatchEvent(new Event('input',{bubbles:true}))}
            const filterClears = await wait(()=>!bar() && cards().length===1);
            document.querySelector('[data-category-reset]')?.click();
            await wait(()=>cards().length===8);
            document.querySelector('[data-category-search-panel] > button')?.click();
            mode()?.click(); const finalHidden = await wait(()=>!document.querySelector('[data-category-select]')); return {ready,defaultHidden,modeOpened,quickSelect,modeClosed,one,fit,all,retained,acrossPages,both,pageOnly,returned,processed,confirmation,deleted,cleared,filterClears,finalHidden};
          })()`,40000)
          scenarioResults.push({theme,width,route,scenario:'category-bulk-selection',activated:Object.values(selection).every(value=>value===true),visiblePanel:selection.fit===true,...selection})
        }
        if (route === '/tags') {
          const check=await evaluate(`(async()=>{
            const wait=async f=>{for(let i=0;i<80;i++){if(f())return true;await new Promise(r=>setTimeout(r,100))}return false};
            const cards=()=>[...document.querySelectorAll('[data-tag-card]')];
            const modal=()=>document.querySelector('[data-tag-modal]');
            const ready=await wait(()=>cards().length===8);
            if(!ready)return {ready:false};
            const icons=cards().map(c=>c.querySelector('[data-tag-icon]'));
            const contrast=getComputedStyle(icons[0]).color==='rgb(0, 0, 0)'&&getComputedStyle(icons[1]).color==='rgb(255, 255, 255)';
            const large=icons.every(el=>el.getBoundingClientRect().width>=59);
            const fit=cards().every(c=>c.scrollWidth<=c.clientWidth+1&&c.getBoundingClientRect().right<=innerWidth+1);
            const links=cards().every(c=>!!c.querySelector('a[href^="/tags/"]'));
            const actions=cards().every(c=>c.querySelector('[data-tag-edit]').getBoundingClientRect().width>20&&c.querySelector('[data-tag-delete]').getBoundingClientRect().width>20);
            cards()[0].querySelector('[data-tag-edit]').click();
            const opened=await wait(()=>modal());
            if(!opened)return {ready,opened};
            const name=()=>modal()?.querySelector('input[required]');
            const editTitle=modal().querySelector('h2').textContent.trim()==='Edit tag'&&name().value==='Tag 01';
            const set=(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));};
            set(name(),'Edited audit tag');
            modal().querySelector('[data-tag-color][aria-label="#000000"]').click();
            await wait(()=>modal().querySelector('[data-tag-preview]').textContent.includes('Edited audit tag'));
            const preview=modal().querySelector('[data-tag-preview]').textContent.includes('Edited audit tag')&&modal().querySelector('input[type="color"]').value==='#000000';
            const bounds=modal().getBoundingClientRect();
            const modalFit=bounds.width<=innerWidth&&bounds.bottom<=innerHeight+1&&modal().scrollWidth<=modal().clientWidth+1;
            modal().querySelector('button[type="submit"]').click();
            const edited=await wait(()=>!modal()&&cards().some(c=>c.textContent.includes('Edited audit tag')));
            const add=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Add New Tag');
            add?.click();
            const create=await wait(()=>modal());
            if(!create)return {ready,opened,editTitle,preview,modalFit,edited,create};
            const blankDisabled=modal().querySelector('button[type="submit"]').disabled;
            const createTitle=modal().querySelector('h2').textContent.trim()==='Create tag';
            set(name(),'New audit tag');
            await wait(()=>!modal().querySelector('button[type="submit"]').disabled);
            modal().querySelector('button[type="submit"]').click();
            const created=await wait(()=>!modal()&&cards().some(c=>c.textContent.includes('New audit tag')));
            return {ready,contrast,large,fit,links,actions,opened,editTitle,preview,modalFit,edited,create,blankDisabled,createTitle,created};
          })()`,30000)
          scenarioResults.push({theme,width,route,scenario:'tag-card-editor',activated:Object.values(check).every(v=>v===true),visiblePanel:check.modalFit===true,...check})
        }
        if (width <= 390 && (route === '/categories' || route === '/tags')) {
          let activated = false
          for (let attempt = 0; attempt < 20 && !activated; attempt++) {
            activated = await evaluate(`(() => {const button=document.querySelector('main h1')?.parentElement?.parentElement?.querySelector('button') || document.querySelector('h1')?.parentElement?.parentElement?.querySelector('button');if(!button)return false;button.click();return true})()`)
            if (!activated) await pause(250)
          }
          await pause(500)
          const detail = await evaluate(measurement.replace('const viewport = window.innerWidth', 'const viewport = '+width))
          const visiblePanel = await evaluate(`Boolean(document.querySelector('div.fixed.inset-0.z-50'))`)
          scenarioResults.push({theme,width,route,scenario:'category-tag-modal',activated,visiblePanel,...detail})
          if (width <= 320 && visiblePanel) {
            const snap = await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
            writeFileSync(resolve(screenshotFolder,(route==='/categories'?'category-modal':'tag-modal')+'-'+width+'-'+theme+'.png'),Buffer.from(snap.data,'base64'))
          }
        }
        if (width <= 390 && route === '/categories') {
          const upload = await evaluate(`(async () => {
            const modal = document.querySelector('[role="dialog"][aria-modal="true"]');
            if (!modal) return { preview: false, preset: false, validForm: false };
            const modes = [...modal.querySelectorAll('button[aria-pressed]')];
            modes[1]?.click();
            await new Promise(resolve => setTimeout(resolve, 100));
            const input = modal.querySelector('input[type="file"]');
            if (!input) return { preview: false, preset: false, validForm: false };
            const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
            const ctx = canvas.getContext('2d'); ctx.fillStyle = 'red'; ctx.fillRect(0, 0, 32, 32);
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            const transfer = new DataTransfer(); transfer.items.add(new File([blob], 'test.png', {type:'image/png'}));
            input.files = transfer.files; input.dispatchEvent(new Event('change', {bubbles:true}));
            for(let i=0;i<30 && !modal.querySelector('img[src^="data:image/"]');i++) await new Promise(resolve=>setTimeout(resolve,100));
            const preview = !!modal.querySelector('img[src^="data:image/"]');
            const previewSrc = () => modal.querySelector('img[src^="data:image/"]')?.getAttribute('src') || '';
                        const previous = previewSrc();
            const uploaded = new Image(); uploaded.src = previous; await uploaded.decode();
            const highResolution = uploaded.naturalWidth === 768 && uploaded.naturalHeight === 768 && previous.length <= 120000;
            const processor = await import('/src/utils/categoryIconImage.ts');
            const sample = document.createElement('canvas'); sample.width=1024; sample.height=512;
            const sampleCtx=sample.getContext('2d');
            sampleCtx.fillStyle='#6699cc';sampleCtx.fillRect(100,100,824,312);
            sampleCtx.fillStyle='#345678';sampleCtx.fillRect(400,100,224,312);
            const normalized=await processor.normalizeCategoryIcon(await new Promise(r=>sample.toBlob(r,'image/png')));
            const normalizedImage=new Image();normalizedImage.src=normalized;await normalizedImage.decode();
            const check=document.createElement('canvas');check.width=check.height=768;
            const checkCtx=check.getContext('2d');checkCtx.drawImage(normalizedImage,0,0);
            const alphaPreserved=checkCtx.getImageData(0,0,1,1).data[3]===0&&checkCtx.getImageData(384,384,1,1).data[3]===255;
            const aspectPreserved=checkCtx.getImageData(384,100,1,1).data[3]===0&&checkCtx.getImageData(384,300,1,1).data[3]===255;
            const budget=normalized.length<=120000&&normalizedImage.naturalWidth===768;
            const cachedA=processor.enhanceCategoryIconForDisplay(previous);
            const cachedB=processor.enhanceCategoryIconForDisplay(previous);
                        const enhancedImage=new Image();enhancedImage.src=await cachedA;await enhancedImage.decode();
            const cachePreserved=cachedA===cachedB&&enhancedImage.naturalWidth===512;
            // Measure real visible-scale edge contrast, not merely the encoded pixel count.
            const soft=document.createElement('canvas');soft.width=soft.height=128;
            const sc=soft.getContext('2d');sc.fillStyle='#777777';sc.fillRect(0,0,128,128);
            const gradient=sc.createLinearGradient(54,0,74,0);gradient.addColorStop(0,'#777777');gradient.addColorStop(1,'#aaaaaa');
            sc.fillStyle=gradient;sc.fillRect(54,0,20,128);sc.fillStyle='#aaaaaa';sc.fillRect(74,0,54,128);
            // A softer realistic edge with narrow bars, sampled at the card's display width.
            sc.fillStyle='#999999';sc.fillRect(29,24,6,80);
            const original=soft.toDataURL();
            const improved=new Image();improved.src=await processor.enhanceCategoryIconForDisplay(original);await improved.decode();
            const measure=source=>{const c=document.createElement('canvas');c.width=c.height=76;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(source,0,0,76,76);const d=x.getImageData(0,0,76,76).data;let edge=0;for(let y=20;y<56;y++)for(let i=12;i<64;i++){const at=(y*76+i)*4;edge+=Math.abs(d[at]-d[at-4]);}return {edge,flat:d[(10*76+5)*4]};};
            const before=measure(soft),after=measure(improved);
            const strongerEdges=after.edge>before.edge*1.12&&Math.abs(after.flat-before.flat)<=1;
            const sourceButtons = [...modal.querySelectorAll('div[role="group"] button[aria-pressed]')];
            sourceButtons[1]?.click();
            await new Promise(resolve => setTimeout(resolve, 60));
            const urlInput = modal.querySelector('input[inputmode="url"]');
            const originalFetch = window.fetch;
            ctx.fillStyle = 'blue'; ctx.fillRect(0, 0, 32, 32);
            const urlBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            window.fetch = async (url, options) => String(url) === 'https://example.invalid/icon.png'
              ? new Response(urlBlob, {headers:{'content-type':'image/png'}})
              : String(url) === 'https://example.invalid/bad.png'
                ? new Response('missing', {status:404})
                : originalFetch(url, options);
            const loadUrl = async value => {
              if (!urlInput) return;
              urlInput.value = value; urlInput.dispatchEvent(new Event('input', {bubbles:true}));
              await new Promise(resolve => setTimeout(resolve, 30));
              urlInput.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true, cancelable:true}));
            };
            await loadUrl('https://example.invalid/icon.png');
            for (let i=0;i<30 && previewSrc()===previous;i++) await new Promise(resolve=>setTimeout(resolve,100));
            const url = !!previewSrc() && previewSrc() !== previous;
            const beforeError = previewSrc();
            await loadUrl('https://example.invalid/bad.png');
            for (let i=0;i<20 && !modal.querySelector('[role="alert"]');i++) await new Promise(resolve=>setTimeout(resolve,80));
            const urlError = !!modal.querySelector('[role="alert"]') && previewSrc() === beforeError;
            window.fetch = originalFetch;
            sourceButtons[2]?.click();
            await new Promise(resolve => setTimeout(resolve, 60));
            const pasteTarget = modal.querySelector('[data-icon-paste]');
            ctx.fillStyle = 'green'; ctx.fillRect(0, 0, 32, 32);
            const clipBlob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
            const pasted = new DataTransfer();
            pasted.items.add(new File([clipBlob], 'clipboard.png', {type:'image/png'}));
            const beforePaste = previewSrc();
            pasteTarget?.dispatchEvent(new ClipboardEvent('paste', {clipboardData:pasted, bubbles:true, cancelable:true}));
            for(let i=0;i<30 && previewSrc()===beforePaste;i++) await new Promise(resolve=>setTimeout(resolve,100));
            const clipboard = !!previewSrc() && previewSrc() !== beforePaste;
            const beforeRead = previewSrc();
            ctx.fillStyle = 'orange'; ctx.fillRect(0, 0, 32, 32);
            const readBlob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
            Object.defineProperty(navigator.clipboard, 'read', {configurable:true, value:async()=>[{types:['image/png'],getType:async()=>readBlob}]});
            pasteTarget?.click();
            for(let i=0;i<30 && previewSrc()===beforeRead;i++) await new Promise(resolve=>setTimeout(resolve,100));
            const clipboardButton = !!previewSrc() && previewSrc() !== beforeRead;
            delete navigator.clipboard.read;
            const name = modal.querySelector('input[required]');
            name.value = 'Audit category'; name.dispatchEvent(new Event('input', {bubbles:true}));
            await new Promise(resolve=>setTimeout(resolve,60));
            const validForm = !modal.querySelector('button[type="submit"]')?.disabled;
            modes[0].click(); await new Promise(resolve=>setTimeout(resolve,60));
            modal.querySelector('button[aria-label="book"]')?.click();
            await new Promise(resolve=>setTimeout(resolve,60));
            const preset = !modal.querySelector('img[src^="data:image/"]') && modal.querySelector('button[aria-label="book"]')?.getAttribute('aria-pressed') === 'true';
            return {preview, preset, validForm, url, urlError, clipboard, clipboardButton,highResolution,alphaPreserved,aspectPreserved,budget,cachePreserved,strongerEdges};
          })()`)
          scenarioResults.push({theme,width,route,scenario:'category-custom-icon',activated:upload.preview && upload.validForm && upload.url && upload.urlError && upload.clipboard && upload.clipboardButton && upload.highResolution && upload.alphaPreserved && upload.aspectPreserved && upload.budget && upload.cachePreserved && upload.strongerEdges,visiblePanel:upload.preset,...upload})
        }
        if (width <= 390 && route === '/about') {
          await evaluate(`document.querySelector('header div.flex.items-center > button:last-child')?.click()`)
          await pause(220)
          const nav = await evaluate(`Boolean(document.querySelector('header nav.flex.flex-col'))`)
          scenarioResults.push({theme,width,route,scenario:'header-mobile-menu',visiblePanel:nav})
        }
      }
    }
  }
  writeFileSync(output,JSON.stringify({timestamp:new Date().toISOString(),widths,height,locale,longContent,themes,routes,results,scenarios:scenarioResults,errors,consoleWarnings},null,2))
  const overflow=results.filter(x=>x.scrollWidth>x.width+2||x.overflowing?.length)
  const failedRender=results.filter(x=>!x.visibleCount || x.layoutViewport !== x.width)
  const failedInteractions=scenarioResults.filter(x=>
    x.visiblePanel !== true || x.activated === false || x.selected === false ||
    x.barVisible === false || x.backdropClickKeepsOpen === false ||
    x.longNameClipped === false || x.panel?.fits === false ||
    x.scrollWidth > x.width+2 || x.overflowing?.length > 0)
  if(fontAudit)console.log('TYPOGRAPHY '+JSON.stringify({total:scenarioResults.length,passed:scenarioResults.filter(s=>s.activated).length,routes:scenarioResults.map(s=>({route:s.route,ok:s.activated})),errors:errors.length}));
  console.log('AUDIT '+results.length+' samples; '+overflow.length+' overflow samples; '+
    failedRender.length+' failed renders; '+failedInteractions.length+' failed interactions; '+
    errors.length+' JS exceptions')
  console.log('REPORT '+output)
  if(overflow.length || failedRender.length || failedInteractions.length || errors.length) {
    console.error('Responsive audit failed. Inspect '+output)
    process.exitCode=1
  }
} finally {
  try {socket?.close()} catch{}
  for (const child of children.reverse()) {
    if(child?.pid) try {execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true})}catch{try{child.kill()}catch{}}
  }
  try{rmSync(tempDir,{recursive:true,force:true})}catch{}
}
