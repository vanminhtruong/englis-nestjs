'use strict';

// APK-side publisher: no external Git executable, Termux, shell, device identifiers
// or network discovery. The host supplies the URL from its own tunnel service.
const { createManifest, normalizeCloudflareUrl } = require('./sync-android-runtime.cjs');
const BRANCH = 'backend-runtime';
const REPOSITORY = 'vanminhtruong/englis-nestjs';
const CONTENTS = 'https://api.github.com/repos/' + REPOSITORY + '/contents/backend.json';

function createEmbeddedPublisher({ token, fetchImpl = fetch, verifyManifest = createManifest } = {}) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_\-]{20,512}$/.test(token)) {
    throw new Error('runtime-publisher-credential-required');
  }
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: 'Bearer ' + token,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'VocabMaster-Android-Runtime',
  };
  async function request(url, options = {}) {
    try {
      return await fetchImpl(url, {
        ...options,
        headers: { ...headers, ...options.headers },
        redirect: 'error',
        credentials: 'omit',
        signal: AbortSignal.timeout(10000),
      });
    } catch { throw new Error('runtime-publisher-unavailable'); }
  }
  async function publishVerified(endpoint) {
    const normalized = normalizeCloudflareUrl(endpoint);
    if (!normalized) throw new Error('invalid-tunnel-url');
    // Verify before sending a request with the GitHub credential. The challenge
    // uses no credential and must prove the URL reaches this loopback backend.
    const manifest = await verifyManifest(normalized);
    if (manifest.version !== 2 || manifest.provider !== 'android-portforwarder' ||
        manifest.backendUrl !== normalized) throw new Error('invalid-backend-manifest');
    // The existing routing branch must already be provisioned; never create or
    // overwrite the main branch, and never force-push a concurrent update.
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await request(CONTENTS + '?ref=' + BRANCH, { method: 'GET', cache: 'no-store' });
      if (current.status === 401 || current.status === 403) throw new Error('runtime-publisher-not-authorized');
      if (!current.ok) throw new Error('runtime-manifest-unavailable');
      let data;
      try { data = await current.json(); } catch { throw new Error('invalid-runtime-manifest-response'); }
      if (data.type !== 'file' || data.encoding !== 'base64' ||
          typeof data.sha !== 'string' || !/^[a-f0-9]{40}$/.test(data.sha) ||
          typeof data.content !== 'string' || data.content.length > 32768) {
        throw new Error('invalid-runtime-manifest-response');
      }
      try {
        const old = JSON.parse(Buffer.from(data.content, 'base64').toString('utf8'));
        if (old.version === manifest.version && old.provider === manifest.provider &&
            old.backendUrl === manifest.backendUrl && old.publicKey?.x === manifest.publicKey.x &&
            old.publicKey?.y === manifest.publicKey.y && old.publicKey?.kty === manifest.publicKey.kty &&
            old.publicKey?.crv === manifest.publicKey.crv && !old.publicKey?.d) return 'unchanged';
      } catch {}
      const result = await request(CONTENTS, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branch: BRANCH,
          sha: data.sha,
          message: 'Update verified Android API routing',
          content: Buffer.from(JSON.stringify(manifest) + '\n').toString('base64'),
        }),
      });
      if (result.ok) return 'published';
      if (result.status === 401 || result.status === 403) throw new Error('runtime-publisher-not-authorized');
      if (result.status !== 409 && result.status !== 422) throw new Error('runtime-publish-failed');
      // A competing publisher may have changed the file. Fetch its new SHA,
      // and check the local/public challenge again before retrying.
      const again = await verifyManifest(normalized);
      if (JSON.stringify(again) !== JSON.stringify(manifest)) throw new Error('backend-changed-during-publish');
    }
    throw new Error('runtime-publish-conflict');
  }
  let tail = Promise.resolve();
  return {
    publishUrl(endpoint) {
      const task = tail.then(() => publishVerified(endpoint));
      tail = task.catch(() => {});
      return task;
    },
  };
}

module.exports = { createEmbeddedPublisher, BRANCH, REPOSITORY };
