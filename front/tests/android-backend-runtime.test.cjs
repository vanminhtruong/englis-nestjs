const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const {generateKeyPairSync,sign,webcrypto} = require('node:crypto');
const {normalizeCloudflareUrl,parseSharedLink,createManifest} = require('../../back/scripts/sync-android-runtime.cjs');
const a='https://first-example.trycloudflare.com';
const b='https://second-example.trycloudflare.com';
function keypair(){return generateKeyPairSync('ec',{namedCurve:'prime256v1'});}
function proof(pair,nonce){return {publicKey:pair.publicKey.export({format:'jwk'}),signature:sign('sha256',Buffer.from('vocabmaster-runtime-v2:'+nonce),{key:pair.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')};}
function config(url,pair){return {version:2,provider:'android-portforwarder',backendUrl:url,publicKey:pair.publicKey.export({format:'jwk'})};}
function loadRuntime({responses=[],mode='production',pairFor,androidOffline=()=>false,pcReady=true}={}){
  const context=vm.createContext({URL,AbortSignal,Uint8Array,TextEncoder,atob,crypto:webcrypto});
  let now=100000,calls=0,idx=0;
  const env={MODE:mode,PROD:mode==='production',DEV:mode!=='production',VITE_BACKEND_CONFIG_URL:'https://raw.githubusercontent.com/example/project/backend-runtime/backend.json'};
  const compile=(file,requireFn)=>{
    const source=fs.readFileSync(path.resolve(__dirname,'../src/utils',file),'utf8').replaceAll('import.meta.env','__env');
    const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
    const module={exports:{}};
    Object.assign(context,{module,exports:module.exports,require:requireFn,__env:env});
    vm.runInContext(js,context);
    return module.exports;
  };
  Object.assign(context,{Date:{now:()=>now},window:{location:{origin:'https://example.test'}},fetch:async (url,opts)=>{
    calls++;
    const parsed=new URL(url);
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'error');
    if(parsed.hostname==='raw.githubusercontent.com')return {ok:true,json:async()=>responses[idx++]};
    if(parsed.pathname==='/replica-sync/ready')return {ok:true,json:async()=>({ready:pcReady,role:'pc'})};
    assert.equal(parsed.pathname,'/__runtime/challenge');
    if(androidOffline())throw new Error('offline');
    const pair=pairFor(parsed.origin);
    return {ok:true,json:async()=>proof(pair,parsed.searchParams.get('nonce'))};
  }});
  const util=compile('backendUrl.ts',()=>{throw Error('unexpected import');});
  const runtime=compile('backendRuntime.ts',name=>name==='vue'?{shallowRef:value=>({value})}:util);
  return {runtime,util,advance:ms=>now+=ms,calls:()=>calls};
}
test('strict URL validation on both ends',()=>{
  const {util}=loadRuntime();
  for(const v of [a,b,a+'/']) {
    assert.equal(util.normalizeCloudflareBackendUrl(v),v.replace(/\/$/,''));
    assert.equal(normalizeCloudflareUrl(v),v.replace(/\/$/,''));
  }
  for(const v of ['http://first-example.trycloudflare.com',a+':8082',a+'/api',a+'?x=1',a+'#x','https://first-example.trycloudflare.com.evil.test','https://evil@first-example.trycloudflare.com','https://trycloudflare.com','https://a.b.trycloudflare.com']) {
    assert.equal(util.normalizeCloudflareBackendUrl(v),null,v);
    assert.equal(normalizeCloudflareUrl(v),null,v);
  }
  assert.equal(parseSharedLink('PortForwarder: '+a),a);
  assert.equal(parseSharedLink(a+' '+b),null);
});
test('publisher accepts only the tunnel reaching the local Android backend',async()=>{
  const key=keypair(), other=keypair();
  const fake=(remoteKey)=>async(url,opts)=>{
    const parsed=new URL(url);
    assert.equal(opts.credentials,'omit');
    const pair=parsed.origin==='http://127.0.0.1:8082'?key:remoteKey;
    return {ok:true,json:async()=>proof(pair,parsed.searchParams.get('nonce'))};
  };
  const result=await createManifest(a,fake(key));
  assert.deepEqual(result,config(a,key));
  await assert.rejects(createManifest(b,fake(other)),/backend-identity-mismatch/);
});
test('frontend switches verified Android origins without a build and rejects an impostor',async()=>{
  const key=keypair(), other=keypair();
  let attacker=false;
  const t=loadRuntime({responses:[config(a,key),config(b,key),config(b,key),config(b,key)],pairFor:()=>attacker?other:key});
  assert.equal(await t.runtime.ensureBackendOrigin(),a);
  t.advance(31000);
  assert.equal(await t.runtime.ensureBackendOrigin(),b);
  assert.equal(t.runtime.backendOrigin.value,b);
  attacker=true;t.advance(31000);
  await assert.rejects(t.runtime.ensureBackendOrigin());
  assert.equal(t.runtime.backendOrigin.value,'');
  attacker=false;t.advance(6000);
  assert.equal(await t.runtime.ensureBackendOrigin(),b);
});
test('Cloudflare origins cannot be accepted from legacy unsigned manifests',()=>{
  const {runtime}=loadRuntime();
  assert.throws(()=>runtime.parseRuntimeBackend({version:1,backendUrl:a}));
  assert.throws(()=>runtime.parseRuntimeBackend({version:2,provider:'android-portforwarder',backendUrl:a}));
});
test('Android offline falls back to paired PC then returns to Android',async()=>{
  const key=keypair(),pc='https://paired-example.test.ts.net:10000';
  let offline=true;
  const t=loadRuntime({responses:[config(a,key),{version:1,backendUrl:pc},config(a,key)],pairFor:()=>key,androidOffline:()=>offline});
  assert.equal(await t.runtime.ensureBackendOrigin(),pc);
  offline=false;t.advance(31000);
  assert.equal(await t.runtime.ensureBackendOrigin(),a);
});
test('unpaired PC is rejected as fallback',async()=>{
  const key=keypair();
  const t=loadRuntime({responses:[config(a,key),{version:1,backendUrl:'https://paired-example.test.ts.net:10000'}],pairFor:()=>key,androidOffline:()=>true,pcReady:false});
  await assert.rejects(t.runtime.ensureBackendOrigin());
  assert.equal(t.runtime.backendOrigin.value,'');
});
test('Android Vite mode enables runtime routing without changing default development',async()=>{
  const key=keypair();
  const t=loadRuntime({mode:'android',responses:[config(a,key)],pairFor:()=>key});
  assert.equal(await t.runtime.ensureBackendOrigin(),a);
  const normal=loadRuntime({mode:'development'});
  assert.equal(normal.runtime.usesRuntimeBackend,false);
});
