'use strict';
// Compile/test/sign the current committed backend. No database, environment,
// credentials, node_modules or private key enter the OTA archive or Git branch.
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const cp=require('node:child_process');
const crypto=require('node:crypto');
const back=path.resolve(__dirname,'..'), repo=path.dirname(back);
const contract=JSON.parse(fs.readFileSync(path.join(back,'ota/runtime-contract.json'),'utf8'));
const args=new Set(process.argv.slice(2));
const publish=args.has('--publish');
const root=process.env.OTA_BUILD_DIR || (process.platform==='win32'?'E:/test/test android/android-portforwarder-build/ota-releases':path.join(os.tmpdir(),'vocabmaster-ota-releases'));
const canonical=b=>Buffer.from(b.toString('utf8').replace(/\r\n/g,'\n'),'utf8');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function walk(base,dir=base){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const f=path.join(dir,e.name);
    if(e.isSymbolicLink())throw Error('unexpected symlink');
    return e.isDirectory()?walk(base,f):e.isFile()?[path.relative(base,f).split(path.sep).join('/')]:[];
  });
}
function schemaHash(dist){
  const names=walk(dist).filter(n=>n==='config/database.config.js'||n.startsWith('migrations/')||n.endsWith('.entity.js')).sort();
  if(!names.includes('config/database.config.js')||!names.some(n=>n.endsWith('.entity.js')))throw Error('schema files missing');
  return hash(Buffer.from(names.map(n=>n+'\n'+hash(canonical(fs.readFileSync(path.join(dist,n))))+'\n').join(''),'utf8'));
}
function run(exe,argv,opts={}){
  const r=cp.spawnSync(exe,argv,{cwd:back,encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024,...opts});
  if(r.error||r.status!==0)throw Error(opts.label||'build/test command failed');
  return (r.stdout||'').trim();
}
function git(argv,opts={}){
  return run('git',argv,{cwd:repo,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GIT_AUTHOR_NAME:'VocabMaster OTA',GIT_AUTHOR_EMAIL:'vocabmaster-ota@users.noreply.github.com',GIT_COMMITTER_NAME:'VocabMaster OTA',GIT_COMMITTER_EMAIL:'vocabmaster-ota@users.noreply.github.com'},...opts});
}
const remote='https://github.com/vanminhtruong/englis-nestjs.git',ref='refs/heads/backend-ota';
function verifyOld(s){
  const e=JSON.parse(s);
  const bytes=Buffer.from(e.payload,'base64url');
  if(!crypto.verify('sha256',bytes,{key:Buffer.from(contract.publicKey,'base64'),format:'der',type:'spki'},Buffer.from(e.signature,'base64url')))throw Error('Remote release signature mismatch; refusing to overwrite');
  const m=JSON.parse(bytes);
  if(!Number.isSafeInteger(m.sequence)||m.sequence<1||
     ![contract.runtime,'node24-arm64-dist-v1'].includes(m.runtime))throw Error('Remote release contract mismatch');
  return m.sequence;
}
function main(){
  const lock=hash(canonical(fs.readFileSync(path.join(back,'package-lock.json'))));
  if(lock!==contract.lockSha256)throw Error('Dependencies changed: a new APK/runtime contract is required.');
  if(publish){
    // Publish only committed code already present on main; local-only test builds are allowed.
    git(['diff','--exit-code','HEAD','--','back/src','back/package-lock.json','back/tsconfig.json','back/tsconfig.build.json'],{label:'Commit backend source changes before publishing'});
    if(git(['ls-files','--others','--exclude-standard','--','back/src']))throw Error('Untracked backend source; commit before publishing');
    const head=git(['rev-parse','HEAD']);
    const main=git(['ls-remote',remote,'refs/heads/main']).split(/\s+/)[0];
    if(head!==main)throw Error('Push reviewed source to main before publishing OTA');
  }
  fs.mkdirSync(root,{recursive:true});
  const temp=fs.mkdtempSync(path.join(root,'build-'));
  try{
    const work=path.join(temp,'workspace');
    fs.mkdirSync(work);
    fs.cpSync(path.join(back,'src'),path.join(work,'src'),{recursive:true});
    for(const name of ['package.json','package-lock.json','tsconfig.json','tsconfig.build.json','nest-cli.json'])fs.copyFileSync(path.join(back,name),path.join(work,name));
    fs.symlinkSync(path.join(back,'node_modules'),path.join(work,'node_modules'),process.platform==='win32'?'junction':'dir');
    const dist=path.join(temp,'dist');
    const env={...process.env,NODE_ENV:'test'};
    // The signing key is available only to this release process, never to
    // compilation, tests or package scripts.
    for(const name of ['ANDROID_BACKEND_RUNTIME','ANDROID_OTA_SIGNING_KEY','OTA_SIGNING_KEY_FILE','GITHUB_TOKEN','GH_TOKEN'])delete env[name];
    // Run tests against an isolated workspace, never the real uploads/database.
    const testOptions={cwd:work,env,stdio:'inherit'};
    run(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','-p','tsconfig.build.json'],{...testOptions,label:'TypeScript validation failed'});
    run(process.execPath,['node_modules/jest/bin/jest.js','--runInBand'],{...testOptions,label:'Backend unit tests failed; no release published'});
    run(process.execPath,['node_modules/typescript/bin/tsc','-p','tsconfig.build.json','--outDir',dist,'--declaration','false','--sourceMap','false','--incremental','false','--newLine','lf'],{...testOptions,label:'Backend compilation failed'});
    if(schemaHash(dist)!==contract.schemaSha256)throw Error('Database schema/migration changed: separate migration approval and new runtime contract required.');
    const names=walk(dist).sort();
    if(!names.includes('main.js')||names.some(n=>!/^([A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.js$/.test(n)))throw Error('Unexpected compiled output');
    for(const n of names)run(process.execPath,['--check',path.join(dist,n)],{label:'Compiled JS syntax check failed'});
    const zip=path.join(temp,'backend.zip');
    const python=process.platform==='win32'?'python':'python3';
    run(python,['-c',`import pathlib,sys,zipfile
dist=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2])
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for f in sorted(dist.rglob('*.js')):
  n='dist/'+f.relative_to(dist).as_posix()
  info=zipfile.ZipInfo(n,date_time=(2020,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16
  z.writestr(info,f.read_bytes())
`,dist,zip],{label:'OTA packaging failed'});
    const key=process.env.ANDROID_OTA_SIGNING_KEY||fs.readFileSync(process.env.OTA_SIGNING_KEY_FILE||'E:/test/test android/android-portforwarder-build/ota-private-signing.pem');
    const pub=crypto.createPublicKey(key).export({type:'spki',format:'der'}).toString('base64');
    if(pub!==contract.publicKey)throw Error('OTA signing key does not match the APK');
    const sha=hash(fs.readFileSync(zip)),bytes=fs.statSync(zip).size;
    if(bytes<1||bytes>64*1024*1024)throw Error('OTA package size exceeds limit');
    const pkg='backend-'+sha+'.zip';
    let previous='',sequence=1;
    if(publish){
      const line=git(['ls-remote',remote,ref]);
      if(line){
        previous=line.split(/\s+/)[0];
        if(!/^[a-f0-9]{40,64}$/.test(previous))throw Error('Invalid remote release ref');
        git(['fetch','--no-tags',remote,ref],{label:'Fetch previous release failed'});
        sequence=verifyOld(git(['show',previous+':backend-release.json']))+1;
      }
    }else if(process.env.OTA_TEST_SEQUENCE){
      sequence=Number(process.env.OTA_TEST_SEQUENCE);
      if(!Number.isSafeInteger(sequence)||sequence<1)throw Error('Invalid test sequence');
    }
    const version='1.2.'+sequence+'-'+git(['rev-parse','--short=12','HEAD']);
    const manifest={format:1,runtime:contract.runtime,sequence,version,lockSha256:lock,schemaSha256:contract.schemaSha256,bytes,sha256:sha,package:pkg};
    const payload=Buffer.from(JSON.stringify(manifest),'utf8');
    const signed=JSON.stringify({payload:payload.toString('base64url'),signature:crypto.sign('sha256',payload,key).toString('base64url')})+'\n';
    const release=path.join(root,version+(publish?'':'-local'));
    fs.mkdirSync(release,{recursive:true});
    const pkgPath=path.join(release,pkg),manifestPath=path.join(release,'backend-release.json');
    fs.copyFileSync(zip,pkgPath);fs.writeFileSync(manifestPath,signed);
    // Both files are verified and signed before any branch write.
    if(verifyOld(signed)!==sequence)throw Error('Signature self-test failed');
    if(publish){
      const pBlob=git(['hash-object','-w',pkgPath]),mBlob=git(['hash-object','-w',manifestPath]);
      // Build a tiny independent Git tree; do not checkout, stage or modify main.
      const tree=git(['mktree'],{input:'100644 blob '+mBlob+'\tbackend-release.json\n100644 blob '+pBlob+'\t'+pkg+'\n'});
      const commit=git(['commit-tree',tree,...(previous?['-p',previous]:[]),'-m','Publish signed Android backend '+version]);
      git(['push',remote,commit+':'+ref],{label:'GitHub write access failed or another publisher won; local signed release retained'});
      const live=git(['ls-remote',remote,ref]).split(/\s+/)[0];
      if(live!==commit)throw Error('Remote release verification failed');
      console.log('Published signed OTA '+version+' ('+bytes+' bytes) to backend-ota.');
    }else console.log('Local signed OTA '+version+' ('+bytes+' bytes), not published.');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
try{main()}catch(e){console.error('OTA release stopped: '+String(e.message||'failure'));process.exitCode=1;}
