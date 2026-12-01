'use strict';

// This opt-in HTTPS gateway serves only the LAN build, not Vite source files.
const https = require('node:https');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');

const HOST = 'vocabmaster.home.arpa';
const PORT = 5443;
const AUTHORITY = HOST + ':' + PORT;
const ORIGIN = 'https://' + AUTHORITY;
const COOKIE = '__Host-vocabmaster_lan';
const TTL = 8 * 60 * 60;
const FRONT = path.resolve(__dirname, '../../front');
const DIST = path.join(FRONT, 'dist-lan');
const TLS_DIR = path.join(FRONT, '.lan-local');

function isPrivateAddress(value = '') {
  const a = value.replace(/^::ffff:/i, '').split('.').map(Number);
  if (a.length !== 4 || a.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return a[0] === 127 || a[0] === 10 ||
    (a[0] === 172 && a[1] >= 16 && a[1] <= 31) ||
    (a[0] === 192 && a[1] === 168);
}

function validRequest(req) {
  return isPrivateAddress(req.socket.remoteAddress) &&
    (req.headers.host || '').toLowerCase() === AUTHORITY;
}

function proxyPath(url) {
  if (typeof url !== 'string' || !url.startsWith('/api/')) return null;
  const result = url.slice(4);
  if (result.startsWith('//') || /[\\\r\n]/.test(result)) return null;
  return result;
}

function createAccess(password, key = crypto.randomBytes(32), now = () => Date.now()) {
  if (typeof password !== 'string' || password.length < 16) {
    throw new Error('LAN access password must contain at least 16 characters.');
  }
  const digest = x => crypto.createHash('sha256').update(x).digest();
  const expected = digest(password);
  const sign = value => crypto.createHmac('sha256', key).update(value).digest('base64url');
  const equal = (a, b) => {
    const x = Buffer.from(a), y = Buffer.from(b);
    return x.length === y.length && crypto.timingSafeEqual(x, y);
  };
  return {
    passwordMatches(value) {
      return typeof value === 'string' && value.length <= 1024 &&
        crypto.timingSafeEqual(expected, digest(value));
    },
    issue() {
      const body = Math.floor(now() / 1000 + TTL) + '.' + crypto.randomBytes(24).toString('base64url');
      return body + '.' + sign(body);
    },
    expires(cookieHeader = '') {
      const token = cookieHeader.split(';').map(x => x.trim())
        .find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
      if (!token || !/^\d{10,12}\.[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{43}$/.test(token)) return 0;
      const last = token.lastIndexOf('.');
      const body = token.slice(0, last);
      if (!equal(token.slice(last + 1), sign(body))) return 0;
      const expiry = Number(body.split('.')[0]) * 1000;
      return expiry > now() ? expiry : 0;
    }
  };
}

function upstreamHeaders(req, backendPort, upgrade = false) {
  const headers = { ...req.headers, host: '127.0.0.1:' + backendPort };
  // Do not pass access cookies, proxy metadata or client network addresses upstream.
  for (const name of Object.keys(headers)) {
    if (name === 'cookie' || name === 'forwarded' || name.startsWith('x-forwarded-') ||
        name === 'x-real-ip' || name === 'proxy-authorization' || name === 'proxy-connection') {
      delete headers[name];
    }
  }
  if (!upgrade) {
    const extra = (headers.connection || '').split(',').map(x => x.trim().toLowerCase());
    for (const name of [...extra, 'connection', 'upgrade', 'keep-alive', 'te', 'trailer', 'transfer-encoding']) {
      delete headers[name];
    }
  }
  return headers;
}

function loginPage(res, status = 200, message = '') {
  res.status(status).set('Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  res.type('html').send('<!doctype html><html lang="vi"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>VocabMaster LAN</title>' +
    '<style>body{font:16px system-ui;background:#101827;color:#fff;margin:0;display:grid;place-items:center;min-height:100vh}main{box-sizing:border-box;width:min(92vw,420px);padding:28px;background:#1e293b;border-radius:18px}input,button{box-sizing:border-box;width:100%;padding:14px;margin:12px 0;border-radius:8px;border:1px solid #94a3b8;font:inherit}button{background:#fff;color:#101827;font-weight:bold}p{color:#cbd5e1}</style>' +
    '<main><h1>VocabMaster LAN</h1><p>Private access</p><form action="/__lan/login" method="post">' +
    '<label for="password">Access password</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="1024">' +
    '<button type="submit">Continue</button><p role="alert">' + message + '</p></form></main></html>');
}

function createGateway({ tls, password, backendPort = 3001, dist = DIST, listenHost = '0.0.0.0' }) {
  if (!Number.isInteger(backendPort) || backendPort < 1 || backendPort > 65535) {
    throw new Error('Invalid backend port.');
  }
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Build the LAN frontend first.');
  const access = createAccess(password);
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-Robots-Tag': 'noindex, nofollow',
    });
    if (!validRequest(req)) return res.status(403).type('text').send('Access denied');
    const origin = req.headers.origin;
    if (origin && origin !== ORIGIN) return res.status(403).type('text').send('Access denied');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin !== ORIGIN) {
      return res.status(403).type('text').send('Access denied');
    }
    next();
  });

  let attempts = [];
  app.get('/__lan/login', (_req, res) => loginPage(res));
  app.post('/__lan/login', express.urlencoded({ extended: false, limit: '4kb' }), (req, res) => {
    const now = Date.now();
    attempts = attempts.filter(t => now - t < 60000);
    if (attempts.length >= 10) return loginPage(res, 429, 'Too many attempts. Try again in a minute.');
    if (!access.passwordMatches(req.body?.password)) {
      attempts.push(now);
      return loginPage(res, 401, 'Incorrect access password.');
    }
    res.set('Set-Cookie', COOKIE + '=' + access.issue() + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + TTL);
    res.redirect(303, '/');
  });

  app.use((req, res, next) => {
    if (access.expires(req.headers.cookie)) return next();
    if (req.path.startsWith('/api/') || req.method !== 'GET') {
      return res.status(401).type('text').send('LAN access required');
    }
    return res.redirect(303, '/__lan/login');
  });

  app.use((req, res, next) => {
    const target = proxyPath(req.originalUrl);
    if (!target) {
      if (req.path === '/api' || req.path.startsWith('/api/')) return res.sendStatus(404);
      return next();
    }
    const upstream = http.request({
      hostname: '127.0.0.1', port: backendPort, path: target, method: req.method,
      headers: upstreamHeaders(req, backendPort)
    }, response => {
      const headers = { ...response.headers };
      const extra = (headers.connection || '').split(',').map(x => x.trim().toLowerCase());
      for (const name of [...extra, 'connection', 'keep-alive', 'transfer-encoding', 'upgrade',
        'set-cookie', 'server', 'x-powered-by', 'cache-control', 'referrer-policy']) delete headers[name];
      // Never allow an absolute loopback redirect to reach the browser.
      if (typeof headers.location === 'string' && /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?(?=\/|$)/i.test(headers.location)) {
        headers.location = '/api' + new URL(headers.location).pathname + new URL(headers.location).search;
      }
      res.writeHead(response.statusCode || 502, headers);
      response.pipe(res);
    });
    upstream.on('error', () => {
      if (!res.headersSent) res.status(502).type('text').send('Backend unavailable');
      else res.destroy();
    });
    req.on('aborted', () => upstream.destroy());
    res.on('close', () => { if (!res.writableEnded) upstream.destroy(); });
    req.pipe(upstream);
  });

  app.use(express.static(dist, { dotfiles: 'deny', index: false, redirect: false, fallthrough: true }));
  app.use((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.sendStatus(405);
    if (!req.accepts('html') || path.extname(req.path)) return res.sendStatus(404);
    return res.sendFile(path.join(dist, 'index.html'));
  });
  app.use((_err, _req, res, _next) => {
    if (!res.headersSent) res.status(400).type('text').send('Request rejected');
    else res.destroy();
  });

  const server = https.createServer({ ...tls, minVersion: 'TLSv1.2' }, app);
  server.on('upgrade', (req, socket, head) => {
    const target = proxyPath(req.url);
    const expiry = access.expires(req.headers.cookie);
    if (!validRequest(req) || req.headers.origin !== ORIGIN || !expiry ||
        !target || !target.startsWith('/socket.io/')) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    const upstream = http.request({
      hostname: '127.0.0.1', port: backendPort, method: 'GET', path: target,
      headers: upstreamHeaders(req, backendPort, true)
    });
    const close = () => { upstream.destroy(); socket.destroy(); };
    upstream.on('upgrade', (response, peer, upstreamHead) => {
      if (response.statusCode !== 101) { peer.destroy(); close(); return; }
      const lines = ['HTTP/1.1 101 Switching Protocols'];
      for (let i = 0; i < response.rawHeaders.length; i += 2) {
        const name = response.rawHeaders[i];
        if (!['upgrade', 'connection', 'sec-websocket-accept', 'sec-websocket-protocol',
          'sec-websocket-extensions'].includes(name.toLowerCase())) continue;
        lines.push(name + ': ' + response.rawHeaders[i + 1]);
      }
      socket.write(lines.join('\r\n') + '\r\n\r\n');
      if (head.length) peer.write(head);
      if (upstreamHead.length) socket.write(upstreamHead);
      const timer = setTimeout(() => { peer.destroy(); socket.destroy(); }, Math.max(0, expiry - Date.now()));
      timer.unref();
      socket.on('close', () => { clearTimeout(timer); peer.destroy(); });
      peer.on('close', () => { clearTimeout(timer); socket.destroy(); });
      peer.on('error', () => socket.destroy());
      socket.pipe(peer).pipe(socket);
    });
    upstream.on('response', response => { response.resume(); close(); });
    upstream.on('error', close);
    socket.on('error', close);
    socket.on('close', () => upstream.destroy());
    upstream.end();
  });
  server.on('tlsClientError', () => {});
  return { server, listen: () => server.listen(PORT, listenHost) };
}

if (require.main === module) {
  try {
    const tls = {
      cert: fs.readFileSync(path.join(TLS_DIR, 'cert.pem')),
      key: fs.readFileSync(path.join(TLS_DIR, 'key.pem')),
    };
    const password = process.env.LAN_ACCESS_PASSWORD;
    delete process.env.LAN_ACCESS_PASSWORD;
    const { server, listen } = createGateway({
      tls, password, backendPort: Number(process.env.LAN_BACKEND_PORT || 3001)
    });
    server.on('error', () => { console.error('LAN gateway could not start. Check the port and configuration.'); process.exitCode = 1; });
    server.on('listening', () => console.log('Private LAN gateway ready: ' + ORIGIN));
    listen();
  } catch {
    console.error('LAN gateway not started. Check dist-lan, trusted TLS files, backend port and access password (min 16 characters).');
    process.exitCode = 1;
  }
}

module.exports = { createAccess, createGateway, isPrivateAddress, proxyPath, validRequest, upstreamHeaders, COOKIE, ORIGIN, AUTHORITY };
