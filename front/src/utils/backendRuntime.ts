import { shallowRef } from 'vue'
import { DEFAULT_BACKEND_URL, normalizeTailscaleBackendUrl } from './backendUrl'

const lan = import.meta.env.MODE === 'lan'
const manifest = !lan && import.meta.env.PROD ? import.meta.env.VITE_BACKEND_CONFIG_URL as string | undefined : undefined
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
const failureInterval = 5_000

export function parseRuntimeBackend(value: unknown): string {
  if (!value || typeof value !== 'object') throw new Error('Invalid backend routing configuration')
  const data = value as { version?: unknown; backendUrl?: unknown }
  if (data.version !== 1 || typeof data.backendUrl !== 'string') throw new Error('Invalid backend routing configuration')
  const normalized = normalizeTailscaleBackendUrl(data.backendUrl)
  if (!normalized || new URL(normalized).port !== '10000') throw new Error('Invalid backend routing endpoint')
  return normalized
}

export function ensureBackendOrigin(force = false): Promise<string> {
  if (!manifest) return Promise.resolve(backendOrigin.value)
  if (pending) return pending
  const now = Date.now()
  if (backendOrigin.value && !force && now - lastSuccess < refreshInterval) return Promise.resolve(backendOrigin.value)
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
      const next = parseRuntimeBackend(await response.json())
      lastSuccess = Date.now()
      backendOrigin.value = next
      return next
    } catch {
      // Never send credentials to a hardcoded old hostname if discovery fails.
      if (backendOrigin.value && Date.now() - lastSuccess < refreshInterval) return backendOrigin.value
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
    if (document.visibilityState !== 'hidden') void ensureBackendOrigin().catch(() => {})
  }
  window.setInterval(refresh, 10_000)
  window.addEventListener('online', () => { void ensureBackendOrigin(true).catch(() => {}) })
  document.addEventListener('visibilitychange', refresh)
}
