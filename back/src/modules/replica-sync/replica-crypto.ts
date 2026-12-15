import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import type { Role } from './replica-journal';
export type Pairing = { format:1; pair:string; key:string; relay?:{repository:string; token:string} };
export function validatePairing(v:any):Pairing {
  if(v?.format!==1||typeof v.pair!=='string'||!/^[a-f0-9]{32}$/.test(v.pair)||typeof v.key!=='string'||!/^[a-f0-9]{64}$/.test(v.key))throw Error('invalid-pairing');
  if(v.relay!==undefined&&(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(v.relay?.repository||'')||v.relay.repository.toLowerCase()==='vanminhtruong/englis-nestjs'||!/^[A-Za-z0-9_-]{20,512}$/.test(v.relay?.token||'')))throw Error('invalid-private-relay');
  return {format:1,pair:v.pair,key:v.key,...(v.relay?{relay:{repository:v.relay.repository,token:v.relay.token}}:{})};
}
export class ReplicaCrypto{
  constructor(private config:Pairing){}
  private key(direction:Role){return createHash('sha256').update(Buffer.from(this.config.key,'hex')).update('vocabmaster-replica-v1:'+direction).digest();}
  private aad(direction:Role){return Buffer.from('vocabmaster-replica-v1:'+this.config.pair+':'+direction);}
  seal(direction:Role,data:unknown){
    const iv=randomBytes(12), c=createCipheriv('aes-256-gcm',this.key(direction),iv);
    c.setAAD(this.aad(direction));
    const ciphertext=Buffer.concat([c.update(JSON.stringify(data),'utf8'),c.final()]);
    return {v:1,iv:iv.toString('base64url'),body:ciphertext.toString('base64url'),tag:c.getAuthTag().toString('base64url')};
  }
  open(direction:Role,envelope:any):any{
    if(envelope?.v!==1||typeof envelope.iv!=='string'||!/^[-\w]{16}$/.test(envelope.iv)||typeof envelope.tag!=='string'||!/^[-\w]{22}$/.test(envelope.tag)||typeof envelope.body!=='string'||envelope.body.length>48*1024*1024||!/^[-\w]+$/.test(envelope.body))throw Error('invalid-envelope');
    const d=createDecipheriv('aes-256-gcm',this.key(direction),Buffer.from(envelope.iv,'base64url'));
    d.setAAD(this.aad(direction));d.setAuthTag(Buffer.from(envelope.tag,'base64url'));
    return JSON.parse(Buffer.concat([d.update(Buffer.from(envelope.body,'base64url')),d.final()]).toString('utf8'));
  }
}
