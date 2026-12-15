import { createHash, randomBytes } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync, renameSync, unlinkSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { managedUploadPath, snapshotUploadCandidates } from '../../common/services/unused-upload';
import type { Change } from './replica-journal';
const fields:Record<string,string[]>={vocabularies:['image','video','audio','backgroundUrl','animatedBackground'],users:['avatar'],categories:['icon'],tags:['icon'],category_date_topics:['icon'],vocabulary_tab:['icon'],vocabulary_tabs:['icon'],user_backgrounds:['url'],vocabulary_date_backgrounds:['backgroundUrl']};
export type Media = {url:string;sha:string;data:string};
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
export function refs(events:Change[]){
  const out=new Set<string>();
  for(const e of events){
    for(const field of fields[e.table]||[]){
      const v=e.row?.[field];if(typeof v==='string'&&managedUploadPath(v))out.add(v);
    }
    if(e.table==='data_shares'&&typeof e.row?.payload==='string'){
      for(const v of snapshotUploadCandidates(e.row.payload))if(typeof v==='string'&&managedUploadPath(v))out.add(v);
    }
  }
  return out;
}
function safePath(url:string,root:string){
  const p=managedUploadPath(url,root);if(!p)throw Error('replica-media-path');
  const actual=realpathSync(root);const expected=resolve(actual,p.slice(resolve(root).length+1));
  if(!expected.startsWith(actual+sep))throw Error('replica-media-path');
  if(existsSync(dirname(p))&&realpathSync(dirname(p))!==dirname(expected))throw Error('replica-media-link');
  if(existsSync(p)&&(!lstatSync(p).isFile()||lstatSync(p).isSymbolicLink()||realpathSync(p)!==expected))throw Error('replica-media-link');
  return p;
}
export function packMedia(events:Change[],root=resolve(process.cwd(),'uploads')){
  const files:Media[]=[];let bytes=0;
  if(!existsSync(root))return {files,missing:[...refs(events)]};
  const missing:string[]=[];
  for(const url of refs(events)){
    const p=safePath(url,root);
    if(!existsSync(p)){missing.push(url);continue;}
    const size=lstatSync(p).size;
    // Keep row replication moving even if a legacy attachment is too large.
    // The receiver retains a persistent missing-media indicator, not a false
    // success. Normal background (5 MB) and icon (2 MB) uploads fit the budget.
    if(size>8*1024*1024){missing.push(url);continue;}
    if(bytes+size>12*1024*1024){if(events.length>1)throw Error('replica-media-budget');missing.push(url);continue;}
    const b=readFileSync(p);bytes+=b.length;
    files.push({url,sha:digest(b),data:b.toString('base64')});
  }
  return {files,missing};
}
export function unpackMedia(events:Change[],files:Media[],root=resolve(process.cwd(),'uploads')){
  if(!Array.isArray(files)||files.length>4000)throw Error('replica-media-list');
  const allowed=refs(events);let bytes=0;
  if(!files.length)return;
  mkdirSync(root,{recursive:true});
  const seen=new Set<string>();
  for(const f of files){
    if(!f||!allowed.has(f.url)||seen.has(f.url)||typeof f.sha!=='string'||!/^[a-f0-9]{64}$/.test(f.sha)||typeof f.data!=='string'||f.data.length>12*1024*1024)throw Error('replica-media-invalid');
    seen.add(f.url);
    const b=Buffer.from(f.data,'base64');bytes+=b.length;
    if(!b.length||b.length>8*1024*1024||bytes>12*1024*1024||digest(b)!==f.sha)throw Error('replica-media-checksum');
    const p=safePath(f.url,root);
    if(existsSync(p)){if(digest(readFileSync(p))!==f.sha)throw Error('replica-media-conflict');continue;}
    mkdirSync(dirname(p),{recursive:true});safePath(f.url,root);
    const temp=p+'.replica-'+randomBytes(8).toString('hex');
    try{writeFileSync(temp,b,{flag:'wx',mode:0o600});if(existsSync(p)){if(digest(readFileSync(p))!==f.sha)throw Error('replica-media-conflict');}else renameSync(temp,p);}
    finally{try{unlinkSync(temp);}catch{}}
  }
}
