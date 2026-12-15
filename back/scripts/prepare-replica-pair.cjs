'use strict';
// A one-time private PC/Android pairing kit. Does not read the database,
// inspect the device, contact GitHub or print any secret.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const back=path.resolve(__dirname,'..');
const target=path.join(back,'database','.replica-pairing.json');
const transfer=process.env.REPLICA_TRANSFER_DIR||'E:/test/test android/android-portforwarder-build/transfer/replica';
const kit=path.join(transfer,'VocabMaster-replica.vmpair'), keyFile=path.join(transfer,'replica-pairing-key.txt');
const pending=path.join(transfer,'.replica-pairing.pending');
function validate(v){
  if(v?.format!==1||!/^([a-f0-9]{32})$/.test(v.pair||'')||!/^([a-f0-9]{64})$/.test(v.key||'')||v.relay)throw Error('Invalid existing pairing');
  return {format:1,pair:v.pair,key:v.key};
}
function create(){
  fs.mkdirSync(transfer,{recursive:true,mode:0o700});
  if(fs.existsSync(target)){
    if(!fs.existsSync(kit)||!fs.existsSync(keyFile))throw Error('Existing PC pairing retained; do not regenerate a pair silently');
    console.log('Existing private pairing kit retained');return;
  }
  if(fs.existsSync(pending)){
    const pair=validate(JSON.parse(fs.readFileSync(pending,'utf8')));
    if(!fs.existsSync(kit)||!fs.existsSync(keyFile))throw Error('Incomplete pairing kit; existing files preserved');
    // Validate the complete encrypted kit before any PC activation.
    const secret=Buffer.from(fs.readFileSync(keyFile,'utf8').trim(),'hex'), data=fs.readFileSync(kit);
    if(secret.length!==32||data.length<36||data.subarray(0,8).toString()!=='VMPAIR01')throw Error('Invalid transfer kit');
    const d=crypto.createDecipheriv('aes-256-gcm',secret,data.subarray(8,20));d.setAAD(data.subarray(0,8));d.setAuthTag(data.subarray(-16));
    const clear=validate(JSON.parse(Buffer.concat([d.update(data.subarray(20,-16)),d.final()]).toString('utf8')));
    if(clear.pair!==pair.pair||clear.key!==pair.key)throw Error('Pair mismatch');
    if(process.argv.includes('--activate')){
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,JSON.stringify(pair)+'\n',{flag:'wx',mode:0o600});
      fs.unlinkSync(pending);
      console.log('PC pairing configuration installed; backend restart required.');
    }else console.log('Private pairing kit already exists');
    secret.fill(0);return;
  }
  if(fs.existsSync(kit)||fs.existsSync(keyFile))throw Error('Existing transfer files retained');
  const pair={format:1,pair:crypto.randomBytes(16).toString('hex'),key:crypto.randomBytes(32).toString('hex')};
  const secret=crypto.randomBytes(32),iv=crypto.randomBytes(12),magic=Buffer.from('VMPAIR01','ascii');
  const c=crypto.createCipheriv('aes-256-gcm',secret,iv);c.setAAD(magic);
  const body=Buffer.concat([c.update(JSON.stringify(pair),'utf8'),c.final()]);
  // Keep the staging key outside the project, and export only authenticated ciphertext.
  fs.writeFileSync(pending,JSON.stringify(pair)+'\n',{flag:'wx',mode:0o600});
  fs.writeFileSync(keyFile,secret.toString('hex')+'\n',{flag:'wx',mode:0o600});
  fs.writeFileSync(kit,Buffer.concat([magic,iv,body,c.getAuthTag()]),{flag:'wx',mode:0o600});
  secret.fill(0);
  console.log('Encrypted PC/Android pairing kit created. PC has not been activated.');
}
try{create()}catch(e){console.error('Pairing preparation stopped: '+e.message);process.exitCode=1;}
