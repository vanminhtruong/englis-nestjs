import { Injectable, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SharedSpeechService, resolveVoiceForText, SHARED_VOICES } from './shared-speech.service';

import { languageGroup, sampleText, type VoicePreferences } from './multilingual-voices';

type WarmItem = { text: string; key: string; rate: number };
type WordRow = { word: string; synonyms: string | null; selectedSynonym: string | null; preferredVoiceKey: string | null; preferredVoicesByLanguage: string | null };

@Injectable()
export class VocabularySpeechWarmService implements OnApplicationBootstrap, OnModuleDestroy {
  private timer?: ReturnType<typeof setTimeout>;
  private stopped = false;
  private queue: WarmItem[] = [];
  private offset = 0;
  private reloadAt = 0;
  private refreshRequested = false;
  private nextPreviewCheck = 0;

  refresh() { this.refreshRequested = true; }
  constructor(private readonly db: DataSource, private readonly speech: SharedSpeechService) {}

  onApplicationBootstrap() {
    // Android keeps battery and privacy costs bounded; do not speculatively
    // start desktop-only speech engines or send vocabulary for prewarming.
    if (process.env.ANDROID_BACKEND_RUNTIME !== '1') this.schedule(1800);
  }
  onModuleDestroy() { this.stopped = true; if (this.timer) clearTimeout(this.timer); }
  private schedule(ms: number) {
    if (this.stopped) return;
    this.timer = setTimeout(() => { void this.tick(); }, ms);
    this.timer.unref?.();
  }
  private async refill() {
    // Read only the words and selected voice, never account credentials.
    const rows: WordRow[] = await this.db.query(
      'SELECT v.word, v.synonyms, v.selectedSynonym, u.preferredVoiceKey,u.preferredVoicesByLanguage FROM vocabularies v JOIN users u ON u.id=v.userId WHERE u.isActive=1 ORDER BY CASE WHEN u.preferredVoiceKey LIKE ? THEN 0 ELSE 1 END, v.isPinned DESC, v.updatedAt DESC, v.id LIMIT 250 OFFSET ?',
      ['kokoro:%', this.offset],
    );
    this.offset = rows.length === 250 ? this.offset + 250 : 0;
    const words = new Map<string, {text: string; key: string}>();
    for (const row of rows) {
      let preferences:VoicePreferences={};
      try { preferences=JSON.parse(row.preferredVoicesByLanguage||'{}')||{}; } catch { /* legacy */ }
      let synonyms: {word?: string}[] = [];
      try { const data = JSON.parse(row.synonyms || '[]'); if (Array.isArray(data)) synonyms = data; } catch { /* legacy data */ }
      for (const word of [row.selectedSynonym, row.word, ...synonyms.map(s => s?.word)]) {
        if (typeof word !== 'string' || !word.trim() || word.length > 500) continue;
        const text = word.trim();
        const voice=resolveVoiceForText(text,row.preferredVoiceKey,preferences);
        // Only prewarm external voices explicitly selected by the account.
        if(voice.provider==='edge'&&row.preferredVoiceKey!==voice.key&&preferences[languageGroup(voice.languageCode)]!==voice.key)continue;
        const key=voice.key;
        words.set(JSON.stringify([key,text]), {key,text});
      }
    }
    const all = [...words.values()];
    // Default vocabulary rate first. Keep the exact existing SRS and practice
    // rates rather than resampling or replacing the selected voice.
    this.queue = [.8,.85,1,.75].flatMap(rate => all.map(item => ({...item,rate})));
    if (Date.now() >= this.nextPreviewCheck) {
      this.nextPreviewCheck = Date.now()+24*60*60*1000;
      this.queue.unshift(...SHARED_VOICES.filter(v=>v.provider==="edge").map(v=>({text:sampleText(v.languageCode),key:v.key,rate:1})));
    }
    this.reloadAt = Date.now() + 60_000;
  }
  private async tick() {
    let delay = 100;
    try {
      if (this.refreshRequested) { this.refreshRequested=false; this.offset=0; this.reloadAt=0; this.queue=[]; }
      if (!this.queue.length) {
        if (Date.now() < this.reloadAt) { this.schedule(3000); return; }
        await this.refill();
      }
      // Skip cache hits in small batches; synthesize at most one audio per tick.
      for (let i=0; i<24 && this.queue.length && !this.stopped; i++) {
        const item = this.queue[0];
        const status = await this.speech.warmCachedWord(item.text,item.key,item.rate);
        if (status === 'busy') { delay = 1200; break; }
        this.queue.shift();
        if (status === 'generated') { delay = 900; break; }
      }
    } catch { delay = 3000; this.queue.shift(); }
    this.schedule(this.queue.length ? delay : 3000);
  }
}
