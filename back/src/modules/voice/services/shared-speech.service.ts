import { BadRequestException, Injectable, ServiceUnavailableException, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { mkdir, readFile, writeFile, readdir, stat, unlink, rename, utimes } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { loadStableKokoro, type StableKokoro } from './stable-kokoro';
import { MULTILINGUAL_VOICES, languageGroup, inferLanguage, sampleText, type VoicePreferences } from './multilingual-voices';
import { generateMultilingual, isMp3 } from './multilingual-speech';


const KOKORO_VOICES = [
  ['af_heart', 'Heart'],
  ['af_bella', 'Bella'],
  ['af_aoede', 'Aoede'],
  ['af_nicole', 'Nicole'],
  ['af_sarah', 'Sarah'],
  ['am_fenrir', 'Fenrir'],
  ['am_michael', 'Michael'],
  ['am_puck', 'Puck'],
  ['bf_emma', 'Emma'],
  ['bf_isabella', 'Isabella'],
  ['bf_alice', 'Alice'],
  ['bm_george', 'George'],
  ['bm_fable', 'Fable'],
  ['bm_daniel', 'Daniel'],
] as const;

const WINDOWS_VOICES = [
  { key: 'shared:zira', name: 'Microsoft Zira Desktop', languageCode: 'en-US', gender: 'female', provider: 'server', isDefault: true },
  { key: 'shared:david', name: 'Microsoft David Desktop', languageCode: 'en-US', gender: 'male', provider: 'server', isDefault: false },
] as const;

export const SHARED_VOICES = [
  ...KOKORO_VOICES.map(([id, name]) => ({
    id,
    key: 'kokoro:' + id,
    name,
    languageCode: id.startsWith('a') ? 'en-US' : 'en-GB',
    gender: id[1] === 'f' ? 'female' : 'male',
    provider: 'kokoro' as const,
    isDefault: false,
  })),
  ...WINDOWS_VOICES,
  ...MULTILINGUAL_VOICES,
];

export function resolveSharedVoice(key?: string | null) {
  return SHARED_VOICES.find(v => v.key === key)
    ?? WINDOWS_VOICES[key === 'Google UK English Male' || key === 'en-us-standard-male-1' || /Microsoft David/i.test(key || '') ? 1 : 0];
}

export function resolveVoiceForText(text:string,key?:string|null,preferences?:VoicePreferences|null,hint?:unknown) {
  const selected=resolveSharedVoice(key);
  const group=inferLanguage(text,languageGroup(selected.languageCode),hint);
  if(languageGroup(selected.languageCode)===group)return selected;
  const saved=SHARED_VOICES.find(v=>v.key===preferences?.[group]&&languageGroup(v.languageCode)===group);
  return saved ?? (group==='en'?WINDOWS_VOICES[0]:MULTILINGUAL_VOICES.find(v=>languageGroup(v.languageCode)===group) ?? WINDOWS_VOICES[0]);
}

type KokoroVoiceId = (typeof KOKORO_VOICES)[number][0];

const script = [
  "$ErrorActionPreference='Stop'",
  "Add-Type -AssemblyName System.Speech",
  "[Console]::InputEncoding=[Text.Encoding]::UTF8",
  "$req=[Console]::In.ReadToEnd() | ConvertFrom-Json",
  "$s=New-Object System.Speech.Synthesis.SpeechSynthesizer",
  "$m=New-Object System.IO.MemoryStream",
  "try { $s.SelectVoice([string]$req.voice); $s.Rate=[int]$req.rate; $s.SetOutputToWaveStream($m); $s.Speak([string]$req.text); $s.SetOutputToNull(); $bytes=$m.ToArray(); $o=[Console]::OpenStandardOutput(); $o.Write($bytes,0,$bytes.Length); $o.Flush() } finally { $s.Dispose(); $m.Dispose() }"
].join('; ');
const encodedScript = Buffer.from(script, 'utf16le').toString('base64');

@Injectable()
export class SharedSpeechService implements OnApplicationBootstrap, OnModuleDestroy {
  private cache = new Map<string, Buffer>();
  private pending = new Map<string, Promise<Buffer>>();
  private bytes = 0;
  private running = { server: 0, kokoro: 0, edge: 0 };
  private model?: Promise<StableKokoro>;
  private synthesisQueue: Promise<unknown> = Promise.resolve();
  private readonly disk = join(__dirname, '../../../../database/.speech-cache-v1');
  private readonly diskLimit = 192 * 1024 * 1024;
  private readonly maxAge = 30 * 24 * 60 * 60 * 1000;
  private writes = 0;
  private cleaning?: Promise<void>;
  private warmTimer?: ReturnType<typeof setTimeout>;

  onApplicationBootstrap() {
    // Load the same model once, without blocking HTTP startup.
    if (process.env.ANDROID_BACKEND_RUNTIME !== '1') {
      this.warmTimer = setTimeout(() => { void Promise.resolve().then(() => this.loadModel()).catch(() => undefined); }, 1000);
      this.warmTimer.unref?.();
    }
    void this.pruneDisk();
  }

  async onModuleDestroy() {
    if (this.warmTimer) clearTimeout(this.warmTimer);
    const model = this.model;
    if (model) {
      await this.synthesisQueue.catch(() => undefined);
      await model.then(loaded => loaded.release()).catch(() => undefined);
    }
  }

  private loadModel(): Promise<StableKokoro> {
    if (!this.model) {
      this.model = loadStableKokoro(join(__dirname, '../../../../database/.speech-model-cache'))
        .catch(error => { this.model = undefined; throw error; });
    }
    return this.model;
  }

  private async readDisk(key: string, mp3 = false): Promise<Buffer | undefined> {
    try {
      const path = join(this.disk, key + (mp3 ? '.mp3' : '.wav'));
      const info = await stat(path);
      if (Date.now() - info.mtimeMs > this.maxAge || info.size < 44 || info.size > 8 * 1024 * 1024) return;
      const audio = await readFile(path);
      if (mp3 ? !isMp3(audio) : audio.toString('ascii', 0, 4) !== 'RIFF' || audio.toString('ascii', 8, 12) !== 'WAVE') return;
      const now = new Date();
      void utimes(path, now, now).catch(() => undefined);
      return audio;
    } catch { return; }
  }

  private async writeDisk(key: string, audio: Buffer, mp3 = false) {
    if (audio.length > 8 * 1024 * 1024) return;
    const dest = join(this.disk, key + (mp3 ? '.mp3' : '.wav'));
    const temp = dest + '.' + randomUUID() + '.tmp';
    try {
      await mkdir(this.disk, { recursive: true });
      await writeFile(temp, audio);
      await rename(temp, dest);
      if (++this.writes % 12 === 0) void this.pruneDisk();
    } catch { await unlink(temp).catch(() => undefined); }
  }

  private pruneDisk(): Promise<void> {
    if (this.cleaning) return this.cleaning;
    this.cleaning = (async () => {
      try {
        const files = (await readdir(this.disk)).filter(name => /^[a-f0-9]{64}\.(?:wav|mp3)$/.test(name));
        const entries = (await Promise.all(files.map(async name => {
          const path = join(this.disk, name);
          const info = await stat(path).catch(() => undefined);
          return info ? { path, size: info.size, time: info.mtimeMs } : undefined;
        }))).filter((entry): entry is NonNullable<typeof entry> => !!entry).sort((a, b) => a.time - b.time);
        let bytes = entries.reduce((sum, entry) => sum + entry.size, 0);
        for (const entry of entries) {
          if (bytes <= this.diskLimit && Date.now() - entry.time <= this.maxAge) break;
          await unlink(entry.path).catch(() => undefined);
          bytes -= entry.size;
        }
      } catch { /* cache is optional; synthesis remains available */ }
    })().finally(() => { this.cleaning = undefined; });
    return this.cleaning;
  }

  settings(preferredKey?: string | null, preferences?: VoicePreferences | null) {
    const effective=resolveSharedVoice(preferredKey);
    return { voices: SHARED_VOICES.map(v=>({...v,previewText:sampleText(v.languageCode)})), preferredKey: preferredKey || '', effectiveKey: effective.key, preferredByLanguage: {...preferences,[languageGroup(effective.languageCode)]:effective.key} };
  }

  requestIdentity(text: unknown, preferredKey: string | null, previewKey?: unknown, rate?: unknown, preferences?: VoicePreferences | null, lang?: unknown) {
    if (typeof text !== 'string' || !text.trim() || text.length > 500)
      throw new BadRequestException('Text must contain 1 to 500 characters');
    if (previewKey !== undefined && !SHARED_VOICES.some(v => v.key === previewKey))
      throw new BadRequestException('Invalid shared voice');
    const voice = typeof previewKey === 'string' ? resolveSharedVoice(previewKey) : resolveVoiceForText(text.trim(),preferredKey,preferences,lang);
    const speed = typeof rate === 'number' && Number.isFinite(rate) ? Math.min(2, Math.max(.5, rate)) : .8;
    const speechRate = voice.provider !== 'server'
      ? Math.round(speed * 100) / 100
      : Math.round(5 * Math.log2(speed));
    // Speed 1 is duration-identical to the original model; keep its raw
    // preview cache. Regenerate every other neural speed with fixed boundaries.
    // Never reuse audio that was previously heuristically trimmed.
    const base = voice.key + '\0' + speechRate + '\0' + text.trim();
    const version = voice.provider === 'edge' ? '\0edge-neural-v1' : voice.provider === 'kokoro' && speechRate !== 1 ? '\0natural-boundaries-v1' : '';
    const key = createHash('sha256').update(base + version).digest('hex');
    return { voice, speechRate, key, word: text.trim() };
  }

  async warmCachedWord(text: string, voiceKey: string, rate: number): Promise<'cached' | 'busy' | 'generated'> {
    const { key, voice } = this.requestIdentity(text, null, voiceKey, rate);
    if (this.cache.has(key) || await this.readDisk(key, voice.provider==='edge')) return 'cached';
    if (this.pending.size || this.running.kokoro || this.running.server || this.running.edge) return 'busy';
    try { await this.speak(text, null, voiceKey, rate, true); return 'generated'; }
    catch (error) {
      if (error instanceof ServiceUnavailableException && /busy|deferred/i.test(error.message)) return 'busy';
      throw error;
    }
  }

  async speak(text: unknown, preferredKey: string | null, previewKey?: unknown, rate?: unknown, prefetch = false, preferences?: VoicePreferences | null, lang?: unknown): Promise<Buffer> {
    const { voice, speechRate, key, word } = this.requestIdentity(text, preferredKey, previewKey, rate, preferences, lang);
    const existing = this.cache.get(key);
    if (existing) { this.cache.delete(key); this.cache.set(key, existing); return existing; }
    const pending = this.pending.get(key);
    if (pending) return prefetch ? pending : pending.catch(error => {
      if (error?.message === "Speech prefetch deferred") return this.speak(text, preferredKey, previewKey, rate, false, preferences, lang);
      throw error;
    });
    const { provider } = voice;
    const task = (async () => {
      const saved = await this.readDisk(key, provider==='edge');
      if (saved) return saved;
      // Do not send user text speculatively to an online provider unless the
      // account has explicitly selected that voice (explicit preview is allowed).
      if (prefetch && provider==='edge' && !previewKey && preferredKey!==voice.key && preferences?.[languageGroup(voice.languageCode)]!==voice.key)
        throw new ServiceUnavailableException('Speech prefetch deferred');
      // Speculative work must never queue behind an actual playback request.
      if (prefetch && this.running[provider] > 0) throw new ServiceUnavailableException('Speech prefetch deferred');
      if (this.running[provider] >= 3) throw new ServiceUnavailableException('Speech service busy');
      this.running[provider]++;
      try {
        const buffer = await (voice.provider === 'kokoro'
          ? this.generateNeural(voice.id, word, speechRate)
          : voice.provider==='edge' ? generateMultilingual(voice.id, word, speechRate) : this.generateWindows(voice.name, word, speechRate));
        // Save asynchronously; a cache failure never delays or blocks playback.
        void this.writeDisk(key, buffer, provider==='edge');
        return buffer;
      } finally { this.running[provider]--; }
    })().then(buffer => {
      this.cache.set(key, buffer);
      this.bytes += buffer.length;
      while (this.bytes > 32 * 1024 * 1024 || this.cache.size > 400) {
        const oldest = this.cache.keys().next().value;
        if (!oldest) break;
        this.bytes -= this.cache.get(oldest)!.length;
        this.cache.delete(oldest);
      }
      return buffer;
    }).finally(() => { this.pending.delete(key); });
    this.pending.set(key, task);
    return task;
  }

  private generateNeural(voice: KokoroVoiceId, text: string, speed: number): Promise<Buffer> {
    // Share one model and bound CPU work while a request is in progress.
    const task = this.synthesisQueue.then(async () => {
      try {
        const model = await this.loadModel();
        const audio = await model.generate(text, { voice, speed });
        return Buffer.from(audio.toWav());
      } catch {
        throw new ServiceUnavailableException('Neural voice is temporarily unavailable');
      }
    });
    this.synthesisQueue = task.catch(() => undefined);
    return task;
  }

  private generateWindows(voice: string, text: string, rate: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      if (process.platform !== 'win32') { reject(new ServiceUnavailableException('Shared speech requires Windows')); return; }
      const child = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', encodedScript], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
      const parts: Buffer[] = [];
      let bytes = 0;
      const fail = () => reject(new ServiceUnavailableException('Shared voice is temporarily unavailable'));
      const timer = setTimeout(() => { child.kill(); fail(); }, 18000);
      child.stdout.on('data', (chunk: Buffer) => { bytes += chunk.length; if (bytes > 8 * 1024 * 1024) { child.kill(); fail(); } else parts.push(chunk); });
      child.stderr.resume();
      child.stdin.on('error', fail);
      child.on('error', () => { clearTimeout(timer); fail(); });
      child.on('close', code => {
        clearTimeout(timer);
        const output = Buffer.concat(parts);
        if (code !== 0 || output.length < 44 || output.toString('ascii', 0, 4) !== 'RIFF') fail();
        else resolve(output);
      });
      child.stdin.end(JSON.stringify({ voice, text, rate }), 'utf8');
    });
  }
}
