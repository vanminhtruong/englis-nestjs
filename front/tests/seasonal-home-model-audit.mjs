/**
 * Isolated Chromium smoke checks for the procedural Home scenes.
 * node tests/responsive-audit.mjs --seasonal-model-only --widths=1280,390 --theme=both
 * Add --seasonal-model-fallback to emulate a browser that blocks WebGL.
 */
import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const ids = ['christmas','newYear','tet','womensDay','hungKings','aprilMay','nationalDay','midAutumn','vietnamWomensDay','halloween','teachersDay']
const selector = '[data-seasonal-model]'

function probeBrowser(fallback) {
  const probe = window.__seasonalSceneProbe = { draws:0, request:false, sample:null, observe:false, cues:[], firstTreeAt:null, firstTreeVertices:null, firstHalloween:null, halloweenFrames:null, batDraws:0, batTime:0, batVertices:0 }
  if (fallback) {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(kind,...args) {
      return kind.startsWith('webgl') ? null : getContext.call(this,kind,...args)
    }
    return
  }
  const proto=WebGLRenderingContext.prototype
  const cueUniforms=new WeakSet(), flightUniforms=new WeakSet(), turnUniforms=new WeakSet()
  let batPass=false
  const getUniform=proto.getUniformLocation, sendCue=proto.uniform2f, sendFloat=proto.uniform1f, sendTurn=proto.uniform4f
  proto.uniform4f=function(location,sy,cy,sp,cp){
    if(turnUniforms.has(location))probe.pitch=Math.atan2(sp,cp)
    return sendTurn.apply(this,arguments)
  }
  proto.uniform1f=function(location,value){
    if(flightUniforms.has(location)){batPass=true;probe.batTime=value}
    return sendFloat.apply(this,arguments)
  }
  proto.getUniformLocation=function(program,name){
    const location=getUniform.apply(this,arguments)
    if(location && name==='uTurns') turnUniforms.add(location)
    if(location && name==='uGlowCue') cueUniforms.add(location)
    if(location && name==='uFlightTime') flightUniforms.add(location)
    return location
  }
  proto.uniform2f=function(location,order,gain){
    if(probe.observe && cueUniforms.has(location)) probe.cues.push([performance.now(),order,gain])
    return sendCue.apply(this,arguments)
  }
  let beforeGlow
  for(const method of ['drawArrays','drawElements']){
    const draw=proto[method]
    proto[method]=function(...args){
      draw.apply(this,args)
      sampleDraw.call(this,args[0],method==='drawArrays'?args[2]:args[1])
    }
  }
  function sampleDraw(mode,count){
    if (!this.canvas.closest('[data-seasonal-model]')) return
    const w=this.drawingBufferWidth,h=this.drawingBufferHeight
    if(mode===this.POINTS && beforeGlow && probe.sample) {
      const data=new Uint8Array(w*h*4)
      this.readPixels(0,0,w,h,this.RGBA,this.UNSIGNED_BYTE,data)
      let lit=0,topLit=0,lowerLit=0
      for(let i=0;i<data.length;i+=32) {
        const brightness=data[i]+data[i+1]+data[i+2]-beforeGlow[i]-beforeGlow[i+1]-beforeGlow[i+2]
        if(brightness < 7 && data[i+3]-beforeGlow[i+3] < 5) continue
        const y=Math.floor(i/4/w)/h
        lit++
        if(y>.79)topLit++
        if(y<.75)lowerLit++
      }
      probe.sample.glow={count,lit,topLit,lowerLit}
      beforeGlow=undefined
      return
    }
    if(mode!==this.TRIANGLES) return
    if(batPass){batPass=false;probe.batDraws++;probe.batVertices=count;return}
    probe.draws++
    if(this.canvas.closest('[data-seasonal-model="halloween"]')){
      if(!probe.firstHalloween){
        probe.firstHalloween={ms:performance.now(),indices:count,buffer:[w,h]}
        const canvas=this.canvas
        const detect=()=>{
          if(!canvas.isConnected)return
          let opacity=1
          for(let el=canvas;el;el=el.parentElement){
            const style=getComputedStyle(el)
            if(style.display==='none')opacity=0
            opacity*=Number(style.opacity)
          }
          if(opacity>.85 && canvas.getBoundingClientRect().top<innerHeight){
            probe.firstHalloween.visibleMs=performance.now()
          }else if(performance.now()-probe.firstHalloween.ms<8000)requestAnimationFrame(detect)
        }
        requestAnimationFrame(detect)
      }
      probe.halloweenFrames?.push([performance.now(),w,h])
    }
    if(probe.firstTreeAt===null && this.canvas.closest('[data-seasonal-model="christmas"]')){
      probe.firstTreeAt=performance.now()
      probe.firstTreeVertices=count
    }
    beforeGlow=undefined
    if (!probe.request) return
    probe.request=false
    const data=new Uint8Array(w*h*4)
    this.readPixels(0,0,w,h,this.RGBA,this.UNSIGNED_BYTE,data)
    let filled=0,hash=0,covered=0,centerCount=0
    for(let i=0;i<data.length;i+=76) if(data[i+3]>0) {
      filled++; hash=(Math.imul(hash,33)+data[i]+7*data[i+1]+13*data[i+2])|0
    }
    for(let y=.31;y<.66;y+=.025) for(const x of [.478,.5,.522]){
      centerCount++
      if(data[(Math.floor(y*h)*w+Math.floor(x*w))*4+3] > 210) covered++
    }
    probe.sample={filled,hash,core:covered/centerCount}
    beforeGlow=data
  }
}
export const sceneProbeScript = fallback => '('+probeBrowser.toString()+')('+fallback+')'

async function auditHalloweenReload({run,evaluate,send,pause,width,theme,setPreview}) {
  await setPreview('halloween')
  const sample=async()=>{
    const oldOrigin=await evaluate("(history.scrollRestoration='manual',performance.timeOrigin)")
    await send('Page.reload',{ignoreCache:false})
    let scrolled=false
    for(let i=0;i<130;i++){
      try{
        const data=await run((allowScroll,oldOrigin)=>{
          if(performance.timeOrigin===oldOrigin)return null
          const first=window.__seasonalSceneProbe?.firstHalloween
          if(!first?.visibleMs){
            const stage=document.querySelector('[data-seasonal-model="halloween"]')
            const rect=stage?.getBoundingClientRect()
            if(allowScroll && stage && rect && (rect.top>=innerHeight*.84 || rect.bottom<=0)){
              stage.scrollIntoView({block:'center',behavior:'instant'})
              return {scrolled:true}
            }
            if(!first || !stage || !rect || rect.top>=innerHeight || rect.bottom<=0 ||
              stage.dataset.modelRenderer!=='webgl')return null
            let opacity=1
            for(let el=stage;el;el=el.parentElement)opacity*=Number(getComputedStyle(el).opacity)
            if(opacity<=.85)return null
            first.visibleMs=performance.now()
          }
          const marks=performance.getEntriesByType('mark').filter(e=>e.name.startsWith('halloween-scene:'))
          const mesh=performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.mesh.gz'))
          return {origin:performance.timeOrigin,...first,
            marks:Object.fromEntries(marks.map(e=>[e.name.slice(16),Math.round(e.startTime)])),
            mesh:mesh.map(e=>({ms:Math.round(e.startTime),bytes:e.transferSize}))}
        },width<768 && (!scrolled || i%10===0),oldOrigin)
        if(data?.scrolled)scrolled=true
        if(data?.origin && data.origin!==oldOrigin)return {...data,scrolled}
      }catch{}
      await pause(90)
    }
    return null
  }
  const normal=[]
  for(let i=0;i<3;i++)normal.push(await sample())
  const performance=await run(async()=>{
    const probe=window.__seasonalSceneProbe
    probe.halloweenFrames=[]
    const batStart=probe.batDraws, timeStart=probe.batTime
    await new Promise(done=>setTimeout(done,2200))
    const frames=probe.halloweenFrames
    probe.halloweenFrames=null
    const gaps=frames.slice(1).map((f,i)=>f[0]-frames[i][0]).sort((a,b)=>a-b)
    const elapsed=(frames.at(-1)?.[0]||0)-(frames[0]?.[0]||0)
    return {fps:elapsed>0?+(gaps.length*1000/elapsed).toFixed(1):0,
      p95ms:+(gaps[Math.floor(gaps.length*.95)]||0).toFixed(1),buffer:frames.at(-1)?.slice(1),
      batVertices:probe.batVertices,batAnimated:probe.batTime>timeStart+1,
      batsInOneDraw:probe.batDraws-batStart===frames.length}
  })
  const storm=await run(async()=>{
    const sky=document.querySelector('[data-halloween-sky]')
    const flash=sky?.querySelector('[data-halloween-lightning]')
    const animation=flash?.getAnimations()[0]
    if(!sky || !flash || !animation)return {present:false}
    const playing=getComputedStyle(flash).animationPlayState==='running'
    animation.currentTime=Number(animation.effect.getTiming().duration)*.09
    const peak=Number(getComputedStyle(flash).opacity)
    const opacityAt=(fraction)=>{
      animation.currentTime=Number(animation.effect.getTiming().duration)*fraction
      return Number(getComputedStyle(flash).opacity)
    }
    const firstPulse=opacityAt(.0635)
    const gap=opacityAt(.073)
    animation.currentTime=Number(animation.effect.getTiming().duration)*.09
    const stage=sky.closest('[data-seasonal-model]')
    window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})
    await new Promise(done=>setTimeout(done,260))
    const offscreen=getComputedStyle(flash).animationPlayState==='paused'
    stage?.scrollIntoView({block:'center',behavior:'instant'})
    await new Promise(done=>setTimeout(done,260))
    const resumed=getComputedStyle(flash).animationPlayState==='running'
    const middle=sky.querySelector('linearGradient stop[offset=".31"]')
    const middleColor=middle ? getComputedStyle(middle).stopColor : null
    return {present:true,playing,peak,offscreen,resumed,middleColor,firstPulse,gap}
  })
  if(storm.present && width===1280){
    const clip=await run(async()=>{
      const sky=document.querySelector('[data-halloween-sky]')
      const flash=sky?.querySelector('[data-halloween-lightning]')
      const animation=flash?.getAnimations()[0]
      if(!sky||!animation)return null
      sky.scrollIntoView({block:'center',behavior:'instant'})
      animation.pause()
      animation.currentTime=Number(animation.effect.getTiming().duration)*.09
      for(let i=0;i<35;i++){
        const r=sky.getBoundingClientRect()
        let opacity=1
        for(let el=sky;el;el=el.parentElement)opacity*=Number(getComputedStyle(el).opacity)
        if(r.bottom>0&&r.top<innerHeight&&opacity>.98){
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
          return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1}
        }
        await new Promise(done=>setTimeout(done,50))
      }
      return null
    })
    if(clip){
      const shot=await send('Page.captureScreenshot',{format:'png',fromSurface:true})
      writeFileSync(resolve(tmpdir(),'vocab-halloween-lightning-close-'+theme+'.png'),Buffer.from(shot.data,'base64'))
    }
  }
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await setPreview(null)
  await pause(120)
  await setPreview('halloween')
  await pause(350)
  await run(()=>document.querySelector('[data-seasonal-model="halloween"]')?.scrollIntoView({block:'center',behavior:'instant'}))
  await pause(350)
  const still=await run(()=>{
    const el=document.querySelector('[data-seasonal-model="halloween"]')
    const canvas=el?.querySelector('canvas')
    const {left=0,right=0}=el?.getBoundingClientRect()||{}
    return {buffer:canvas?[canvas.width,canvas.height]:null,fits:left>=-1&&right<=innerWidth+1}
  })
  const frozenBefore=await evaluate('window.__seasonalSceneProbe.batTime')
  await pause(260)
  const reducedMotion=await evaluate('window.__seasonalSceneProbe.batTime')===frozenBefore
  const noFlashOnReduced=await run(()=>{
    const flash=document.querySelector('[data-halloween-lightning]')
    return !!flash && !flash.getAnimations().length && Number(getComputedStyle(flash).opacity)===0
  })
  if(normal.every(Boolean)){
    const shot=await send('Page.captureScreenshot',{format:'png',fromSurface:true})
    writeFileSync(resolve(tmpdir(),'vocab-halloween-reload-'+width+'-'+theme+'.png'),Buffer.from(shot.data,'base64'))
  }
  await send('Emulation.setEmulatedMedia',{features:[]})
  await send('Network.setBlockedURLs',{urls:['*.mesh.gz']})
  let worker
  try{worker=await sample()}
  finally{await send('Network.setBlockedURLs',{urls:[]})}
  const pass=normal.every(r=>r?.marks?.baked!==undefined && r?.indices===normal[0]?.indices) &&
    worker?.marks?.worker!==undefined && worker.indices===normal[0]?.indices &&
    still.fits && !!still.buffer?.[0] && performance.fps>30 && reducedMotion &&
    performance.batVertices>0 && performance.batAnimated && performance.batsInOneDraw &&
    storm.present && storm.playing && storm.peak>.5 && storm.offscreen && storm.resumed && noFlashOnReduced &&
    storm.middleColor===(theme==='dark' ? 'rgb(16, 23, 34)' : 'rgb(140, 156, 166)') &&
    (theme==='dark' ? (storm.firstPulse>.45 && storm.gap<.20 && storm.peak>.85) : storm.gap>.70)
  console.log('HALLOWEEN_RELOAD '+width+' '+theme+' '+JSON.stringify({pass,normal,worker,performance,still,reducedMotion,storm,noFlashOnReduced}))
  return {pass,normal,worker,performance,still}
}

export async function auditSeasonalModels({ evaluate, send, pause, width, theme, fallback }) {
  const run = (fn,...args) => evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')')
  const wait = (query, count=150) => run(async (query,count)=>{
    for(let i=0;i<count;i++){
      if (document.querySelector(query)) return true
      await new Promise(r=>setTimeout(r,100))
    }
    return false
  },query,count)
  const cube = '[data-seasonal-home] .cube'
  if (!await wait(cube)) {
    await send('Page.reload',{ignoreCache:true})
    if (!await wait(cube)) throw new Error('Home fixture did not mount')
  }
  const setPreview = id => run(id=>{
    const key='vocabmaster.seasonal-preview'
    if(id) localStorage.setItem(key,id)
    else localStorage.removeItem(key)
    window.dispatchEvent(new StorageEvent('storage',{key}))
  },id)
  if(process.argv.includes('--home-model-drag-direction')){
    await setPreview('christmas')
    const sel='[data-seasonal-model="christmas"][data-model-renderer="webgl"]'
    await run(()=>document.querySelector('[data-home-model-expand]')?.scrollIntoView({block:'center',behavior:'instant'}))
    if(!await wait(sel,200))throw new Error('Christmas WebGL did not render')
    const cases=[]
    for(const modal of [false,true]){
      if(modal)await run(()=>document.querySelector('[data-home-model-expand]').click())
      await pause(400)
      const point=await run(sel=>{
        const stage=document.querySelector(sel),r=stage.getBoundingClientRect()
        return [.25,.35,.65,.75].flatMap(f=>[.35,.45,.55].map(y=>({x:Math.round(r.x+r.width*f),y:Math.round(r.y+r.height*y)}))).find(p=>[p.y,p.y+24].every(y=>{
          const hit=document.elementFromPoint(p.x,y)
          return hit?.closest('[data-seasonal-model]')===stage&&!hit.closest('button')
        }))
      },sel)
      if(!point)throw new Error('No unobstructed drag point')
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',...point})
      await pause(150)
      const pitch=()=>evaluate('window.__seasonalSceneProbe.pitch')
      const before=await pitch()
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...point})
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,x:point.x,y:point.y+24})
      await pause(120)
      const down=await pitch()
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,...point})
      await pause(120)
      const up=await pitch()
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,...point})
      cases.push({modal,downFollowsMouse:down<before-.05,upFollowsMouse:up>down+.05,returnsToStart:Math.abs(up-before)<.02})
      if(modal)await run(()=>document.querySelector('[data-home-model-close]').click())
    }
    const pass=cases.every(c=>c.downFollowsMouse&&c.upFollowsMouse&&c.returnsToStart)
    console.log('CHRISTMAS_DRAG_DIRECTION '+theme+' '+JSON.stringify({pass,cases}))
    return {pass,cases}
  }
  if(process.argv.includes('--home-model-preview-fps')){
    await setPreview('christmas')
    const sel='[data-seasonal-model="christmas"][data-model-renderer="webgl"]'
    await run(()=>document.querySelector('[data-home-model-expand]')?.scrollIntoView({block:'center',behavior:'instant'}))
    if(!await wait(sel,200))throw new Error('Christmas WebGL did not render')
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1})
    const perf=await run(async sel=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms))
      const m=document.querySelector(sel),d=document.querySelector('#home-model-preview')
      const expand=document.querySelector('[data-home-model-expand]'),close=document.querySelector('[data-home-model-close]')
      const probe=window.__seasonalSceneProbe
      const original=m.querySelector('canvas')
      const measure=async()=>{
        await sleep(850)
        const n=probe.draws, t=performance.now(), intervals=[]
        let last=t
        await new Promise(done=>{
          const sample=now=>{
            intervals.push(now-last);last=now
            if(now-t<1500)requestAnimationFrame(sample);else done()
          }
          requestAnimationFrame(sample)
        })
        intervals.sort((a,b)=>a-b)
        return {fps:+((probe.draws-n)*1000/(performance.now()-t)).toFixed(1),p95ms:+(intervals[Math.floor(intervals.length*.95)]||0).toFixed(1)}
      }
      const inline=await measure()
      const buttonBox=expand.getBoundingClientRect()
      const hit=document.elementFromPoint(buttonBox.left+buttonBox.width/2,buttonBox.top+buttonBox.height/2)
      if(!hit || !expand.contains(hit))throw new Error('Expand button is obscured')
      expand.click()
      await sleep(350)
      const modal=await measure()
      const sameCanvas=d.matches(':modal')&&m.querySelector('canvas')===original
      m.querySelector('.seasonal-power').click()
      await sleep(150)
      const chase=await measure()
      close.click()
      await sleep(350)
      const restored=await measure()
      return {inline,modal,chase,restored,sameCanvas,trianglesPreserved:probe.firstTreeVertices>0,closed:!d.matches(':modal'),renderer:m.dataset.modelRenderer}
    },sel)
    const pass=perf.sameCanvas&&perf.trianglesPreserved&&perf.closed&&perf.renderer==='webgl'
    console.log('CHRISTMAS_PREVIEW_FPS '+theme+' '+JSON.stringify({pass,perf}))
    return {pass,perf}
  }
  if(process.argv.includes('--home-model-preview')){
    const cases=[]
    for(const id of [null,'christmas','halloween']){
      await setPreview(id)
      const sel=id?'[data-seasonal-model="'+id+'"]':'.cube-container'
      if(!await wait(sel))throw new Error('Preview model unavailable: '+id)
      await run(s=>document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'}),sel)
      if(id && !await wait(sel+'[data-model-renderer]:not([data-model-renderer="pending"])',250))throw new Error('Preview model not rendered: '+id)
      const result=await run(async (sel,id,theme)=>{
        const sleep=ms=>new Promise(r=>setTimeout(r,ms))
        const d=document.querySelector('#home-model-preview'),m=document.querySelector(sel)
        const button=document.querySelector('[data-home-model-expand]')
        const close=document.querySelector('[data-home-model-close]')
        const originalWidth=m.clientWidth, originalCanvas=m.querySelector('canvas')
        const originalOverflow=getComputedStyle(document.documentElement).overflowY
        if(id==='christmas'){m.querySelector('.seasonal-power').click();await sleep(100)}
        const originalLight=m.querySelector('.seasonal-power')?.dataset.lightMode
        const checks={initial:!d.matches(':modal') && d.open && originalWidth>0 && getComputedStyle(close.parentElement).display==='none'}
        for(let i=0;i<3;i++){
          button.click()
          await sleep(250)
          const r=d.getBoundingClientRect()
          checks['open'+i]=d.matches(':modal') && document.querySelector(sel)===m && document.querySelectorAll(sel).length===1 &&
            m.querySelector('canvas')===originalCanvas && m.clientWidth>originalWidth &&
            r.left>=-1 && r.right<=innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1 &&
            Math.abs((r.left+r.right)/2-document.documentElement.clientWidth/2)<3 && Math.abs((r.top+r.bottom)/2-innerHeight/2)<3 &&
            getComputedStyle(document.documentElement).overflowY==='hidden' &&
            getComputedStyle(d).backgroundColor===(theme==='dark'?'rgb(0, 0, 0)':'rgb(255, 255, 255)') &&
            (!originalLight || m.querySelector('.seasonal-power')?.dataset.lightMode===originalLight) &&
            (!originalCanvas || originalCanvas.width>0) && document.activeElement===close
          d.dispatchEvent(new Event('cancel',{cancelable:true}))
          checks['cancel'+i]=d.matches(':modal')
          close.click()
          for(let frame=0;frame<40&&d.matches(':modal');frame++)await sleep(25)
          checks['close'+i]=!d.matches(':modal') && d.open && document.querySelector(sel)===m &&
            m.querySelector('canvas')===originalCanvas && Math.abs(m.clientWidth-originalWidth)<=1 &&
            getComputedStyle(document.documentElement).overflowY===originalOverflow && document.activeElement===button
        }
        return {checks,renderer:m.dataset.modelRenderer||'css'}
      },sel,id,theme)
      const pass=Object.values(result.checks).every(Boolean)
      cases.push({id:id||'cube',pass,...result})
    }
    const pass=cases.every(c=>c.pass)
    console.log('HOME_MODEL_PREVIEW '+theme+' '+JSON.stringify({pass,cases}))
    return {pass,cases}
  }
  if(process.argv.includes('--seasonal-model-halloween')){
    return auditHalloweenReload({run,evaluate,send,pause,width,theme,setPreview})
  }
  if(process.argv.includes('--seasonal-model-reload')){
    const sample=async()=>{
      const oldOrigin=await evaluate('performance.timeOrigin')
      await send('Page.reload',{ignoreCache:false})
      for(let i=0;i<115;i++){
        try{
          const data=await evaluate(`(() => {
            if(!window.__seasonalSceneProbe?.firstTreeAt) return null
            const marks=performance.getEntriesByType('mark').filter(e=>e.name.startsWith('christmas-scene:'))
              .map(e=>[e.name,+e.startTime.toFixed(1)])
            const frame=document.querySelector('[data-seasonal-model="christmas"] canvas')
            return {origin:performance.timeOrigin, ms:+window.__seasonalSceneProbe.firstTreeAt.toFixed(1),
              canvasPixels:frame?.width, vertices:window.__seasonalSceneProbe.firstTreeVertices, marks}
          })()`)
          if(data&&data.origin!==oldOrigin)return data
        }catch{}
        await pause(100)
      }
      return null
    }
    await evaluate("localStorage.setItem('vocabmaster.seasonal-preview','christmas')")
    const samples=[]
    for(let i=0;i<4;i++){
      samples.push(await sample())
      if(i===0)for(let wait=0;wait<25;wait++){
        if(await evaluate("performance.getEntriesByName('christmas-scene:cache-written').length>0"))break
        await pause(100)
      }
      else await pause(200)
    }
    const complete=samples.filter(Boolean)
    const identical=complete.length===4 && complete.every(x=>x.vertices===complete[0].vertices)
    const cacheHits=complete.slice(1).filter(x=>x.marks.some(([mark])=>mark==='christmas-scene:cache')).length
    const pass=identical && cacheHits>0
    const ordered=samples.slice(1).filter(Boolean).map(x=>x.ms).sort((a,b)=>a-b)
    console.log('CHRISTMAS_RELOAD '+width+' '+theme+' '+JSON.stringify({pass,identical,cacheHits,cold:samples[0],warmMedian:ordered[1],warm:samples.slice(1)}))
    return {pass,samples,warmMedian:ordered[1]}
  }
  const dragOnly=process.argv.includes('--seasonal-model-drag-only')
  const cases = []
  for(const id of dragOnly?['christmas']:ids) {
    await setPreview(id)
    const target=selector.slice(0,-1)+'="'+id+'"]'
    if(!await wait(target,75)) throw new Error('Missing seasonal model: '+id)
    await run(sel=>document.querySelector(sel).scrollIntoView({block:'center',behavior:'instant'}),target)
    const renderer=fallback?'still':'webgl'
    if(!await wait(target+'[data-model-renderer="'+renderer+'"]',75)) {
      throw new Error('Unexpected renderer for '+id+': '+ await run(s=>document.querySelector(s).dataset.modelRenderer,target))
    }
    const result=await run(async ({target,cube,fallback})=>{
      const stage=document.querySelector(target), canvas=[...stage.querySelectorAll('canvas')].find(c=>c.clientWidth>0)
      const bounds=stage.getBoundingClientRect()
      const halloween=stage.dataset.seasonalModel==='halloween'
      const cap=halloween ? 2048 : stage.dataset.seasonalModel==='christmas' ? 900 : 720
      const crisp=!halloween || canvas.width>=Math.min(2048,stage.clientWidth*(stage.clientWidth>420?2.65:3))*.54
      const fit=crisp && bounds.left>=-1 && bounds.right<=innerWidth+1 && canvas.width<=cap && canvas.height<=cap
      let sample
      if(fallback) {
        const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
        let filled=0,hash=0
        for(let i=0;i<data.length;i+=76) if(data[i+3]>0) {
          filled++;hash=(Math.imul(hash,33)+data[i]+7*data[i+1]+13*data[i+2])|0
        }
        sample={filled,hash}
      } else {
        const probe=window.__seasonalSceneProbe
        probe.sample=null;probe.request=true
        for(let i=0;i<60&&!probe.sample;i++) await new Promise(r=>setTimeout(r,50))
        sample=probe.sample
      }
      return {fit,cube:!!document.querySelector(cube),w:canvas.width,h:canvas.height,sample}
    },{target,cube,fallback})
    cases.push({id,...result})
    if (id==='christmas' && !fallback && width===1280) {
      const shot=await send('Page.captureScreenshot',{format:'png',fromSurface:true})
      writeFileSync(resolve(tmpdir(),'vocab-seasonal-tree-'+theme+'.png'),Buffer.from(shot.data,'base64'))
    }
  }
  let perf
  if (!fallback) {
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1})
    await setPreview('christmas')
    await pause(500)
    perf=await run(async selector=>{
      const probe=window.__seasonalSceneProbe
      const n=probe.draws,t0=performance.now()
      const delays=[];let last=0
      await new Promise(done=>{
        const tick=t=>{
          if(last) delays.push(t-last)
          last=t
          if(t-t0<1800) requestAnimationFrame(tick);else done()
        }
        requestAnimationFrame(tick)
      })
      const fps=Math.round((probe.draws-n)*1000/(performance.now()-t0))
      delays.sort((a,b)=>a-b)
      window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})
      await new Promise(r=>setTimeout(r,500))
      const off=probe.draws
      await new Promise(r=>setTimeout(r,400))
      const paused=probe.draws===off
      document.querySelector(selector).scrollIntoView({block:'center',behavior:'instant'})
      await new Promise(r=>setTimeout(r,500))
      return {fps,p95ms:+(delays[Math.floor(delays.length*.95)]||0).toFixed(1),paused,resumed:probe.draws>off}
    },selector)
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
    await pause(250)
    const count=await evaluate('window.__seasonalSceneProbe.draws')
    await pause(420)
    perf.reduced=count===await evaluate('window.__seasonalSceneProbe.draws')
    await run(sel=>document.querySelector(sel).scrollIntoView({block:'center',behavior:'instant'}),selector)
    await pause(350)
    const target=await run(async sel=>{
      const el=document.querySelector(sel)
      for(let attempt=0;attempt<8;attempt++){
        const r=el.getBoundingClientRect()
        const choices=[.46,.53,.38,.63,.70,.30].flatMap(y=>[.44,.52,.58,.34,.68].map(x=>({
          x:Math.round(r.x+r.width*x),y:Math.round(r.y+r.height*y)
        }))).filter(p=>{
          const hit=document.elementFromPoint(p.x,p.y)
          return hit?.closest('[data-seasonal-model]')===el && !hit.closest('button')
        })
        if(choices.length)return {points:choices.slice(0,3)}
        window.scrollTo({top:scrollY+r.top-Math.max(100,innerHeight*.17),behavior:'instant'})
        await new Promise(resolve=>setTimeout(resolve,130))
      }
      const r=el.getBoundingClientRect()
      const hit=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.44)
      return {points:[], box:[r.x,r.y,r.width,r.height], scroll:scrollY, viewport:[innerWidth,innerHeight],
        hit:hit?.tagName,hitClass:hit?.getAttribute('class'),opacity:getComputedStyle(el).opacity,
        mouse:getComputedStyle(el).pointerEvents}
    },selector)
    const centers=target.points
    if(!centers.length) console.log('SEASONAL_DRAG_MISS '+JSON.stringify(target))
    perf.dragged=false
    const coreAngles=[]
    for(const [angle,center] of centers.entries()){
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',...center})
      await pause(90)
      const before=await evaluate('window.__seasonalSceneProbe.draws')
      await evaluate('window.__seasonalSceneProbe.sample=null;window.__seasonalSceneProbe.request=true')
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...center})
      const delta=[{x:0,y:44},{x:48,y:0},{x:-84,y:0}][angle]
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',buttons:1,x:center.x+delta.x,y:center.y+delta.y})
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,x:center.x+delta.x,y:center.y+delta.y})
      await pause(150)
      const out=await evaluate('({draws:window.__seasonalSceneProbe.draws, sample:window.__seasonalSceneProbe.sample})')
      perf.dragged||=out.draws>before
      if(out.sample)coreAngles.push(out.sample.core)
    }
    perf.coreAngles=coreAngles
    perf.inspectionPixels=await run(sel=>{
      const stage=document.querySelector(sel), canvas=stage.querySelector('canvas')
      return {width:canvas.width,css:stage.clientWidth}
    },selector)
    await send('Emulation.setEmulatedMedia',{features:[]})
  }
  if(dragOnly){
    console.log('CHRISTMAS_DRAG '+JSON.stringify(perf))
    return {pass:!!perf?.dragged,perf}
  }
  await setPreview('christmas')
  const power='[data-seasonal-model="christmas"] .seasonal-power:not(:disabled)'
  if(!await wait(power,75)) throw new Error('The light switch did not appear')
  await run(selector=>document.querySelector(selector).scrollIntoView({block:'center',behavior:'instant'}),power)
  await pause(300)
  const clickSwitch=async()=>{
    const measure=()=>run(selector=>{
      const el=document.querySelector(selector),r=el.getBoundingClientRect()
      const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
      return {x,y,hit:document.elementFromPoint(x,y)===el}
    },power)
    const first=await measure()
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:first.x,y:first.y})
    await pause(320)
    const {x,y,hit}=await measure()
    await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x,y})
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,x,y})
    return hit
  }
  await evaluate('window.__seasonalSceneProbe.cues=[];window.__seasonalSceneProbe.observe=true;')
  const firstHit=await clickSwitch()
  const on=await wait(power+'[data-light-mode="chase"]',20)
  const projected=await run(sel=>document.querySelector(sel).style.transform.includes('translate3d'),power)
  const sequence=fallback?await run(async selector=>{
    const overlay=[...document.querySelector(selector).querySelectorAll('canvas')].at(-1)
    let visible=false,maxAlpha=0
    for(let i=0;i<34;i++){
      await new Promise(r=>setTimeout(r,100))
      const ctx=overlay.getContext('2d'),rgba=ctx.getImageData(0,0,overlay.width,overlay.height).data
      for(let p=3;p<rgba.length;p+=4)maxAlpha=Math.max(maxAlpha,rgba[p])
      if(maxAlpha>70){visible=true;break}
    }
    return {pass:visible,maxAlpha,opacity:overlay.style.opacity,display:getComputedStyle(overlay).display}
  },selector): await run(async full=>{
    const probe=window.__seasonalSceneProbe
    const max=full ? 23500 : 2600
    const start=performance.now()
    const orders=()=>probe.cues.filter(c=>c[1]>0).map(c=>c[1]).filter((v,i,a)=>i===0||a[i-1]!==v)
    for(;;){
      const seen=orders()
      if(full ? seen.includes(47)&&seen.at(-1)===1&&seen.length>=48 : seen.length>=6)break
      if(performance.now()-start>max)break
      await new Promise(r=>setTimeout(r,90))
    }
    const seen=orders(), samples=probe.cues.filter(c=>c[1]>0)
    const wraps=!full || seen.some((n,i)=>n===47 && seen[i+1]===1)
    const sequential=seen.slice(0,5).join(',')==='1,2,3,4,5' &&
      seen.every((n,i)=>i===0||n===seen[i-1]+1||seen[i-1]===47&&n===1)
    const fallsDark=seen.slice(0,4).every(id=>samples.some(c=>c[1]===id&&c[2]<.03)&&samples.some(c=>c[1]===id&&c[2]>.9))
    const gaps=samples.slice(1).map((c,i)=>c[0]-samples[i][0]).sort((a,b)=>a-b)
    return {pass:wraps&&sequential&&fallsDark,wraps,sequential,fallsDark,seen:seen.length,
      fps:Math.round((samples.length-1)*1000/(samples.at(-1)?.[0]-samples[0]?.[0]||1)),
      p95ms:Math.round(gaps[Math.floor(gaps.length*.95)]||0)}
  },width===1280)
  const secondHit=await clickSwitch()
  const blinkOn=await wait(power+'[data-light-mode="blink"]',20)
  const blink=fallback?await run(async selector=>{
    const canvas=[...document.querySelector(selector).querySelectorAll('canvas')].at(-1)
    const levels=[]
    for(let i=0;i<23;i++){
      await new Promise(r=>setTimeout(r,75))
      levels.push(Number(canvas.style.opacity))
    }
    return {pass:Math.max(...levels)>.89&&Math.min(...levels)<.03,peak:Math.max(...levels),floor:Math.min(...levels)}
  },selector):await run(async ()=>{
    await new Promise(r=>setTimeout(r,1725))
    const levels=window.__seasonalSceneProbe.cues.filter(c=>c[1]===-1).map(c=>c[2])
    const peak=Math.max(...levels),floor=Math.min(...levels)
    return {pass:levels.length>1&&peak>.90&&floor<.03,peak,floor,samples:levels.length}
  })
  const thirdHit=await clickSwitch()
  const off=await wait(power+'[data-light-mode="steady"]',20)
  await pause(130)
  const steady=fallback || await evaluate('window.__seasonalSceneProbe.cues.at(-1)?.[1]===0')
  await evaluate('window.__seasonalSceneProbe.observe=false;')
  const switchPass=on&&blinkOn&&off&&steady&&projected&&sequence.pass&&blink.pass
  const switchState={firstHit,secondHit,thirdHit,on,blinkOn,off,steady,projected}
  await setPreview(null)
  const restored=await wait(cube,70)
  const distinct=new Set(cases.map(c=>c.sample?.hash)).size===ids.length
  const tree=cases.find(c=>c.id==='christmas')?.sample
  const glowEvents=['christmas','newYear','tet','midAutumn','halloween']
  const illuminated=fallback || (tree?.core>.96 && tree.glow?.count>=40 && tree.glow.topLit>0 &&
    tree.glow.lowerLit>6 && glowEvents.every(id=>cases.find(c=>c.id===id)?.sample?.glow?.lit>0))
  const pass=restored && switchPass && distinct && illuminated && cases.every(c=>c.fit && !c.cube && c.sample?.filled>30) &&
    (!perf || (perf.paused && perf.resumed && perf.reduced && perf.dragged))
  console.log('SEASONAL_MODEL '+width+' '+theme+' '+JSON.stringify({pass,restored,distinct,illuminated,switchPass,switchState,sequence,blink,tree,perf,models:cases.map(c=>[c.id,c.w,c.sample?.filled,c.fit])}))
  return {pass,perf,distinct,restored,illuminated,switchPass,switchState,sequence,blink}
}
