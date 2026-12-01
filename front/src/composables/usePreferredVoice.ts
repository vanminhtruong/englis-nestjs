import { useAuthStore } from '../stores/auth.store'
import { useToast } from './useToast'
import apiService from '../services/api.service'

let sequence = 0
let context: AudioContext | undefined
let active: AudioBufferSourceNode | undefined
let pending: AbortController | undefined
let finishActive: (() => void) | undefined

export function getPreferredVoiceKey(): string {
  return useAuthStore().user?.preferredVoiceKey ?? ''
}

export function setPreferredVoiceKey(key: string) {
  const auth = useAuthStore()
  if (auth.user?.id) auth.updateUser({ preferredVoiceKey: key })
  stopSpeech()
}

export function stopSpeech() {
  sequence++
  pending?.abort()
  pending = undefined
  const source = active
  active = undefined
  if (source) {
    source.onended = null
    try { source.stop() } catch { /* already ended */ }
    source.disconnect()
  }
  const finish = finishActive
  finishActive = undefined
  finish?.()
}

function unavailableMessage() {
  const locale = localStorage.getItem('locale') || document.documentElement.lang || 'en'
  if (locale.startsWith('vi')) return 'Gi?ng ??c d?ng chung ch?a s?n s?ng. H?y ki?m tra k?t n?i m?y ch? v? th? l?i.'
  if (locale.startsWith('ko')) return '?? ??? ??? ? ????. ?? ??? ???? ?? ?????.'
  if (locale.startsWith('zh')) return '?????????????????????'
  return 'Shared voice is unavailable. Check the server connection and try again.'
}

/** Match the backend's script-based routing for pronunciation recognition.
 * Unaccented Latin text is ambiguous; a Vietnamese selection disambiguates it. */
export function speechLocaleForText(text:string, currentLocale='en-US', englishLocale='en-US') {
  if(/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u.test(text)) return 'ko-KR'
  if(/\p{Script=Han}/u.test(text)) return 'zh-CN'
  if(/[\u0110\u0111]/u.test(text)||/[\u0300\u0301\u0303\u0309\u0323\u0302\u0306\u031b]/u.test(text.normalize('NFD'))) return 'vi-VN'
  return currentLocale==='vi-VN'?'vi-VN':englishLocale
}

interface SpeakOptions {
  voiceKey?: string
  lang?: string
  rate?: number
  onDone?: () => void
}

// Decoded audio and prefetched WAV share a bounded per-account LRU.
// Implicit voices are always validated by the server before using cached sound.
type AudioEntry = { identity?: string; raw?: ArrayBuffer; buffer?: AudioBuffer }
const audioCache = new Map<string, AudioEntry>()
let cacheBytes = 0
let cachedToken: string | null | undefined
let preload: { key: string; token: string; task: Promise<void> } | undefined
let warmTimer: ReturnType<typeof setTimeout> | undefined

function audioKey(text: string, options: SpeakOptions, token: string | null) {
  if (cachedToken !== token) {
    audioCache.clear()
    cacheBytes = 0
    cachedToken = token
  }
  return JSON.stringify([options.voiceKey ?? null, options.rate ?? .8, options.lang ?? null, text])
}
function sizeOf(entry?: AudioEntry) {
  return (entry?.raw?.byteLength ?? 0) + (entry?.buffer ? entry.buffer.length * entry.buffer.numberOfChannels * 4 : 0)
}
function remember(key: string, entry: AudioEntry) {
  const size = sizeOf(entry)
  if (!size || size > 12 * 1024 * 1024) return
  cacheBytes -= sizeOf(audioCache.get(key))
  audioCache.delete(key)
  audioCache.set(key, entry)
  cacheBytes += size
  while (cacheBytes > 12 * 1024 * 1024 || audioCache.size > 80) {
    const first = audioCache.keys().next().value
    if (first === undefined) break
    cacheBytes -= sizeOf(audioCache.get(first))
    audioCache.delete(first)
  }
}
function cacheIdentity(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) ? value : undefined
}

/** One low-priority request at a time; completed prefetch is retained in RAM. */
export function prepareSpeech(text: string, options: Pick<SpeakOptions, 'voiceKey' | 'rate' | 'lang'> = {}) {
  if (warmTimer) clearTimeout(warmTimer)
  if (!text?.trim() || typeof window === 'undefined') return
  const auth = useAuthStore()
  const token = auth.token
  if (!token) return
  const word = text.trim()
  const key = audioKey(word, options, token)
  if (audioCache.has(key) || preload || pending || active) return
  warmTimer = setTimeout(() => {
    if (auth.token !== token || preload || pending || active || document.hidden) return
    const task = apiService.voice.speak(word, options.voiceKey, undefined, options.rate, true, undefined, options.lang).then(response => {
      if (auth.token !== token || cachedToken !== token || audioCache.get(key)?.buffer) return
      if (response.data instanceof ArrayBuffer && response.data.byteLength > 44)
        remember(key, { raw: response.data, identity: cacheIdentity(response.headers['x-speech-cache-key']) })
    }).catch(() => undefined)
    const entry = { key, token, task }
    preload = entry
    void task.finally(() => { if (preload === entry) preload = undefined })
  }, 160)
}

/** All devices decode identical server-generated WAV audio. No local TTS
 * fallback: a failed request must not silently switch accent or voice. */
export async function speakPreferred(text: string, options: SpeakOptions = {}): Promise<void> {
  if (!text.trim() || typeof window === 'undefined') { options.onDone?.(); return }
  stopSpeech()
  const request = sequence
  finishActive = options.onDone
  const auth = useAuthStore()
  const token = auth.token
  const abort = new AbortController()
  pending = abort
  const done = () => {
    if (request !== sequence) return
    pending = undefined
    active?.disconnect()
    active = undefined
    const finish = finishActive
    finishActive = undefined
    finish?.()
  }
  try {
    // Resume during the initiating tap/click, before any network await.
    const AudioClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioClass) throw new Error('Audio unavailable')
    if (!context || context.state === 'closed') context = new AudioClass()
    const audioContext = context
    const resume = audioContext.state === 'running' ? Promise.resolve() : audioContext.resume()
    // Handle both promises immediately; no unhandled rejection on interrupted taps.
    const key = audioKey(text.trim(), options, token)
    let entry = audioCache.get(key)
    let buffer: AudioBuffer | undefined
    // Explicit previews have a fixed voice. Implicit playback still resolves
    // the latest saved preference in the same authenticated /voice/speak call.
    if (options.voiceKey && entry) {
      await resume
    } else {
      const [response] = await Promise.all([
        apiService.voice.speak(text.trim(), options.voiceKey, abort.signal, options.rate, false, entry?.identity, options.lang),
        resume,
      ])
      if (request !== sequence || token !== auth.token) { done(); return }
      if (response.status === 204) {
        if (!entry || !entry.identity) throw new Error('Missing cached speech')
      } else {
        entry = { raw: response.data, identity: cacheIdentity(response.headers['x-speech-cache-key']) }
      }
    }
    if (!entry || request !== sequence || token !== auth.token) { done(); return }
    buffer = entry.buffer || (entry.raw ? await audioContext.decodeAudioData(entry.raw.slice(0)) : undefined)
    if (!buffer) throw new Error('Invalid speech audio')
    if (request !== sequence || token !== auth.token) { done(); return }
    remember(key, { buffer, identity: entry.identity })
    const source = audioContext.createBufferSource()
    source.buffer = buffer
    source.connect(audioContext.destination)
    active = source
    source.onended = done
    source.start()
  } catch {
    if (request !== sequence) return
    useToast().showWarning(unavailableMessage())
    done()
  }
}
