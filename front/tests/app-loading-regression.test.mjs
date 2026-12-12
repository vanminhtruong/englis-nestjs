// Exercise the actual shared Vue component, theme CSS and seasonal artwork in
// a synthetic local Chrome context. No live API, account or browser profile.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const chrome = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
const sleep = ms => new Promise(r => setTimeout(r, ms))

test('shared loading: real component, normal palette, compact, motion and event isolation', { timeout: 95000 }, async t => {
  assert(chrome, 'Chrome or Edge required')
  const temp = mkdtempSync(resolve(tmpdir(), 'app-loading-qa-'))
  let server, child, ws
  let sequence = 0
  const inflight = new Map()
  const browserErrors = []
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence
    inflight.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
  const ev = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    assert(!r.exceptionDetails, 'Fixture JavaScript evaluation failed')
    return r.result.value
  }
  const wait = async (expression, label) => {
    for (let i = 0; i < 120; i++) {
      if (await ev(expression)) return
      await sleep(100)
    }
    assert.fail('Timed out: ' + label)
  }
  const set = async opts => {
    await ev('window.setLoaderTest(' + JSON.stringify(opts) + ')')
    await sleep(100)
  }
  try {
    server = await createServer({
      root, configFile: false, plugins: [vue()],
      resolve: { alias: { '@': resolve(root, 'src'), './seasonalArtworkUrls': resolve(root, 'src/utils/seasonalArtworkUrls.dev.ts') } },
      optimizeDeps: { entries: ['tests/fixtures/app-loading.html'] },
      server: { host: '127.0.0.1', port: 5287, strictPort: true },
      logLevel: 'error',
    })
    await server.listen()
    const base = 'http://127.0.0.1:5287'
    child = spawn(chrome, ['--headless=new', '--no-first-run', '--disable-extensions', '--disable-background-networking', '--remote-debugging-port=0', '--remote-allow-origins=*', '--user-data-dir=' + resolve(temp, 'profile'), 'about:blank'], { windowsHide: true, stdio: 'ignore' })
    const portFile = resolve(temp, 'profile', 'DevToolsActivePort')
    for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100)
    assert(existsSync(portFile), 'Chrome failed to start')
    const port = Number(readFileSync(portFile, 'utf8').split(/\r?\n/)[0])
    assert(Number.isInteger(port) && port > 0)
    const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
    ws = new WebSocket(tabs.find(x => x.type === 'page').webSocketDebuggerUrl)
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j })
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data)
      if (m.id && inflight.has(m.id)) {
        const p = inflight.get(m.id)
        inflight.delete(m.id)
        m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result)
      } else if (m.method === 'Runtime.exceptionThrown') {
        browserErrors.push('Uncaught JavaScript exception')
      } else if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params
        const allowed = request.url.startsWith(base + '/') || request.url.startsWith('data:') || request.url.startsWith('blob:')
        send(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest', allowed ? { requestId } : { requestId, errorReason: 'Aborted' }).catch(() => {})
      }
    }
    await send('Runtime.enable')
    await send('Page.enable')
    await send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] })
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: base + '/tests/fixtures/app-loading.html' })
    await wait('typeof window.setLoaderTest === "function" && document.querySelectorAll(".normal-loader").length === 2', 'mount actual shared components')

    for (const mode of ['light', 'dark']) {
      await t.test(mode + ': real theme tokens, fixed emblem, label and compact size', async () => {
        await set({ mode })
        const actual = await ev(`(() => {
          const style = (sel, prop) => getComputedStyle(document.querySelector(sel))[prop]
          const token = name => {
            const el = document.createElement('span')
            el.style.color = 'var(' + name + ')'
            document.body.append(el)
            const color = getComputedStyle(el).color
            el.remove()
            return color
          }
          return {
            emblem: style('#full .normal-loader__emblem', 'color'),
            focus: token('--normal-focus'),
            label: style('#full .normal-loader__label', 'color'),
            muted: token('--normal-muted'),
            orbitAnimation: style('#full .normal-loader__orbit', 'animationName'),
            medallionAnimation: style('#full .normal-loader__medallion', 'animationName'),
            width: parseFloat(style('#full .normal-loader__emblem', 'width')),
            compact: parseFloat(style('#compact .normal-loader__emblem', 'width')),
            bg: style('#full .normal-loader__medallion', 'backgroundImage'),
            text: document.querySelector('#full .normal-loader__label').textContent,
            custom: document.querySelector('#compact .normal-loader__label').textContent,
            role: document.querySelector('#full').getAttribute('role')
          }
        })()`)
        assert.equal(actual.emblem, actual.focus)
        assert.equal(actual.label, actual.muted)
        assert.match(actual.orbitAnimation, /normal-loader-orbit/)
        assert.equal(actual.medallionAnimation, 'none')
        assert.equal(actual.width, 72)
        assert.equal(actual.compact, 40)
        assert.match(actual.bg, /linear-gradient/)
        assert.equal(actual.text, 'Đang tải...')
        assert.equal(actual.custom, 'Custom loading message')
        assert.equal(actual.role, 'status')
      })
    }
    await t.test('mobile, language and reduced motion', async () => {
      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
      await set({ mode: 'dark', locale: 'en' })
      assert.match(await ev('document.querySelector("#full .normal-loader__label").textContent'), /loading/i)
      assert(await ev('document.documentElement.scrollWidth <= 392'), 'Mobile overflow')
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      assert.equal(await ev('getComputedStyle(document.querySelector(".normal-loader__orbit")).animationName'), 'none')
      await send('Emulation.setEmulatedMedia', { features: [] })
    })
    await t.test('seasonal pending, Christmas, Tet, Halloween and return to normal', async () => {
      await set({ wait: true })
      await wait('!document.querySelector(".normal-loader") && document.querySelectorAll(".app-spinner--pending").length === 2', 'pending seasonal decision')
      for (const season of ['christmas', 'tet', 'halloween']) {
        await set({ mode: 'dark', season })
        await wait('!document.querySelector(".normal-loader") && document.querySelectorAll(".app-spinner--with-artwork").length === 2', season + ' artwork loaded')
        assert.equal(await ev('document.querySelector("#full .app-spinner__artwork").getAttribute("alt")'), '')
      }
      await set({ mode: 'dark' })
      await wait('document.querySelectorAll(".normal-loader").length === 2 && !document.querySelector(".app-spinner")', 'normal restored')
      assert.deepEqual(browserErrors, [])
    })
  } finally {
    try { ws?.close() } catch {}
    for (const p of inflight.values()) p.reject(Error('Browser closed'))
    inflight.clear()
    if (child?.pid) {
      try { execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true, timeout: 5000 }) } catch { try { child.kill() } catch {} }
    }
    await server?.close()
    try { rmSync(temp, { recursive: true, force: true }) } catch {}
  }
})
