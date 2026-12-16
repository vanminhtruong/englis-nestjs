const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const { generateKeyPairSync, sign, webcrypto } = require('node:crypto')
const oldOrigin = 'https://fixture-old.example.ts.net:10000'
const newOrigin = 'https://fixture-new.example.ts.net:10000'
const manifest = 'https://raw.githubusercontent.com/example/fixture/backend-runtime/backend.json'
const mock = origin => ({ ok: true, json: async () => ({ version: 1, backendUrl: origin }) })
function deferred() {
  let resolve, reject
  const promise = new Promise((r,j) => { resolve=r; reject=j })
  return { promise, resolve, reject }
}

function runtime(responses, androidFetch) {
  const mod={ exports: {} }; let now=100000, calls=0, interval
  const document={ visibilityState:'visible', addEventListener(){} }
  const input=readFileSync(resolve(__dirname,'../src/utils/backendRuntime.ts'),'utf8').replaceAll('import.meta.env','__env')
  const js=ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  vm.runInNewContext(js,{
    module:mod, exports:mod.exports,
    require(name) {
      if(name==='vue')return {shallowRef:value=>({value})}
      if(name==='./backendUrl')return {normalizeTailscaleBackendUrl:value=>value,normalizeCloudflareBackendUrl:value=>value,DEFAULT_BACKEND_URL:''}
      throw Error('Unexpected module')
    },
    __env:{MODE:'production',PROD:true,VITE_BACKEND_CONFIG_URL:manifest},
    URL, AbortSignal, document, crypto:webcrypto, atob, TextEncoder, Date:{now:()=>now},
    window:{location:{origin:'https://fixture.example'},setInterval(fn){interval=fn},addEventListener(){}},
    fetch:async (href,opts)=>{const url=new URL(href);assert.equal(opts.credentials,'omit');if(url.hostname!=='raw.githubusercontent.com'){assert(androidFetch);return androidFetch(url)} calls++;return responses.shift()()}
  })
  return { api:mod.exports, advance(ms){now+=ms}, tick(){interval()}, calls(){return calls}, document }
}
test('fresh requests do not wait for in-flight background validation',async()=>{
  const hold=deferred(), t=runtime([()=>mock(oldOrigin),()=>hold.promise])
  assert.equal(await t.api.ensureBackendOrigin(),oldOrigin)
  t.api.startBackendRefresh()
  t.advance(23_000);t.tick();assert.equal(t.calls(),1)
  t.advance(1_000);t.tick();assert.equal(t.calls(),2)
  const joining=t.api.ensureBackendOrigin(true)
  const reads=Promise.all(Array.from({length:64},()=>t.api.ensureBackendOrigin()))
  const immediate=await Promise.race([reads,new Promise(r=>setImmediate(()=>r('blocked')))])
  assert.deepEqual(immediate,Array(64).fill(oldOrigin))
  assert.equal(t.calls(),2)
  hold.resolve(mock(newOrigin))
  assert.equal(await joining,newOrigin)
})
test('expired routes still await verification, even with a pending prefetch',async()=>{
  const hold=deferred(),t=runtime([()=>mock(oldOrigin),()=>hold.promise])
  await t.api.ensureBackendOrigin()
  t.api.startBackendRefresh();t.advance(26_000);t.tick()
  t.advance(4_000)
  const blocked=t.api.ensureBackendOrigin()
  assert.equal(await Promise.race([blocked,new Promise(r=>setImmediate(()=>r('blocked')))]),'blocked')
  hold.resolve(mock(newOrigin));assert.equal(await blocked,newOrigin)
})
test('invalid results fail closed without extending prior route lifetime',async()=>{
  const hold=deferred(),t=runtime([()=>mock(oldOrigin),()=>hold.promise])
  await t.api.ensureBackendOrigin();t.advance(24_000)
  const refreshing=t.api.ensureBackendOrigin(true)
  hold.resolve({ok:true,json:async()=>({version:0,backendUrl:newOrigin})})
  await assert.rejects(refreshing)
  assert.equal(t.api.backendOrigin.value,'')
  await assert.rejects(t.api.ensureBackendOrigin())
})
test('cold concurrent requests still coalesce and a hidden page does not prefetch',async()=>{
  const hold=deferred(), t=runtime([()=>hold.promise])
  const first=t.api.ensureBackendOrigin(),second=t.api.ensureBackendOrigin()
  assert.equal(t.calls(),1)
  hold.resolve(mock(oldOrigin));assert.deepEqual(await Promise.all([first,second]),[oldOrigin,oldOrigin])
  t.api.startBackendRefresh();t.advance(25_000);t.document.visibilityState='hidden';t.tick()
  assert.equal(t.calls(),1)
})

test('an Android proof failure clears the route and never starts a PC fallback',async()=>{
  const pair=generateKeyPairSync('ec',{namedCurve:'prime256v1'})
  const android='https://fixture-android.trycloudflare.com'
  const config=()=>({ok:true,json:async()=>({version:2,provider:'android-portforwarder',backendUrl:android,publicKey:pair.publicKey.export({format:'jwk'})})})
  const hold=deferred()
  let challenges=0
  const r=runtime([config,config],async url=>{
    assert.equal(url.origin,android);assert.equal(url.pathname,'/__runtime/challenge')
    const signature=sign('sha256',Buffer.from('vocabmaster-runtime-v2:'+url.searchParams.get('nonce')),
      {key:pair.privateKey,dsaEncoding:'ieee-p1363'})
    if(++challenges===2){await hold.promise;signature[0]^=0x80}
    return {ok:true,json:async()=>({signature:signature.toString('base64url')})}
  })
  assert.equal(await r.api.ensureBackendOrigin(),android)
  r.advance(24_000)
  const renewal=r.api.ensureBackendOrigin(true)
  assert.equal(await r.api.ensureBackendOrigin(),android)
  hold.resolve()
  await assert.rejects(renewal)
  assert.equal(challenges,2)
  assert.equal(r.calls(),2)
  assert.equal(r.api.backendOrigin.value,'')
})
