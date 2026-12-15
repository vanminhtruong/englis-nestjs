'use strict';
// Synchronize ONLY the configured public Funnel service for this application.
// No device inventory, peer list, OS hostname, IP discovery or credential output.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const branch = 'refs/heads/backend-runtime';
const dir = path.join(root, 'back', 'logs', 'backend-runtime-git');
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never',
  GIT_AUTHOR_NAME: 'VocabMaster Runtime', GIT_AUTHOR_EMAIL: 'runtime@users.noreply.github.com',
  GIT_COMMITTER_NAME: 'VocabMaster Runtime', GIT_COMMITTER_EMAIL: 'runtime@users.noreply.github.com' };
function run(file, args, cwd, input) {
  const r = spawnSync(file, args, { cwd, input, encoding: 'utf8', windowsHide: true,
    env, timeout: 20000, maxBuffer: 1024*1024 });
  return { ok: r.status === 0, out: (r.stdout || '').trim() };
}
function git(args, cwd = dir, input) { return run('git', args, cwd, input); }
function pickFunnels(config, backendPort = 3001) {
  const matches = [];
  for (const [authority, allowed] of Object.entries(config?.AllowFunnel || {})) {
    if (allowed !== true) continue;
    try {
      const endpoint = new URL('https://' + authority);
      if (!endpoint.hostname.endsWith('.ts.net') || endpoint.username || endpoint.password ||
          endpoint.port !== '10000' || endpoint.pathname !== '/' || endpoint.search || endpoint.hash) continue;
      const proxy = new URL(config?.Web?.[authority]?.Handlers?.['/']?.Proxy);
      if (proxy.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(proxy.hostname) ||
          Number(proxy.port) !== backendPort || proxy.pathname !== '/' || proxy.username || proxy.password || proxy.search || proxy.hash) continue;
      if (config?.TCP?.['10000']?.HTTPS !== true) continue;
      matches.push(endpoint.origin);
    } catch {}
  }
  return [...new Set(matches)];
}
function repository(explicit) {
  if (explicit !== undefined) {
    if (typeof explicit !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(explicit)) throw new Error('invalid-repository');
    return { url: 'https://github.com/'+explicit+'.git',
      manifest: 'https://raw.githubusercontent.com/'+explicit+'/backend-runtime/backend.json' };
  }
  const remote = git(['config','--get','remote.origin.url'], root);
  const m = remote.out.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i);
  if (!remote.ok || !m) throw new Error('repository-unavailable');
  return { url: 'https://github.com/'+m[1]+'/'+m[2]+'.git',
    manifest: 'https://raw.githubusercontent.com/'+m[1]+'/'+m[2]+'/backend-runtime/backend.json' };
}
async function verify(endpoint) {
  try {
    const r = await fetch(endpoint+'/seasonal/state', { redirect:'error', signal:AbortSignal.timeout(6000) });
    if (!r.ok) return false;
    const j = await r.json();
    return typeof j.serverNow === 'number' && typeof j.nextSyncAt === 'number' && 'active' in j;
  } catch { return false; }
}
function publish(repo, endpointOrManifest) {
  const manifest = typeof endpointOrManifest === 'string'
    ? { version:1, backendUrl:endpointOrManifest } : endpointOrManifest;
  fs.mkdirSync(dir, { recursive:true });
  if (!fs.existsSync(path.join(dir,'.git')) && !git(['init','-q']).ok) throw new Error('git-init-failed');
  // Separate repository: no changes to the application's index or working tree.
  const current=git(['ls-remote', '--heads', repo.url, branch]);
  if (!current.ok) throw new Error('remote-unavailable');
  const head=current.out.split(/\s+/)[0] || '';
  if (head && !/^[a-f0-9]{40,64}$/.test(head)) throw new Error('invalid-ref');
  if (head) {
    if (!git(['fetch','--no-tags','--depth=1',repo.url,branch]).ok) throw new Error('fetch-failed');
    const previous=git(['show','FETCH_HEAD:backend.json']);
    try {
      if (previous.ok) {
        const currentManifest = JSON.parse(previous.out);
        // Windows must not silently route users to a different database after Android takes over.
        if (currentManifest.version === 2 && currentManifest.provider === 'android-portforwarder' &&
            manifest.version === 1) return 'android-active';
        if (JSON.stringify(currentManifest) === JSON.stringify(manifest)) return 'unchanged';
      }
    } catch {}
  }
  const contents=JSON.stringify(manifest)+'\n';
  const blob=git(['hash-object','-w','--stdin'],dir,contents);
  if (!blob.ok) throw new Error('blob-failed');
  const tree=git(['mktree'],dir,'100644 blob '+blob.out+'\tbackend.json\n');
  if (!tree.ok) throw new Error('tree-failed');
  const commit=git(['commit-tree',tree.out,'-m','Update public API routing'],dir);
  if (!commit.ok) throw new Error('commit-failed');
  const pushed=git(['push','--quiet','--force-with-lease='+branch+':'+head,repo.url,commit.out+':'+branch]);
  if (!pushed.ok) throw new Error('publish-failed');
  return 'published';
}
async function sync() {
  const repo=repository();
  // An Android manifest owns the route until explicitly switched back by the operator.
  // Do not probe/reapply a different Windows service while Android is selected.
  try {
    const r = await fetch(repo.manifest+'?v='+Date.now(),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
    if (r.ok) {
      const m = await r.json();
      if (m.version === 2 && m.provider === 'android-portforwarder') return 'android-active';
    }
  } catch {}
  // Only inspect the Funnel mapping, never the general Tailscale status API.
  const raw=run('tailscale',['funnel','status','--json'],root);
  if (!raw.ok) throw new Error('funnel-config-unavailable');
  let config;
  try { config=JSON.parse(raw.out); } catch { throw new Error('invalid-funnel-config'); }
  const candidates=pickFunnels(config);
  if (!candidates.length) throw new Error('matching-funnel-unavailable');
  let published;
  try {
    const res=await fetch(repo.manifest+'?v='+Date.now(),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
    if (res.ok) published=(await res.json()).backendUrl;
  } catch {}
  const healthy=(await Promise.all(candidates.map(async e => (await verify(e)) ? e : null))).filter(Boolean);
  if (!healthy.length) {
    // Rename can leave a stale Funnel registration. Reapply only the known
    // application route, never reset Funnel or change any other port.
    const stamp=path.join(path.dirname(dir),'backend-runtime-reapply.time');
    let last=0;
    try { last=Number(fs.readFileSync(stamp,'utf8')) || 0; } catch {}
    if (Date.now()-last>120000 && await verify('http://127.0.0.1:3001')) {
      fs.mkdirSync(path.dirname(stamp),{recursive:true});
      fs.writeFileSync(stamp,String(Date.now()));
      run('tailscale',['funnel','--bg','--https=10000','http://127.0.0.1:3001'],root);
    }
    throw new Error('backend-not-ready');
  }
  // Retain a working published route when both old/new URLs are briefly valid.
  if (healthy.includes(published)) return 'unchanged';
  if (healthy.length !== 1) throw new Error('ambiguous-healthy-funnel');
  return publish(repo, healthy[0]);
}
if (require.main === module) {
  sync().then(status => console.log('runtime-config: '+status))
    .catch(e => { console.log('runtime-config: '+(/^[a-z-]+$/.test(e.message)?e.message:'sync-failed')); process.exitCode=1; });
}
module.exports = { pickFunnels, repository, publish };
