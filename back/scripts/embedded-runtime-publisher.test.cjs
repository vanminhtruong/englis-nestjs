'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createEmbeddedPublisher}=require('./embedded-runtime-publisher.cjs');
const token='test_only_not_a_real_token_123456789';
const a='https://first-example.trycloudflare.com';
const b='https://second-example.trycloudflare.com';
const key={kty:'EC',crv:'P-256',x:'A'.repeat(43),y:'B'.repeat(43)};
const manifest=url=>({version:2,provider:'android-portforwarder',backendUrl:url,publicKey:key});
const file=value=>({type:'file',encoding:'base64',sha:'1'.repeat(40),content:Buffer.from(JSON.stringify(value)).toString('base64')});
const response=(status,data)=>({status,ok:status>=200&&status<300,json:async()=>data});
test('publishes only the verified runtime manifest to the existing routing branch',async()=>{
 const calls=[];
 const p=createEmbeddedPublisher({token,verifyManifest:async url=>manifest(url),fetchImpl:async(url,opt)=>{
   calls.push({url,opt});if(opt.method==='GET')return response(200,file({version:1,backendUrl:'legacy'}));
   return response(200,{});
 }});
 assert.equal(await p.publishUrl(a),'published');
 assert.equal(calls.length,2);
 assert.match(calls[0].url,/\/contents\/backend\.json\?ref=backend-runtime$/);
 assert.equal(calls[1].opt.redirect,'error');
 const put=JSON.parse(calls[1].opt.body);
 assert.equal(put.branch,'backend-runtime');
 assert.equal(put.sha,'1'.repeat(40));
 assert.deepEqual(JSON.parse(Buffer.from(put.content,'base64')),manifest(a));
 assert.ok(!calls[1].opt.body.includes(token));
});
test('unverified tunnel does not contact GitHub',async()=>{
 let requests=0;
 const p=createEmbeddedPublisher({token,verifyManifest:async()=>{throw Error('identity mismatch');},fetchImpl:async()=>{requests++;}});
 await assert.rejects(p.publishUrl(a),/identity mismatch/);
 await assert.rejects(p.publishUrl('https://example.invalid'),/invalid-tunnel-url/);
 assert.equal(requests,0);
});
test('same manifest does not write again',async()=>{
 const p=createEmbeddedPublisher({token,verifyManifest:async url=>manifest(url),fetchImpl:async(_url,opt)=>{
   assert.equal(opt.method,'GET');return response(200,file(manifest(a)));
 }});
 assert.equal(await p.publishUrl(a),'unchanged');
});
test('conflict refreshes SHA and never writes main',async()=>{
 let gets=0,puts=0,checks=0;
 const p=createEmbeddedPublisher({token,verifyManifest:async u=>{checks++;return manifest(u);},fetchImpl:async(_u,opt)=>{
   if(opt.method==='GET'){gets++;return response(200,{...file(manifest(a)),sha:String(gets).repeat(40)});}
   puts++;const body=JSON.parse(opt.body);assert.equal(body.branch,'backend-runtime');assert.equal(body.sha,String(gets).repeat(40));
   return response(puts===1?409:200,{});
 }});
 assert.equal(await p.publishUrl(b),'published');
 assert.equal(gets,2);assert.equal(puts,2);assert.equal(checks,2);
});
test('missing routing branch fails closed',async()=>{
 const p=createEmbeddedPublisher({token,verifyManifest:async u=>manifest(u),fetchImpl:async(_u,opt)=>{
   assert.equal(opt.method,'GET');return response(404,{});
 }});
 await assert.rejects(p.publishUrl(a),/runtime-manifest-unavailable/);
});
test('invalid credential rejected',()=>assert.throws(()=>createEmbeddedPublisher({token:'bad'})));
