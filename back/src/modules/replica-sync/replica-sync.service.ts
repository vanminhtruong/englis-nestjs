import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { dirname } from 'node:path';
import { createPublicKey, randomBytes, verify } from 'node:crypto';
import { ReplicaJournal, Role, TableSpec, Change } from './replica-journal';
import { ReplicaCrypto, Pairing } from './replica-crypto';
import { loadReplicaPairing } from './replica-config';
import { packMedia, unpackMedia, Media } from './replica-media';
import { VocabularyWebSocketGateway } from '../websocket/websocket.gateway';
const Database = require('better-sqlite3');
const MANIFEST='https://raw.githubusercontent.com/vanminhtruong/englis-nestjs/backend-runtime/backend.json';
const ALLOWED=new Set(['users','categories','tags','category_date_topics','vocabularies','vocabulary_tab','vocabulary_tabs','vocabulary_date_backgrounds','user_backgrounds','practice_histories','histories','srs_progress','srs_reviews','data_shares']);
const q=(v:string)=>'"'+v.replace(/"/g,'""')+'"';
const validCursor=(v:any)=>Number.isSafeInteger(v)&&v>=0;
type Payload={kind:'request'|'response';nonce:string;at:number;schema:string;cursor:number;changes:Change[];files:Media[];missing:string[]};
@Injectable()
export class ReplicaSyncService implements OnApplicationBootstrap,OnApplicationShutdown {
  private readonly log=new Logger(ReplicaSyncService.name);
  private db:any;
  private journal?:ReplicaJournal;
  private crypto?:ReplicaCrypto;
  private config?:Pairing;
  private timer?:NodeJS.Timeout;
  private busy=false;
  private stopped=false;
  private role:Role=process.env.ANDROID_BACKEND_RUNTIME==='1'?'android':'pc';
  private state='not-configured';
  private lastSync:number|null=null;
  private missingMedia=false;
  private readonly seen=new Map<string,number>();
  constructor(@InjectDataSource()private readonly source:DataSource,private readonly websocket:VocabularyWebSocketGateway){}
  onApplicationBootstrap(){
    if(process.env.ANDROID_OTA_TRIAL==='1'||process.env.NODE_ENV==='test')return;
    try{
      const database=this.source.options.type==='better-sqlite3'?this.source.options.database:undefined;
      if(typeof database!=='string'||database===':memory:')return;
      this.config=loadReplicaPairing(dirname(database));
      if(!this.config)return;
      this.crypto=new ReplicaCrypto(this.config);
      this.db=new Database(database,{fileMustExist:true,timeout:150});
      const specs=this.tableSpecs();
      this.journal=new ReplicaJournal(this.db,this.role,specs,this.config.pair);
      this.state='waiting';
      if(this.config.relay){this.state='relay-not-configured';return;}
      if(this.role==='pc'){
        this.timer=setInterval(()=>void this.tick(),15000);this.timer.unref();
        void this.tick();
      }
      this.log.log('Paired replication enabled. Data is not published to public GitHub.');
    }catch{
      this.state='setup-error';try{this.db?.close();}catch{}this.db=undefined;this.journal=undefined;
      this.log.warn('Replication setup rejected; existing database retained.');
      // A configured replica must not start accepting unjournaled writes.
      // Peer unavailability never reaches this branch; only local setup errors.
      throw new Error('Replica local setup failed; database preserved.');
    }
  }
  private tableSpecs():TableSpec[]{
    // Only user data and its relationship tables. No password-reset challenges,
    // secrets, runtime config, caches, device information, or arbitrary tables.
    const names=this.source.entityMetadatas.filter(m=>ALLOWED.has(m.tableName)||(m.isJunction&&/^(vocabulary_categories|vocabulary_tab.*vocabular)/.test(m.tableName))).map(m=>m.tableName);
    const selected=[...new Set(names)];
    if(!selected.includes('users')||!selected.includes('vocabularies')||!selected.includes('categories'))throw Error('replica-required-tables');
    const sorted:string[]=[], remaining=new Set(selected);
    while(remaining.size){
      const ready=[...remaining].filter(n=>this.db.pragma('foreign_key_list('+q(n)+')').every((fk:any)=>fk.table===n||!remaining.has(fk.table))).sort();
      if(!ready.length)throw Error('replica-schema-cycle');
      for(const n of ready){sorted.push(n);remaining.delete(n);}
    }
    return sorted.map(name=>{
      const c=this.db.pragma('table_info('+q(name)+')');
      return {name,columns:c.map((v:any)=>v.name).sort(),keys:c.filter((v:any)=>v.pk).sort((a:any,b:any)=>a.pk-b.pk).map((v:any)=>v.name)};
    });
  }
  isPaired(){return !!this.journal&&!this.stopped;}
  getStatus(){
    // No row contents, account IDs, server address, pairing key or global
    // mutation count is returned to browser clients.
    return {enabled:!!this.journal,role:this.role,state:this.state,lastSync:this.lastSync,mediaIncomplete:this.missingMedia};
  }
  private validate(data:any,kind:Payload['kind'],nonce?:string):Payload{
    if(!this.journal||data?.kind!==kind||typeof data.nonce!=='string'||!/^[a-f0-9]{32}$/.test(data.nonce)||(nonce!==undefined&&data.nonce!==nonce)||!Number.isSafeInteger(data.at)||Math.abs(Date.now()-data.at)>5*60*1000||data.schema!==this.journal.schema||!validCursor(data.cursor)||!Array.isArray(data.changes)||data.changes.length>4000||!Array.isArray(data.files)||!Array.isArray(data.missing)||data.missing.length>4000||data.missing.some((v:any)=>typeof v!=='string'||v.length>4096))throw Error('replica-message');
    return data;
  }
  private bundle(after:number){
    let limit=400,events=this.journal!.batch(after,limit);
    for(;;){
      try{return {changes:events,...packMedia(events)};}
      catch(e:any){if(e.message!=='replica-media-budget'||events.length<=1)throw e;limit=Math.max(1,Math.floor(limit/2));events=this.journal!.batch(after,limit);}
    }
  }
  private apply(changes:Change[],files:Media[],missing:string[]){
    unpackMedia(changes,files);
    const changed=this.journal!.apply(changes);
    if(missing.length)this.missingMedia=true;
    if(!changed)return;
    const owners=new Set<string>();
    for(const e of changes){
      for(const row of [e.row,e.before]){
        if(!row)continue;
        const owner=e.table==='users'?row.id:row.userId;
        if(typeof owner==='string')owners.add(owner);
        for(const key of ['senderId','recipientId']){
          if(typeof row[key]==='string')owners.add(row[key] as string);
        }
        if(typeof row.vocabularyId==='string'){
          const record=this.db.prepare('SELECT userId FROM vocabularies WHERE id=?').get(row.vocabularyId);
          if(typeof record?.userId==='string')owners.add(record.userId);
        }
      }
    }
    for(const userId of owners)this.websocket.emitReplicaChanged(userId);
  }
  private markReady(){
    this.lastSync=Date.now();
    const journal=this.journal!;
    this.state=journal.hasConflicts()?'conflicts-retained':journal.hasPending()?'pending':'synced';
  }
  // Server endpoint is application-encrypted/authenticated with a pairing key,
  // not the user's browser token. No key is sent over HTTP or in a URL.
  exchange(envelope:any){
    if(!this.journal||!this.crypto||this.role!=='android'||this.config?.relay||this.stopped)throw Error('replica-unavailable');
    const req=this.validate(this.crypto.open('pc',envelope),'request');
    const now=Date.now();
    for(const [nonce,at] of this.seen)if(now-at>5*60*1000)this.seen.delete(nonce);
    if(this.seen.has(req.nonce)||this.seen.size>10000)throw Error('replica-replay');
    this.seen.set(req.nonce,now);
    try{
      this.journal.assertAck(req.cursor);
      this.apply(req.changes,req.files,req.missing);this.journal.ack(req.cursor);
      const reply:Payload={kind:'response',nonce:req.nonce,at:Date.now(),schema:this.journal.schema,cursor:this.journal.progress().cursor,...this.bundle(req.cursor)};
      this.markReady();return this.crypto.seal('android',reply);
    }catch{this.state='retry-required';throw Error('replica-exchange-failed');}
  }
  private async origin(){
    const res=await fetch(MANIFEST+'?v='+Date.now(),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!res.ok)throw Error('replica-route');
    const m:any=await res.json();
    if(m?.version!==2||m.provider!=='android-portforwarder'||typeof m.backendUrl!=='string')throw Error('replica-android-offline');
    const u=new URL(m.backendUrl);
    if(u.protocol!=='https:'||! /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.trycloudflare\.com$/.test(u.hostname)||u.port||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('replica-route');
    const key=m.publicKey;
    if(key?.kty!=='EC'||key.crv!=='P-256'||key.d||!/^[-\w]{43}$/.test(key.x||'')||!/^[-\w]{43}$/.test(key.y||''))throw Error('replica-route-key');
    const nonce=randomBytes(32).toString('hex');
    const proof=await fetch(u.origin+'/__runtime/challenge?nonce='+nonce,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000)});
    if(!proof.ok)throw Error('replica-route-offline');
    const p:any=await proof.json();
    if(!/^[-\w]{86}$/.test(p.signature||'')||!verify('sha256',Buffer.from('vocabmaster-runtime-v2:'+nonce),{key:createPublicKey({key:{kty:'EC',crv:'P-256',x:key.x,y:key.y},format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(p.signature,'base64url')))throw Error('replica-route-proof');
    return u.origin;
  }
  async tick(){
    if(this.busy||this.stopped||!this.journal||!this.crypto||this.config?.relay)return;
    this.busy=true;
    try{
      const endpoint=await this.origin();
      for(let i=0;i<4&&!this.stopped;i++){
        const j=this.journal,x=j.progress();
        const req:Payload={kind:'request',nonce:randomBytes(16).toString('hex'),at:Date.now(),schema:j.schema,cursor:x.cursor,...this.bundle(x.ack)};
        const response=await fetch(endpoint+'/replica-sync/exchange',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(this.crypto.seal('pc',req)),redirect:'error',signal:AbortSignal.timeout(30000)});
        if(!response.ok)throw Error('replica-peer-unavailable');
        const text=await response.text();if(text.length>48*1024*1024)throw Error('replica-response-limit');
        const reply=this.validate(this.crypto.open('android',JSON.parse(text)),'response',req.nonce);
        j.assertAck(reply.cursor);
        if(this.stopped)break;
        this.apply(reply.changes,reply.files,reply.missing);j.ack(reply.cursor);
        this.markReady();
        if(!req.changes.length&&!reply.changes.length)break;
      }
    }catch{if(!this.stopped)this.state='waiting-or-retry';}
    finally{this.busy=false;if(this.stopped){try{this.db?.close();}catch{}}}
  }
  onApplicationShutdown(){
    this.stopped=true;if(this.timer)clearInterval(this.timer);
    // The worker uses this connection after an asynchronous network request.
    // Defer close until it has finished; process shutdown closes the handle.
    if(!this.busy){try{this.db?.close();}catch{}}
  }
}
