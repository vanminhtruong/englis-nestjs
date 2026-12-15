import assert from 'node:assert/strict'

export async function auditPracticeMobile({send,evaluate,pause,submissions,words,base}) {
  const cases=[]
  const wait=async(expression,timeout=10000)=>{
    const end=Date.now()+timeout
    while(Date.now()<end){
      const value=await evaluate(expression)
      if(value && !value.exception)return value
      await pause(80)
    }
    throw Error('Timed out: '+expression.slice(0,140))
  }
  const q=s=>'document.querySelector('+JSON.stringify(s)+')'
  const ready=s=>wait('!!'+q(s)+' && !'+q(s)+'.disabled')
  async function tap(selector){
    await ready(selector)
    const point=await evaluate('(()=>{const e='+q(selector)+';e.scrollIntoView({block:"center",behavior:"instant"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await pause(90)
  }
  async function key(key,code=key){
    await send('Input.dispatchKeyEvent',{type:'keyDown',key,code})
    await send('Input.dispatchKeyEvent',{type:'keyUp',key,code})
  }
  async function open(mode){
    await tap('[data-practice-mode="'+mode+'"]')
    await tap('section footer button:not([disabled])')
  }
  async function reload(){
    await send('Page.navigate',{url:base+'/practice'})
    await wait('!!document.querySelector("[data-practice-mode]")')
  }
  const assertFocus=id=>wait('document.activeElement?.id==='+JSON.stringify(id))
  const letterState=()=>evaluate('[...document.querySelectorAll("[data-practice-letter]")].map(e=>e.textContent.trim())')
  const expected=(word,answer)=>{
    let n=0,wi=0,first=true
    return [...word.toUpperCase()].map(c=>{
      if(c===' '){wi++;first=true;return ''}
      if(first&&wi<2){first=false;return c}
      first=false
      return answer[n++]?.toUpperCase()??''
    })
  }
  const missing=word=>word.split(' ').map((w,i)=>i<2?w.slice(1):w).join('')
  async function imageRound(){
    const selector='#practice-image-answer'
    await ready(selector)
    const word=await wait('document.querySelector("img.object-contain")?.alt')
    const answer=missing(word)
    assert.ok(answer.length>=3)
    await tap(selector)
    await assertFocus('practice-image-answer')
    // Chromium's real IME composition events; verify the grid before commit.
    for(let i=1;i<=3;i++){
      const text=answer.slice(0,i)
      await send('Input.imeSetComposition',{text,selectionStart:i,selectionEnd:i})
      await pause(50)
      assert.deepEqual(await letterState(),expected(word,text),'IME prefix '+text)
      await assertFocus('practice-image-answer')
    }
    // Enter during composition must not submit the round.
    const before=submissions.length
    await evaluate(q(selector)+'.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",isComposing:true,bubbles:true,cancelable:true}))')
    assert.equal(submissions.length,before)
    await send('Input.insertText',{text:answer.slice(0,3)})
    await pause(50)
    assert.deepEqual(await letterState(),expected(word,answer.slice(0,3)))
    await key('Backspace')
    await pause(50)
    assert.deepEqual(await letterState(),expected(word,answer.slice(0,2)),'backspace')
    for(const c of answer.slice(2)){
      await send('Input.insertText',{text:c})
      await pause(40)
      await assertFocus('practice-image-answer')
    }
    assert.deepEqual(await letterState(),expected(word,answer),'all letters')
    assert.equal(await evaluate(q(selector)+'.value'),answer)
    const fit=await evaluate('(()=>{const e='+q(selector)+',r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&document.documentElement.scrollWidth<=innerWidth+2})()')
    assert.equal(fit,true,'touch target or layout')
    await assertFocus('practice-image-answer')
    await evaluate(q(selector)+'.setSelectionRange('+answer.length+','+answer.length+')')
    await key('Enter')
    await wait('!document.querySelector("#practice-image-answer")')
    assert.equal(submissions.length,before+1)
    assert.equal(submissions.at(-1).userAnswer,word.toLowerCase())
    assert.equal(submissions.at(-1).isCorrect,true)
    return {word,imePrefixes:3,backspace:true,continuousFocus:true,submitted:true}
  }
  async function closeGame(){
    await tap('.practice-game-close')
    await tap('.game-exit-confirmation button:last-child')
    await wait('!document.querySelector("dialog.practice-game-modal")')
  }
  async function run(mode,fn){
    try{
      await reload()
      await open(mode)
      const details=await fn()
      cases.push({mode,pass:true,...details})
    }catch(e){cases.push({mode,pass:false,reason:String(e.message).slice(0,500)})}
    console.log('PRACTICE_CASE '+JSON.stringify(cases.at(-1)))
  }
  await run('image_guess',async()=>{
    const details=await imageRound()
    // Click next via native touch; new question must be blank except for hints.
    await tap('main button.w-full.py-4.px-6.bg-gradient-to-r')
    await ready('#practice-image-answer')
    const word=await wait('document.querySelector("img.object-contain")?.alt')
    assert.deepEqual(await letterState(),expected(word,''),'reset on next question')
    return {...details,nextQuestionReset:true}
  })
  await run('typing',async()=>{
    const selector='#practice-typing-answer'
    await tap(selector)
    await assertFocus('practice-typing-answer')
    const word=await wait('document.querySelector("main h3.text-3xl")?.textContent.trim()')
    const answer=words.find(w=>w.word===word)?.meaning
    assert.ok(answer)
    for(const c of answer){await send('Input.insertText',{text:c});await assertFocus('practice-typing-answer')}
    assert.equal(await evaluate(q(selector)+'.value'),answer)
    const before=submissions.length
    await key('Enter')
    await wait('!document.querySelector("#practice-typing-answer")')
    assert.equal(submissions.length,before+1)
    assert.equal(submissions.at(-1).userAnswer,answer)
    return {continuousFocus:true,correct:submissions.at(-1).isCorrect}
  })
  await run('flashcard',async()=>{
    await tap('main button.py-4.px-4')
    await ready('main button.bg-green-500')
    const before=submissions.length
    // Deliberate synchronous repeat on the same control; API must get one request.
    await evaluate('(()=>{const e=document.querySelector("main button.bg-green-500");e.click();e.click();return true})()')
    await wait('!!document.querySelector("main button.py-4.px-4")')
    assert.equal(submissions.length,before+1)
    return {reveal:true,duplicatePrevented:true}
  })
  await run('practice_by_date',async()=>{
    await tap('main button.p-6')
    await tap('[data-seasonal-practice-options] [data-practice-mode="image_guess"]')
    await tap('[data-seasonal-practice-options] > button:last-child:not([disabled])')
    return await imageRound()
  })
  await run('pronunciation',async()=>{
    const sec='section[aria-labelledby="pronunciation-title"]'
    await ready(sec+' p[lang]')
    assert.equal(await evaluate('!!document.querySelector('+JSON.stringify(sec+' button.primary-button[data-seasonal-primary]')+')'),true)
    await tap(sec+' button.secondary-button:not([disabled]):nth-of-type(1)')
    return {mounted:true,microphoneControlPresent:true,permissionAndSpeechNotTested:true}
  })
  await run('snake',async()=>{
    await evaluate('(async()=>{const {GameEngine}=await import("/src/views/Practice/component/SnakeGame/engine/GameEngine.ts");const original=GameEngine.prototype.handleInput;window.__snakeAudit=[];GameEngine.prototype.handleInput=function(key){window.__snakeAudit.push(key);return original.call(this,key)};return true})()')
    await tap('.snake-start-button')
    await tap('.dpad-up')
    await pause(150)
    const inputs=await evaluate('window.__snakeAudit')
    assert.deepEqual(inputs,['ArrowUp'],'one D-pad tap should send one direction')
    await closeGame()
    return {dpad:true,inputs:inputs.length,exit:true}
  })
  await run('ball_shooting',async()=>{
    await evaluate('(async()=>{const {GameEngine}=await import("/src/views/Practice/component/BallShootingGame/GameEngine.ts");const original=GameEngine.prototype.handleClick;window.__ballAudit=[];GameEngine.prototype.handleClick=function(x,y){const hit=original.call(this,x,y);window.__ballAudit.push({x,y,hit});return hit};return true})()')
    await tap('.start-button')
    await tap('canvas.game-canvas')
    await pause(200)
    const shots=await evaluate('window.__ballAudit')
    assert.equal(shots.length,1,'one touch should send one shot')
    assert.ok(shots[0].x>0&&shots[0].y>0)
    await closeGame()
    return {oneTapOneShot:true,exit:true}
  })
  return {cases,passed:cases.length===7&&cases.every(c=>c.pass)}
}
