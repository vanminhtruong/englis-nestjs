import { Injectable, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SharedSpeechService, resolveSharedVoice } from './shared-speech.service';

type WarmItem = { text: string; key: string; rate: number };
type WordRow = { word: string; synonyms: string | null; selectedSynonym: string | null; preferredVoiceKey: string | null };

@Injectable()
export class VocabularySpeechWarmService implements OnApplicationBootstrap, OnModuleDestroy {
  private timer?: ReturnType<typeof setTimeout>;
  private stopped = false;
  private queue: WarmItem[] = [];
  private offset = 0;
  private reloadAt = 0;
  constructor(private readonly db: DataSource, private readonly speech: SharedSpeechService) {}

  onApplicationBootstrap() { this.schedule(1800); }
  onModuleDestroy() { this.stopped = true; if (this.timer) clearTimeout(this.timer); }
  private schedule(ms: number) {
    if (this.stopped) return;
    this.timer = setTimeout(() => { void this.tick(); }, ms);
    this.timer.unref?.();
  }
  private async refill() {
    // Read only the words and selected voice, never account credentials.
    const rows: WordRow[] = await this.db.query(
      'SELECT v.word, v.synonyms, v.selectedSynonym, u.preferredVoiceKey FROM vocabularies v JOIN users u ON u.id=v.userId WHERE u.isActive=1 ORDER BY CASE WHEN u.preferredVoiceKey LIKE ? THEN 0 ELSE 1 END, v.isPinned DESC, v.updatedAt DESC, v.id LIMIT 250 OFFSET ?',
      ['kokoro:%', this.offset],
    );
    this.offset = rows.length === 250 ? this.offset + 250 : 0;
    const words = new Map<string, {text: string; key: string}>();
    for (const row of rows) {
      const key = resolveSharedVoice(row.preferredVoiceKey).key;
      let synonyms: {word?: string}[] = [];
      try { const data = JSON.parse(row.synonyms || '[]'); if (Array.isArray(data)) synonyms = data; } catch { /* legacy data */ }
      for (const word of [row.selectedSynonym, row.word, ...synonyms.map(s => s?.word)]) {
        if (typeof word !== 'string' || !word.trim() || word.length > 500) continue;
        const text = word.trim();
        words.set(JSON.stringify([key,text]), {key,text});
      }
    }
    const all = [...words.values()];
    // Default vocabulary rate first. Keep the exact existing SRS and practice
    // rates rather than resampling or replacing the selected voice.
    this.queue = [.8,.85,1,.75].flatMap(rate => all.map(item => ({...item,rate})));
    this.reloadAt = Date.now() + 60_000;
  }
  private async tick() {
    let delay = 100;
    try {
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
