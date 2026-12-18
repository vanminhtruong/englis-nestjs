import { BadRequestException } from '@nestjs/common';
import { HistoryAction } from '../../entities/history.entity';
import type { Vocabulary } from '../../entities/vocabulary.entity';

export const vocabularyAuditActions = [
  HistoryAction.VOCABULARY_CREATED,
  HistoryAction.VOCABULARY_UPDATED,
  HistoryAction.VOCABULARY_DELETED,
] as const;

type AuditAction = typeof vocabularyAuditActions[number];
type AuditValue = string | string[] | boolean | null;
type AuditChange = { field: string; before: AuditValue; after: AuditValue };
type AuditField = { value: AuditValue; compare?: string };

const plainFields = [
  'word', 'meaning', 'pronunciation', 'partOfSpeech', 'difficulty', 'example', 'exampleTranslation', 'note',
] as const;
const mediaFields = ['image', 'audio', 'video'] as const;
const allowedFields = new Set<string>([...plainFields, ...mediaFields, 'tags', 'synonyms', 'categories']);

function fields(word: Vocabulary): Record<string, AuditField> {
  const entries: Record<string, AuditField> = {};
  for (const field of plainFields) entries[field] = { value: word[field] || null };
  entries.tags = { value: [...(word.tags ?? [])].sort() };
  entries.synonyms = { value: (word.synonyms ?? []).map(synonym =>
    [synonym.word, synonym.pronunciation, synonym.meaning, synonym.partOfSpeech].filter(Boolean).join(' · '),
  ) };
  entries.categories = { value: (word.categories ?? []).map(category => category.name).sort() };
  for (const field of mediaFields) {
    // Report added/removed/replaced, but never persist media links in an audit snapshot.
    entries[field] = { value: Boolean(word[field]) || null, compare: word[field] || '' };
  }
  return entries;
}

export function vocabularyAuditChanges(before?: Vocabulary, after?: Vocabulary): AuditChange[] {
  const oldFields = before ? fields(before) : {};
  const newFields = after ? fields(after) : {};
  return [...allowedFields].flatMap(field => {
    const oldField = oldFields[field];
    const newField = newFields[field];
    const left = oldField?.value ?? null;
    const right = newField?.value ?? null;
    const comparable = (entry?: AuditField) => entry?.compare || JSON.stringify(
      Array.isArray(entry?.value) && !entry.value.length ? null : entry?.value ?? null,
    );
    return comparable(oldField) === comparable(newField) ? [] : [{ field, before: left, after: right }];
  });
}

const stringValue = (value: unknown): string | null => typeof value === 'string' && value.length ? value : null;
const metadataRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const isAuditValue = (value: unknown): value is AuditValue => value === null || typeof value === 'string'
  || typeof value === 'boolean' || (Array.isArray(value) && value.every(item => typeof item === 'string'));

export function vocabularyAuditDetails(value: unknown) {
  const metadata = metadataRecord(value);
  const word = stringValue(metadata.newWord) ?? stringValue(metadata.word) ?? stringValue(metadata.oldWord);
  const meaning = stringValue(metadata.newTranslation) ?? stringValue(metadata.translation) ?? stringValue(metadata.oldTranslation);
  const changes = Array.isArray(metadata.changes)
    ? metadata.changes.filter((value): value is AuditChange => {
      const info = metadataRecord(value);
      return typeof info.field === 'string' && allowedFields.has(info.field)
        && isAuditValue(info.before) && isAuditValue(info.after);
    }).map(({ field, before, after }) => ({ field, before, after }))
    : [
      ['word', stringValue(metadata.oldWord), stringValue(metadata.newWord)],
      ['meaning', stringValue(metadata.oldTranslation), stringValue(metadata.newTranslation)],
    ].flatMap(([field, before, after]) =>
      field && before !== null && after !== null && before !== after ? [{ field, before, after }] : [],
    );
  return { word, meaning, changes, originalVocabularyId: stringValue(metadata.originalVocabularyId) };
}

export function normalizeVocabularyAuditSearch(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd')
    .trim().replace(/\s+/gu, ' ');
}

export function vocabularyAuditSearchText(metadata: string | null) {
  if (!metadata) return '';
  let value: unknown;
  try { value = JSON.parse(metadata); } catch { return ''; }
  const { word, meaning, changes } = vocabularyAuditDetails(value);
  const text = metadataRecord(value);
  const values = [word, meaning, text.oldWord, text.oldTranslation,
    ...changes.flatMap(change => [change.before, change.after])];
  return normalizeVocabularyAuditSearch(values.flat().filter(value => typeof value === 'string').join(' '));
}

export type VocabularyAuditQuery = {
  page: number; limit: number; action?: AuditAction; search: string; from?: string; until?: string;
};

export function parseVocabularyAuditQuery(query: Record<string, unknown>): VocabularyAuditQuery {
  function integer(value: unknown, fallback: number, low: number, high: number, field: string) {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^-?\d+$/.test(value)) throw new BadRequestException(`Invalid ${field}`);
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < low || parsed > high) throw new BadRequestException(`Invalid ${field}`);
    return parsed;
  }
  const page = integer(query.page, 1, 1, 10_000_000, 'history page');
  const limit = integer(query.limit, 20, 1, 100, 'history limit');
  const offset = integer(query.tzOffsetMinutes, 0, -840, 840, 'timezone offset');
  const action = query.action === undefined || query.action === 'all' ? undefined : query.action;
  if (action !== undefined && !vocabularyAuditActions.includes(action as AuditAction)) {
    throw new BadRequestException('Invalid vocabulary history action');
  }
  if (query.search !== undefined && (typeof query.search !== 'string' || query.search.length > 120)) {
    throw new BadRequestException('Invalid vocabulary history search');
  }
  const search = typeof query.search === 'string' ? normalizeVocabularyAuditSearch(query.search) : '';
  function boundary(value: unknown, nextDay = false) {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException('Expected date in YYYY-MM-DD format');
    }
    const time = Date.parse(`${value}T00:00:00Z`);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) {
      throw new BadRequestException('Invalid vocabulary history date');
    }
    // TypeORM writes legacy SQLite timestamps as UTC with a space and may omit milliseconds.
    return new Date(time - offset * 60_000 + (nextDay ? 86_400_000 : 0))
      .toISOString().slice(0, 19).replace('T', ' ');
  }
  const from = boundary(query.from);
  const until = boundary(query.to, true);
  if (from && until && from >= until) throw new BadRequestException('Invalid vocabulary history date range');
  return { page, limit, action: action as AuditAction | undefined, search, from, until };
}
