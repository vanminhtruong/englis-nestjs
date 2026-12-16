import { createHash } from 'node:crypto';
export type Role = 'pc' | 'android';
export type Scalar = string | number | null;
export type Row = Record<string, Scalar>;
export type Change = { seq: number; clock: number; table: string; key: string; row: Row | null; before: Row | null };
export type TableSpec = { name: string; columns: string[]; keys: string[] };
const q=(v:string)=>'"'+v.replace(/"/g,'""')+'"';
const s=(v:string)=>"'"+v.replace(/'/g,"''")+"'";
const parse=(value:string|null)=>value===null?null:JSON.parse(value);
const json=(value:unknown)=>JSON.stringify(value);
const same=(a:Row|null,b:Row|null)=>a===null||b===null?a===b:json(Object.keys(a).sort().map(k=>[k,a[k]]))===json(Object.keys(b).sort().map(k=>[k,b[k]]));
export class ReplicaJournal {
  readonly tables: Map<string,TableSpec>;
  readonly schema: string;
  readonly peer:Role;
  constructor(private db:any,readonly role:Role,specs:TableSpec[],readonly pair='test-only'){
    this.peer=role==='pc'?'android':'pc';
    this.tables=new Map(specs.map(t=>[t.name,t]));
    this.schema=createHash('sha256').update(json([...specs].sort((a,b)=>a.name.localeCompare(b.name)))).digest('hex');
    db.pragma('busy_timeout = 150');
    db.exec(`
      CREATE TABLE IF NOT EXISTS _replica_state (id INTEGER PRIMARY KEY CHECK(id=1), role TEXT NOT NULL, schemaHash TEXT NOT NULL, pair TEXT NOT NULL, clock INTEGER NOT NULL DEFAULT 0, cursor INTEGER NOT NULL DEFAULT 0, ack INTEGER NOT NULL DEFAULT 0, suppress INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS _replica_log (seq INTEGER PRIMARY KEY AUTOINCREMENT, clock INTEGER NOT NULL, tbl TEXT NOT NULL, k TEXT NOT NULL, rowJson TEXT, beforeJson TEXT);
      CREATE TABLE IF NOT EXISTS _replica_head (tbl TEXT NOT NULL,k TEXT NOT NULL,clock INTEGER NOT NULL,role TEXT NOT NULL,PRIMARY KEY(tbl,k));
      CREATE TABLE IF NOT EXISTS _replica_conflict (id INTEGER PRIMARY KEY AUTOINCREMENT,tbl TEXT NOT NULL,k TEXT NOT NULL,localJson TEXT,remoteJson TEXT,localClock INTEGER NOT NULL,remoteClock INTEGER NOT NULL,createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    `);
    db.transaction(()=>{
      const state=db.prepare('SELECT role,schemaHash,pair FROM _replica_state WHERE id=1').get();
      if(state&&(state.role!==role||state.schemaHash!==this.schema||state.pair!==pair))throw Error('replica-contract-mismatch');
      if(!state)db.prepare('INSERT INTO _replica_state(id,role,schemaHash,pair) VALUES(1,?,?,?)').run(role,this.schema,pair);
      for(const t of specs){
        if(!t.columns.length||!t.keys.length)throw Error('replica-invalid-schema');
        this.install(t);
        if(!state){
          const key=this.keySql(t,'');
          const value=this.rowSql(t,'');
          db.exec(`INSERT INTO _replica_log(clock,tbl,k,rowJson,beforeJson) SELECT 0,${s(t.name)},${key},${value},NULL FROM ${q(t.name)} ORDER BY ${t.keys.map(q).join(',')};
          INSERT INTO _replica_head(tbl,k,clock,role) SELECT ${s(t.name)},${key},0,${s(role)} FROM ${q(t.name)};`);
        }
      }
    }).immediate();
  }
  private col(prefix:string,column:string){return (prefix?prefix+'.':'')+q(column);}
  private keySql(t:TableSpec,prefix:string){return 'json_array('+t.keys.map(c=>this.col(prefix,c)).join(',')+')';}
  private rowSql(t:TableSpec,prefix:string){return 'json_object('+t.columns.map(c=>s(c)+','+this.col(prefix,c)).join(',')+')';}
  private install(t:TableSpec){
    const db=this.db, key=(p:string)=>this.keySql(t,p), row=(p:string)=>this.rowSql(t,p);
    const label=s(t.name), role=s(this.role);
    const record=(k:string,value:string,before:string)=>`
      UPDATE _replica_state SET clock=clock+1 WHERE id=1;
      INSERT INTO _replica_log(clock,tbl,k,rowJson,beforeJson) VALUES((SELECT clock FROM _replica_state WHERE id=1),${label},${k},${value},${before});
      INSERT INTO _replica_head(tbl,k,clock,role) VALUES(${label},${k},(SELECT clock FROM _replica_state WHERE id=1),${role}) ON CONFLICT(tbl,k) DO UPDATE SET clock=excluded.clock,role=excluded.role;
    `;
    for(const op of ['INSERT','UPDATE','DELETE']){
      const name=q('_replica_'+t.name+'_'+op.toLowerCase());
      db.exec('DROP TRIGGER IF EXISTS '+name);
      // Primary keys are immutable; a primary-key replacement is captured as
      // a delete and an insert. Normal TypeORM UUID keys never change.
      const when=op==='UPDATE'?' AND '+row('OLD')+' IS NOT '+row('NEW'):'';
      const statements=op==='INSERT'?record(key('NEW'),row('NEW'),'NULL'):op==='DELETE'?record(key('OLD'),'NULL',row('OLD')):
        record(key('NEW'),row('NEW'),row('OLD'));
      db.exec(`CREATE TRIGGER ${name} AFTER ${op} ON ${q(t.name)} WHEN (SELECT suppress FROM _replica_state WHERE id=1)=0${when} BEGIN ${statements} END;`);
    }
    db.exec(`DROP TRIGGER IF EXISTS ${q('_replica_'+t.name+'_pk')};
      CREATE TRIGGER ${q('_replica_'+t.name+'_pk')} BEFORE UPDATE ON ${q(t.name)}
      WHEN ${key('OLD')} IS NOT ${key('NEW')} BEGIN SELECT RAISE(ABORT,'Replica primary key is immutable'); END;`);
  }
  assertAck(value:number){
    const last=this.db.prepare('SELECT COALESCE(MAX(seq),0) n FROM _replica_log').get().n;
    if(!Number.isSafeInteger(value)||value<this.progress().ack||value>last)throw Error('replica-peer-reset');
  }
  progress(): { clock:number; cursor:number; ack:number } {
    return this.db.prepare('SELECT clock,cursor,ack FROM _replica_state WHERE id=1').get();
  }
  hasPending():boolean {
    return !!this.db.prepare('SELECT 1 FROM _replica_log WHERE seq>? LIMIT 1').get(this.progress().ack);
  }
  hasConflicts():boolean {
    return !!this.db.prepare('SELECT 1 FROM _replica_conflict LIMIT 1').get();
  }
  status(){
    const x=this.progress();
    return {...x,pending:this.db.prepare('SELECT count(*) AS n FROM _replica_log WHERE seq>?').get(x.ack).n,conflicts:this.db.prepare('SELECT count(*) AS n FROM _replica_conflict').get().n};
  }
  batch(after:number,limit=400):Change[]{
    if(!Number.isSafeInteger(after)||after<0)throw Error('replica-cursor');
    const rows=this.db.prepare('SELECT seq,clock,tbl AS "table",k AS "key",rowJson,beforeJson FROM _replica_log WHERE seq>? ORDER BY seq LIMIT ?').all(after,Math.min(4000,limit));
    const result:Change[]=[];let bytes=0;
    for(const v of rows){const e={seq:v.seq,clock:v.clock,table:v.table,key:v.key,row:parse(v.rowJson),before:parse(v.beforeJson)};bytes+=Buffer.byteLength(json(e));if(bytes>8*1024*1024){if(!result.length)throw Error('replica-row-too-large');break;}result.push(e);}
    return result;
  }
  ack(value:number){
    if(!Number.isSafeInteger(value)||value<0)throw Error('replica-ack');
    const last=this.db.prepare('SELECT COALESCE(MAX(seq),0) n FROM _replica_log').get().n;
    const {ack}=this.progress();
    if(value>last||value<ack)throw Error('replica-peer-reset');
    if(value===ack)return;
    this.db.prepare('UPDATE _replica_state SET ack=MAX(ack,?) WHERE id=1').run(value);
    // Keep the immutable local journal (including tombstones) until a separately
    // verified checkpoint/backup can compact it. No silent loss on peer reset.
  }
  private validate(e:Change){
    const t=this.tables.get(e.table);
    if(!t||!Number.isSafeInteger(e.seq)||e.seq<1||!Number.isSafeInteger(e.clock)||e.clock<0||e.clock>Number.MAX_SAFE_INTEGER-100000)throw Error('replica-invalid-event');
    const k=JSON.parse(e.key);
    if(!Array.isArray(k)||k.length!==t.keys.length||k.some(v=>typeof v!=='string'&&typeof v!=='number')||json(k)!==e.key)throw Error('replica-key');
    for(const value of [e.row,e.before]){
      if(value===null)continue;
      if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==t.columns.length||t.columns.some(c=>!Object.hasOwn(value,c)||!(value[c]===null||typeof value[c]==='string'||(typeof value[c]==='number'&&Number.isFinite(value[c]))))||t.keys.some((c,i)=>value[c]!==k[i]))throw Error('replica-row');
    }
    return {t,k};
  }
  apply(events:Change[]):number{
    if(!Array.isArray(events)||events.length>4000)throw Error('replica-batch');
    if(!events.length)return 0;
    const db=this.db;
    // Foreign keys are checked before commit, with cascades disabled ONLY on
    // this dedicated connection. A remote deletion must not silently cascade
    // into a different local user's unsynchronized rows.
    db.pragma('foreign_keys = OFF');
    try{return db.transaction(()=>{
      let cursor=this.progress().cursor, changed=0;
      db.prepare('UPDATE _replica_state SET suppress=1 WHERE id=1').run();
      for(const e of events){
        const {t,k}=this.validate(e);
        if(e.seq<=cursor)continue;
        if(e.seq!==cursor+1)throw Error('replica-sequence-gap');
        const where=t.keys.map(c=>q(c)+'=?').join(' AND ');
        const current:Row|null=db.prepare('SELECT '+t.columns.map(q).join(',')+' FROM '+q(t.name)+' WHERE '+where).get(...k)||null;
        const h=db.prepare('SELECT clock,role FROM _replica_head WHERE tbl=? AND k=?').get(e.table,e.key);
        const wins=!h||e.clock>h.clock||(e.clock===h.clock&&this.peer>h.role);
        if(!same(current,e.row)&&!same(current,e.before)){
          db.prepare('INSERT INTO _replica_conflict(tbl,k,localJson,remoteJson,localClock,remoteClock) VALUES(?,?,?,?,?,?)').run(e.table,e.key,current===null?null:json(current),e.row===null?null:json(e.row),h?.clock??0,e.clock);
        }
        if(wins){
          if(e.row===null)db.prepare('DELETE FROM '+q(t.name)+' WHERE '+where).run(...k);
          else{
            const non=t.columns.filter(c=>!t.keys.includes(c));
            const sql='INSERT INTO '+q(t.name)+' ('+t.columns.map(q).join(',')+') VALUES ('+t.columns.map(()=>'?').join(',')+') ON CONFLICT('+t.keys.map(q).join(',')+') '+(non.length?'DO UPDATE SET '+non.map(c=>q(c)+'=excluded.'+q(c)).join(','):'DO NOTHING');
            db.prepare(sql).run(...t.columns.map(c=>e.row![c]));
          }
          db.prepare('INSERT INTO _replica_head(tbl,k,clock,role) VALUES(?,?,?,?) ON CONFLICT(tbl,k) DO UPDATE SET clock=excluded.clock,role=excluded.role').run(e.table,e.key,e.clock,this.peer);
          if(!same(current,e.row))changed++;
        }
        db.prepare('UPDATE _replica_state SET cursor=?,clock=MAX(clock,?) WHERE id=1').run(e.seq,e.clock);
        cursor=e.seq;
      }
      if(db.pragma('foreign_key_check').length)throw Error('replica-foreign-key-conflict');
      db.prepare('UPDATE _replica_state SET suppress=0 WHERE id=1').run();
      return changed;
    }).immediate();}finally{db.pragma('foreign_keys = ON');}
  }
}
