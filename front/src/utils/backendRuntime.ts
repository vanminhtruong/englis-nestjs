import { shallowRef } from 'vue'
import { DEFAULT_BACKEND_URL, normalizeTailscaleBackendUrl, normalizeCloudflareBackendUrl } from './backendUrl'

const lan = import.meta.env.MODE === 'lan'
const manifest = !lan && (import.meta.env.PROD || import.meta.env.MODE === 'android')
  ? import.meta.env.VITE_BACKEND_CONFIG_URL as string | undefined : undefined
export const usesRuntimeBackend = Boolean(manifest)
export const backendOrigin = shallowRef(lan
  ? window.location.origin + '/api'
  : usesRuntimeBackend ? '' : import.meta.env.VITE_API_URL ||
      (import.meta.env.DEV ? 'http://localhost:3001' : DEFAULT_BACKEND_URL))

let pending: Promise<string> | undefined
let lastAttempt = 0
let lastSuccess = 0
let started = false
const refreshInterval = 30_000
const refreshLead = 6_000
const refreshPollInterval = 4_000
const failureInterval = 5_000

type RuntimeConfig = { origin: string; publicKey?: JsonWebKey }

function parseRuntimeConfig(value: unknown): RuntimeConfig {
  if (!value || typeof value !== 'object') throw new Error('Invalid backend routing configuration')
  const data = value as { version?: unknown; backendUrl?: unknown; provider?: unknown; publicKey?: unknown }
  if (typeof data.backendUrl !== 'string') throw new Error('Invalid backend routing configuration')
  if (data.version === 2 && data.provider === 'android-portforwarder') {
    const origin = normalizeCloudflareBackendUrl(data.backendUrl)
    const key = data.publicKey as JsonWebKey | undefined
    if (!origin || !key || key.kty !== 'EC' || key.crv !== 'P-256' ||
        typeof key.x !== 'string' || typeof key.y !== 'string' ||
        !/^[A-Za-z0-9_-]{43}$/.test(key.x) || !/^[A-Za-z0-9_-]{43}$/.test(key.y) || key.d) {
      throw new Error('Invalid Android backend routing endpoint')
    }
    return { origin, publicKey: { kty: 'EC', crv: 'P-256', x: key.x, y: key.y } }
  }
  if (data.version !== 1) throw new Error('Invalid backend routing configuration')
  const normalized = normalizeTailscaleBackendUrl(data.backendUrl)
  if (!normalized || new URL(normalized).port !== '10000') throw new Error('Invalid backend routing endpoint')
  return { origin: normalized }
}

export function parseRuntimeBackend(value: unknown): string {
  return parseRuntimeConfig(value).origin
}

class AndroidUnavailable extends Error {}

async function verifyAndroidBackend(config: RuntimeConfig) {
  if (!config.publicKey) return
  if (!globalThis.crypto?.subtle) throw new Error('Secure backend verification unavailable')
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('')
  let response: Response
  try {
    response = await fetch(config.origin + '/__runtime/challenge?nonce=' + nonce, {
      credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(6000),
    })
  } catch { throw new AndroidUnavailable('Android backend unavailable') }
  if (!response.ok) {
    if ([502, 503, 504, 530].includes(response.status)) throw new AndroidUnavailable('Android backend unavailable')
    throw new Error('Invalid Android challenge response')
  }
  const data = await response.json()
  if (typeof data.signature !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(data.signature)) throw new Error('Invalid Android backend proof')
  const encoded = data.signature.replace(/-/g, '+').replace(/_/g, '/') + '=='
  const signature = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('jwk', config.publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature,
    new TextEncoder().encode('vocabmaster-runtime-v2:' + nonce))) {
    throw new Error('Android backend identity mismatch')
  }
}

async function pairedPcFallback(primary: URL): Promise<string> {
  const url = new URL(primary)
  url.pathname = url.pathname.replace('/backend-runtime/backend.json', '/backend-pc/backend.json')
  const response = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error('Paired PC route unavailable')
  const config = parseRuntimeConfig(await response.json())
  if (config.publicKey) throw new Error('Invalid PC fallback route')
  const check = await fetch(config.origin + '/replica-sync/ready', {
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(5000),
  })
  if (!check.ok) throw new Error('Paired PC unavailable')
  const state = await check.json()
  if (state?.ready !== true || state?.role !== 'pc') throw new Error('PC is not paired')
  return config.origin
}

export function ensureBackendOrigin(force = false): Promise<string> {
  if (!manifest) return Promise.resolve(backendOrigin.value)
  const now = Date.now()
  // Use the still-valid, already verified route during background renewal.
  // An expired or rejected route must never be used for new authenticated requests.
  if (backendOrigin.value && !force && now - lastSuccess < refreshInterval) return Promise.resolve(backendOrigin.value)
  if (pending) return pending
  if (now - lastAttempt < failureInterval && lastAttempt !== 0) {
    return backendOrigin.value && now - lastSuccess < refreshInterval
      ? Promise.resolve(backendOrigin.value) : Promise.reject(new Error('Backend routing temporarily unavailable'))
  }
  lastAttempt = now
  pending = (async () => {
    try {
      const url = new URL(manifest)
      if (url.protocol !== 'https:' || url.hostname !== 'raw.githubusercontent.com' ||
          url.username || url.password || !/^\/[\w.-]+\/[\w.-]+\/backend-runtime\/backend\.json$/.test(url.pathname)) {
        throw new Error('Invalid backend configuration source')
      }
      url.searchParams.set('v', String(Date.now()))
      const response = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error',
        signal: AbortSignal.timeout(5000) })
      if (!response.ok) throw new Error('Backend routing temporarily unavailable')
      const config = parseRuntimeConfig(await response.json())
      let origin = config.origin
      try {
        await verifyAndroidBackend(config)
      } catch (error) {
        // Only fail over after a valid Android manifest reports an unavailable
        // transport. A wrong signature never permits an alternate destination.
        if (!(error instanceof AndroidUnavailable)) throw error
        origin = await pairedPcFallback(url)
      }
      lastSuccess = Date.now()
      backendOrigin.value = origin
      return origin
    } catch {
      // Never send credentials to a hardcoded old hostname if discovery fails.
       backendOrigin.value = ''
      throw new Error('Backend routing temporarily unavailable')
    } finally {
      pending = undefined
    }
  })()
  return pending
}

export function startBackendRefresh() {
  if (!manifest || started) return
  started = true
  const refresh = () => {
    if (document.visibilityState === 'hidden') return
    if (!backendOrigin.value || Date.now() - lastSuccess >= refreshInterval - refreshLead) {
      void ensureBackendOrigin(true).catch(() => {})
    }
  }
  window.setInterval(refresh, refreshPollInterval)
  window.addEventListener('online', () => { void ensureBackendOrigin(true).catch(() => {}) })
  document.addEventListener('visibilitychange', refresh)
}
