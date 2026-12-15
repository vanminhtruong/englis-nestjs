import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHmac } from 'node:crypto';
import { validatePairing, Pairing } from './replica-crypto';

// Pair credentials are private runtime data, never a device identifier or an
// OTA asset. Do not load production credentials in tests or the OTA trial.
export function loadReplicaPairing(databaseDir=join(process.cwd(),'database')):Pairing|undefined {
  if(process.env.NODE_ENV==='test'||process.env.ANDROID_OTA_TRIAL==='1')return;
  const file=join(databaseDir,'.replica-pairing.json');
  if(!existsSync(file))return;
  const stat=lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size>8192)throw Error('invalid-replica-pairing-file');
  const config=validatePairing(JSON.parse(readFileSync(file,'utf8')));
  if(config.relay)throw Error('unsupported-replica-relay');
  return config;
}
export function replicaJwtSecret(fallback:string):string {
  const pairing=loadReplicaPairing();
  return pairing?createHmac('sha256',Buffer.from(pairing.key,'hex')).update('vocabmaster-session-v1:'+pairing.pair).digest('hex'):fallback;
}
