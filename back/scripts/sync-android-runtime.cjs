'use strict';

// PortForwarder URL receiver and trusted publisher. It never reads device identifiers,
// other apps' storage, network configuration or the application's database.
const fs = require('node:fs');
const path = require('node:path');
const { createPublicKey, randomBytes, verify } = require('node:crypto');
const { repository, publish } = require('./sync-backend-runtime.cjs');

const backendDir = path.resolve(__dirname, '..');
const linkFile = path.join(backendDir, 'logs', 'portforwarder-url.txt');
const localOrigin = 'http://127.0.0.1:8082';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function normalizeCloudflareUrl(value) {
  try {
    const url = new URL(String(value).trim());
    if (url.protocol !== 'https:' || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.trycloudflare\.com$/.test(url.hostname) ||
        url.port || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}

function parseSharedLink(text) {
  if (typeof text !== 'string' || text.length > 8192) return null;
  const matches = [...new Set((text.match(/https:\/\/[a-z0-9.-]+\.trycloudflare\.com(?=\s|$|[),;\]<>])/gi) || [])
    .map(normalizeCloudflareUrl).filter(Boolean))];
  return normalizeCloudflareUrl(text) || (matches.length === 1 ? matches[0] : null);
}

function setLink(text, file = linkFile) {
  const endpoint = parseSharedLink(text);
  if (!endpoint) throw new Error('invalid-tunnel-url');
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = file + '.' + randomBytes(8).toString('hex') + '.tmp';
  try {
    fs.writeFileSync(temp, endpoint + '\n', { mode: 0o600, flag: 'wx' });
    fs.renameSync(temp, file);
  } finally { try { fs.unlinkSync(temp); } catch {} }
  return endpoint;
}

function readLink(file = linkFile) {
  try { return normalizeCloudflareUrl(fs.readFileSync(file, 'utf8')); }
  catch { return null; }
}

function normalizeKey(key) {
  if (!key || key.kty !== 'EC' || key.crv !== 'P-256' || key.d ||
      typeof key.x !== 'string' || typeof key.y !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(key.x) || !/^[A-Za-z0-9_-]{43}$/.test(key.y)) {
    throw new Error('invalid-backend-key');
  }
  return { kty: 'EC', crv: 'P-256', x: key.x, y: key.y };
}

async function challenge(origin, fetchImpl) {
  const nonce = randomBytes(32).toString('hex');
  const response = await fetchImpl(origin + '/__runtime/challenge?nonce=' + nonce, {
    cache: 'no-store', redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('backend-not-ready');
  const data = await response.json();
  if (typeof data.signature !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(data.signature)) {
    throw new Error('invalid-backend-proof');
  }
  return { nonce, data };
}

function checkProof(result, publicKey) {
  const key = createPublicKey({ key: publicKey, format: 'jwk' });
  if (!verify('sha256', Buffer.from('vocabmaster-runtime-v2:' + result.nonce),
      { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(result.data.signature, 'base64url'))) {
    throw new Error('backend-identity-mismatch');
  }
}

async function createManifest(endpoint, fetchImpl = fetch) {
  const url = normalizeCloudflareUrl(endpoint);
  if (!url) throw new Error('invalid-tunnel-url');
  const local = await challenge(localOrigin, fetchImpl);
  const key = normalizeKey(local.data.publicKey);
  checkProof(local, key);
  const external = await challenge(url, fetchImpl);
  checkProof(external, key);
  return { version: 2, provider: 'android-portforwarder', backendUrl: url, publicKey: key };
}

async function watch({ once = false, interval = 8000, file = linkFile } = {}) {
  let previous = '';
  let lastPublish = 0;
  let lastStatus = '';
  const report = status => {
    if (status !== lastStatus) console.log('android-runtime: ' + status);
    lastStatus = status;
  };
  do {
    try {
      const endpoint = readLink(file);
      if (!endpoint) throw new Error('waiting-for-portforwarder-link');
      const manifest = await createManifest(endpoint);
      const fingerprint = JSON.stringify(manifest);
      if (fingerprint !== previous || Date.now() - lastPublish >= 120000) {
        const repo = repository(process.env.VOCAB_RUNTIME_REPOSITORY);
        // Reuse the existing dedicated routing branch, never the application's main branch.
        const status = publish(repo, manifest);
        previous = fingerprint;
        lastPublish = Date.now();
        report(status);
      } else report('ready');
    } catch (error) {
      const status = /^[a-z-]{1,80}$/.test(error?.message || '') ? error.message : 'sync-failed';
      report(status);
      if (once) throw error;
    }
    if (!once) await wait(interval);
  } while (!once);
}

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === '--set-url') {
    try { setLink(args.join(' ')); console.log('android-runtime: link-saved'); }
    catch { console.error('android-runtime: invalid-tunnel-url'); process.exitCode = 1; }
  } else if (mode === '--watch' || mode === '--once') {
    watch({ once: mode === '--once' }).catch(() => { process.exitCode = 1; });
  } else {
    console.error('Usage: sync-android-runtime.cjs --set-url URL | --watch | --once');
    process.exitCode = 1;
  }
}
module.exports = { normalizeCloudflareUrl, parseSharedLink, setLink, readLink, createManifest };
