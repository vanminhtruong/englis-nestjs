import { DataSource } from 'typeorm';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { ReplicaJournal, TableSpec, Change } from './replica-journal';
import { ReplicaCrypto } from './replica-crypto';
import { ReplicaSyncService } from './replica-sync.service';
import { packMedia, unpackMedia } from './replica-media';
import { User } from '../../entities/user.entity';
import { Vocabulary } from '../../entities/vocabulary.entity';
const Database=require('better-sqlite3');

describe('Offline PC/Android replication',()=>{
  let root:string, pc:any, android:any, a:ReplicaJournal,b:ReplicaJournal;
  const specs:TableSpec[]=[
    {name:'users',columns:['id','name'],keys:['id']},
    {name:'vocabularies',columns:['id','meaning','userId','word'],keys:['id']},
    {name:'vocabulary_categories',columns:['categoryId','vocabularyId'],keys:['categoryId','vocabularyId']}
  ];
  const open=(name:string)=>{
    const db=new Database(join(root,name+'.sqlite'));
    db.pragma('journal_mode=WAL');db.pragma('foreign_keys=ON');
    db.exec('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL);CREATE TABLE IF NOT EXISTS vocabularies(id TEXT PRIMARY KEY,meaning TEXT,userId TEXT REFERENCES users(id) ON DELETE CASCADE,word TEXT);CREATE TABLE IF NOT EXISTS vocabulary_categories(categoryId TEXT,vocabularyId TEXT REFERENCES vocabularies(id) ON DELETE CASCADE,PRIMARY KEY(categoryId,vocabularyId));');
    return db;
  };
  const sync=()=>{
    b.apply(a.batch(b.status().cursor));a.ack(b.status().cursor);
    a.apply(b.batch(a.status().cursor));b.ack(a.status().cursor);
  };
  const rows=(db:any)=>db.prepare('SELECT id,meaning,word FROM vocabularies ORDER BY id').all();
  beforeEach(()=>{
    root=mkdtempSync(join(tmpdir(),'vm-replica-journal-'));
    pc=open('pc');android=open('android');
    for(const db of [pc,android]){
      db.prepare('INSERT INTO users VALUES(?,?)').run('owner','Learner');
      db.prepare('INSERT INTO vocabularies VALUES(?,?,?,?)').run('initial','old','owner','base');
    }
    a=new ReplicaJournal(pc,'pc',specs,'testpair');
    b=new ReplicaJournal(android,'android',specs,'testpair');
    sync();
  });
  afterEach(()=>{for(const db of [pc,android])if(db?.open)db.close();rmSync(root,{recursive:true,force:true});});
  it('captures PC offline updates, Android offline updates and tombstones across process restart',()=>{
    android.close();
    pc.prepare('INSERT INTO vocabularies VALUES(?,?,?,?)').run('pc1','PC','owner','one');
    pc.prepare('UPDATE vocabularies SET meaning=? WHERE id=?').run('edited','initial');
    android=open('android');b=new ReplicaJournal(android,'android',specs,'testpair');
    sync();expect(rows(android)).toEqual(rows(pc));
    pc.close();
    android.prepare('INSERT INTO vocabularies VALUES(?,?,?,?)').run('android1','Android','owner','two');
    android.prepare('INSERT INTO vocabulary_categories VALUES(?,?)').run('category','android1');
    android.prepare('DELETE FROM vocabularies WHERE id=?').run('initial');
    pc=open('pc');a=new ReplicaJournal(pc,'pc',specs,'testpair');
    sync();expect(rows(android)).toEqual(rows(pc));expect(rows(pc).map((r:any)=>r.id)).toEqual(['android1','pc1']);
    expect(pc.prepare('SELECT count(*) n FROM vocabulary_categories').get().n).toBe(1);
    expect(a.status().pending+b.status().pending).toBe(0);
    expect(a.status().conflicts+b.status().conflicts).toBe(0);
  });
  it('retains concurrent conflicting values, converges deterministically and never echoes remote writes',()=>{
    pc.prepare('UPDATE vocabularies SET meaning=? WHERE id=?').run('PC edit','initial');
    android.prepare('UPDATE vocabularies SET meaning=? WHERE id=?').run('Android edit','initial');
    const ac=a.batch(a.status().ack),bc=b.batch(b.status().ack);
    b.apply(ac);a.apply(bc);a.ack(b.status().cursor);b.ack(a.status().cursor);
    expect(rows(android)).toEqual(rows(pc));
    expect(a.status().conflicts+b.status().conflicts).toBeGreaterThan(0);
    const archived=pc.prepare('SELECT localJson,remoteJson FROM _replica_conflict').all();
    expect(JSON.stringify(archived)).toContain('PC edit');expect(JSON.stringify(archived)).toContain('Android edit');
    expect(a.status().pending+b.status().pending).toBe(0);
    expect(b.apply(ac)).toBe(0);expect(a.apply(bc)).toBe(0);
    expect(a.status().pending+b.status().pending).toBe(0);
  });
  it('rejects sequence gaps and peer resets, preserves a transaction rollback',()=>{
    const old=a.status().ack;
    pc.transaction(()=>{pc.prepare('UPDATE vocabularies SET meaning=? WHERE id=?').run('never committed','initial');throw Error('rollback');});
    expect(()=>pc.transaction(()=>{pc.prepare('UPDATE vocabularies SET meaning=? WHERE id=?').run('never committed','initial');throw Error('rollback');})()).toThrow('rollback');
    expect(a.status().pending).toBe(0);
    expect(()=>a.assertAck(old-1)).toThrow('replica-peer-reset');
    const forged={seq:b.status().cursor+2,clock:30,table:'users',key:'["owner"]',row:{id:'owner',name:'invalid'},before:null};
    expect(()=>b.apply([forged])).toThrow('replica-sequence-gap');
    expect(android.prepare('SELECT name FROM users WHERE id=?').get('owner').name).toBe('Learner');
  });
  it('captures cascading deletes and junction tombstones',()=>{
    pc.prepare('INSERT INTO vocabulary_categories VALUES(?,?)').run('cat','initial');sync();
    android.prepare('DELETE FROM vocabularies WHERE id=?').run('initial');sync();
    expect(rows(pc)).toEqual([]);expect(rows(android)).toEqual([]);
    expect(pc.prepare('SELECT count(*) n FROM vocabulary_categories').get().n).toBe(0);
  });
  it('rejects an incompatible pair or role without erasing the journal',()=>{
    expect(()=>new ReplicaJournal(pc,'android',specs,'testpair')).toThrow('replica-contract-mismatch');
    expect(()=>new ReplicaJournal(pc,'pc',specs,'different')).toThrow('replica-contract-mismatch');
    expect(rows(pc).length).toBe(1);
  });
  it('authenticates encrypted requests and rejects wrong key, changed ciphertext and direction',()=>{
    const conf={format:1 as const,pair:randomBytes(16).toString('hex'),key:randomBytes(32).toString('hex')};
    const x=new ReplicaCrypto(conf),y=new ReplicaCrypto(conf),wrong=new ReplicaCrypto({...conf,key:randomBytes(32).toString('hex')});
    const envelope=x.seal('pc',{word:'synthetic offline word'});
    expect(JSON.stringify(envelope)).not.toContain('synthetic');
    expect(y.open('pc',envelope)).toEqual({word:'synthetic offline word'});
    expect(()=>wrong.open('pc',envelope)).toThrow();expect(()=>y.open('android',envelope)).toThrow();
    const corrupt={...envelope,body:(envelope.body[0]==='A'?'B':'A')+envelope.body.slice(1)};
    expect(()=>y.open('pc',corrupt)).toThrow();
  });
  it('replicates uploaded images with checksum verification and refuses unrelated files',()=>{
    const p=join(root,'pc-media'),q=join(root,'android-media');mkdirSync(p);mkdirSync(q);
    const filename='01234567-89ab-cdef-0123-456789abcdef.png', url='/uploads/'+filename;
    const data=Buffer.from('synthetic attachment');
    writeFileSync(join(p,filename),data);
    const event={seq:1,clock:1,table:'vocabularies',key:'["a"]',row:{id:'a',image:url},before:null} as Change;
    const bundle=packMedia([event],p);expect(bundle.missing).toEqual([]);
    unpackMedia([event],bundle.files,q);expect(readFileSync(join(q,filename))).toEqual(data);
    expect(()=>unpackMedia([],[bundle.files[0]],q)).toThrow('replica-media-invalid');
    expect(()=>unpackMedia([event],[{...bundle.files[0],sha:'0'.repeat(64)}],q)).toThrow('replica-media-checksum');
  });
});

describe('Replica exchange with the actual TypeORM schema',()=>{
  it('exchanges authenticated changes both directions, retains offline mutations, and refreshes only owners',async()=>{
    const root=mkdtempSync(join(tmpdir(),'vm-replica-e2e-'));
    const oldEnv=process.env.NODE_ENV,oldAndroid=process.env.ANDROID_BACKEND_RUNTIME;
    let pc:DataSource|undefined,android:DataSource|undefined,ps:ReplicaSyncService|undefined,as:ReplicaSyncService|undefined;
    let fetchMock:jest.SpyInstance|undefined;
    try{
      const pairing={format:1,pair:randomBytes(16).toString('hex'),key:randomBytes(32).toString('hex')};
      const make=async(role:string)=>{
        const dir=join(root,role);mkdirSync(dir);writeFileSync(join(dir,'.replica-pairing.json'),JSON.stringify(pairing));
        const ds=new DataSource({type:'better-sqlite3',database:join(dir,'database.sqlite'),entities:[join(__dirname,'../../entities/*.entity.ts')],synchronize:true,logging:false});
        await ds.initialize();await ds.getRepository(User).save(ds.getRepository(User).create({id:'same-user',fullName:'Synthetic Learner'}));
        return ds;
      };
      pc=await make('pc');android=await make('android');
      const pcSocket={emitReplicaChanged:jest.fn()},androidSocket={emitReplicaChanged:jest.fn()};
      let online=false;
      const pair=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
      const endpoint='https://synthetic-vocab-test.trycloudflare.com';
      fetchMock=jest.spyOn(global,'fetch').mockImplementation(async(input,init)=>{
        const u=new URL(String(input));
        if(u.hostname==='raw.githubusercontent.com')return new Response(JSON.stringify({version:2,provider:'android-portforwarder',backendUrl:endpoint,publicKey:pair.publicKey.export({format:'jwk'})}));
        if(!online)throw Error('offline');
        if(u.pathname==='/__runtime/challenge'){
          return new Response(JSON.stringify({signature:sign('sha256',Buffer.from('vocabmaster-runtime-v2:'+u.searchParams.get('nonce')),{key:pair.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')}));
        }
        if(u.pathname==='/replica-sync/exchange')return new Response(JSON.stringify(as!.exchange(JSON.parse(String(init?.body)))));
        throw Error('unexpected network');
      });
      // Runtime bootstrap is intentionally disabled under NODE_ENV=test; here
      // both explicit database roots contain synthetic, temporary test data.
      process.env.NODE_ENV='development';process.env.ANDROID_BACKEND_RUNTIME='1';
      as=new ReplicaSyncService(android,androidSocket as any);as.onApplicationBootstrap();
      delete process.env.ANDROID_BACKEND_RUNTIME;
      ps=new ReplicaSyncService(pc,pcSocket as any);ps.onApplicationBootstrap();
      expect(as.isPaired()).toBe(true);expect(ps.isPaired()).toBe(true);
      await new Promise(r=>setImmediate(r));
      const save=async(ds:DataSource,id:string,word:string)=>ds.getRepository(Vocabulary).save(ds.getRepository(Vocabulary).create({id,userId:'same-user',word,meaning:word,pronunciation:''}));
      await save(pc,'pc-word','PC');await save(android,'android-word','Android');
      await ps.tick();expect(await pc.getRepository(Vocabulary).count()).toBe(1);expect(await android.getRepository(Vocabulary).count()).toBe(1);
      online=true;await ps.tick();
      expect((await pc.getRepository(Vocabulary).find({order:{id:'ASC'}})).map(v=>v.id)).toEqual(['android-word','pc-word']);
      expect((await android.getRepository(Vocabulary).find({order:{id:'ASC'}})).map(v=>v.id)).toEqual(['android-word','pc-word']);
      expect(pcSocket.emitReplicaChanged).toHaveBeenCalledWith('same-user');
      expect(androidSocket.emitReplicaChanged).toHaveBeenCalledWith('same-user');
      expect(ps.getStatus().state).toBe('synced');
      await android.getRepository(Vocabulary).delete('pc-word');await ps.tick();
      expect(await pc.getRepository(Vocabulary).count()).toBe(1);
      expect(()=>as!.exchange({v:1,iv:'bad',body:'bad',tag:'bad'})).toThrow();
    }finally{
      ps?.onApplicationShutdown();as?.onApplicationShutdown();
      fetchMock?.mockRestore();
      if(oldEnv===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=oldEnv;
      if(oldAndroid===undefined)delete process.env.ANDROID_BACKEND_RUNTIME;else process.env.ANDROID_BACKEND_RUNTIME=oldAndroid;
      if(pc?.isInitialized)await pc.destroy();if(android?.isInitialized)await android.destroy();
      rmSync(root,{recursive:true,force:true});
    }
  },30000);
});
