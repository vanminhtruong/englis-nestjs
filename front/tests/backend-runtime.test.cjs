const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { pickFunnels } = require('../../back/scripts/sync-backend-runtime.cjs');
const oldUrl = 'https://old.example.ts.net:10000';
const newUrl = 'https://new.example.ts.net:10000';

function moduleFor({ mode = 'production', prod = true, config = true, responses = [] } = {}) {
  let now = 100000;
  let calls = 0;
  let next = 0;
  const env = { MODE: mode, PROD: prod, DEV: !prod,
    VITE_BACKEND_CONFIG_URL: config ? 'https://raw.githubusercontent.com/example/project/backend-runtime/backend.json' : undefined,
    VITE_API_URL: prod ? undefined : 'http://localhost:3001' };
  const normalize = v => {
    try {
      const u = new URL(v);
      return u.protocol==='https:' && u.hostname.endsWith('.ts.net') && !u.username && !u.password &&
        u.pathname==='/' && !u.search && !u.hash ? u.origin : null;
    } catch { return null; }
  };
  const source = fs.readFileSync(path.resolve(__dirname,'../src/utils/backendRuntime.ts'),'utf8').replaceAll('import.meta.env','__env');
  const output = ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  const module = {exports:{}};
  vm.runInNewContext(output,{
    module,exports:module.exports,require(name) {
      if(name==='vue') return {shallowRef:value=>({value})};
      if(name==='./backendUrl') return {DEFAULT_BACKEND_URL:'',normalizeTailscaleBackendUrl:normalize};
      throw Error('Unexpected module');
    },
    __env:env, Date:{now:()=>now},URL,AbortSignal,
    window:{location:{origin:'https://example.test'}},
    fetch:async (url,opts)=>{
      calls++;
      assert.equal(url.hostname,'raw.githubusercontent.com');
      assert.equal(opts.credentials,'omit');
      assert.equal(opts.redirect,'error');
      const value=responses[next++];
      if(value instanceof Error)throw value;
      return {ok:true,json:async()=>value};
    }
  });
  return {api:module.exports,advance:ms=>{now+=ms},calls:()=>calls};
}
test('runtime switches old to new origin without a build and coalesces simultaneous calls',async()=>{
  const t=moduleFor({responses:[{version:1,backendUrl:oldUrl},{version:1,backendUrl:newUrl}]});
  const a=await Promise.all([t.api.ensureBackendOrigin(),t.api.ensureBackendOrigin()]);
  assert.deepEqual(a,[oldUrl,oldUrl]);assert.equal(t.calls(),1);
  t.advance(31_000);assert.equal(await t.api.ensureBackendOrigin(),newUrl);
  assert.equal(t.api.backendOrigin.value,newUrl);assert.equal(t.calls(),2);
});
test('invalid runtime endpoint fails closed and recovers on the next valid config',async()=>{
  const t=moduleFor({responses:[{version:1,backendUrl:oldUrl},{version:1,backendUrl:'https://wrong.example.ts.net:8443'},{version:1,backendUrl:newUrl}]});
  await t.api.ensureBackendOrigin();
  t.advance(31_000);await assert.rejects(t.api.ensureBackendOrigin());assert.equal(t.api.backendOrigin.value,'');
  t.advance(6_000);assert.equal(await t.api.ensureBackendOrigin(),newUrl);
});
test('runtime manifest failure does not fall back to the fixed legacy server',async()=>{
  const t=moduleFor({responses:[new Error('unavailable')]});
  await assert.rejects(t.api.ensureBackendOrigin());assert.equal(t.api.backendOrigin.value,'');
});
test('development and LAN do not fetch production discovery',async()=>{
  const dev=moduleFor({mode:'development',prod:false});
  assert.equal(await dev.api.ensureBackendOrigin(),'http://localhost:3001');assert.equal(dev.calls(),0);
  const lan=moduleFor({mode:'lan'});
  assert.equal(await lan.api.ensureBackendOrigin(),'https://example.test/api');assert.equal(lan.calls(),0);
});
test('publisher considers old and new Funnel mappings but rejects other services',()=>{
  const config={TCP:{10000:{HTTPS:true},8443:{HTTPS:true}},Web:{},AllowFunnel:{}};
  const add=(host,proxy)=>{config.Web[host]={Handlers:{'/':{Proxy:proxy}}};config.AllowFunnel[host]=true};
  add('old.example.ts.net:10000','http://127.0.0.1:3001');
  add('new.example.ts.net:10000','http://localhost:3001');
  add('other.example.ts.net:8443','http://localhost:3001');
  add('wrong.example.ts.net:10000','http://localhost:4000');
  add('fake.example.com:10000','http://localhost:3001');
  assert.deepEqual(pickFunnels(config),[oldUrl,newUrl]);
});
