'use strict';

// Dedicated Android production profile; does not modify Windows startup or the database.
// PortForwarder must forward the local HTTP port 8082. Its public HTTPS port is 443.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { setLink } = require('./sync-android-runtime.cjs');
const backend = path.resolve(__dirname, '..');
const main = path.join(backend, 'dist', 'main.js');
if (!fs.existsSync(main)) {
  console.error('Build the backend first: npm run build');
  process.exit(1);
}

const managed = process.argv.includes('--managed-tunnel');
let stopping = false;
const children = new Set();
const timers = new Set();

function supervise(command, args, options, onChild) {
  const start = () => {
    if (stopping) return;
    const child = spawn(command, args, { cwd: backend, ...options });
    children.add(child);
    onChild?.(child);
    let settled = false;
    const restart = () => {
      if (settled) return;
      settled = true;
      children.delete(child);
      if (!stopping) {
        const timer = setTimeout(() => { timers.delete(timer); start(); }, 5000);
        timers.add(timer);
      }
    };
    child.once('exit', restart);
    child.once('error', () => {
      console.error('Android runtime component could not start; retrying.');
      restart();
    });
  };
  start();
}

function stop() {
  if (stopping) return;
  stopping = true;
  for (const timer of timers) clearTimeout(timer);
  for (const child of children) child.kill('SIGTERM');
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
const env = { ...process.env, PORT: '8082', NODE_ENV: 'production', ANDROID_BACKEND_RUNTIME: '1' };
supervise(process.execPath, [main], { env, stdio: 'inherit' });
supervise(process.execPath, [path.join(__dirname, 'sync-android-runtime.cjs'), '--watch'], {
  env, stdio: 'inherit',
});

// Optional alternative to PortForwarder. Only start when requested explicitly.
// Read URLs from our own process output, never from another Android app's storage.
if (managed) {
  supervise('cloudflared', ['tunnel', '--url', 'http://127.0.0.1:8082'], {
    env, stdio: ['ignore', 'pipe', 'pipe'],
  }, child => {
    for (const stream of [child.stdout, child.stderr]) {
      let pending = '';
      stream.setEncoding('utf8');
      stream.on('data', chunk => {
        pending += chunk;
        const lines = pending.split(/\r?\n/);
        pending = lines.pop().slice(-8192);
        for (const line of lines) {
          const matches = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com(?=\s|$)/g) || [];
          for (const match of matches) {
            try { setLink(match); console.log('android-runtime: managed-link-updated'); } catch {}
          }
        }
      });
    }
  });
}
console.log('Android production profile started; local origin port 8082.');
