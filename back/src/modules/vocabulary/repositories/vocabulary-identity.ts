import { BadRequestException, ConflictException } from '@nestjs/common';
import { PartOfSpeech, Vocabulary } from '../../../entities/vocabulary.entity';
import type { Repository } from 'typeorm';

export const normalizeIdentity = (value: string | null | undefined) =>
  (value ?? '').normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();

type Identity = {
  word: string;
  meaning?: string;
  partOfSpeech?: PartOfSpeech | null;
};
type Match = Pick<Vocabulary, 'id' | 'word' | 'meaning' | 'partOfSpeech'>;
const identityConnections = new WeakSet<object>();

async function findIdentityMatches(
  repo: Repository<Vocabulary>,
  userId: string,
  key: string,
  excludeId?: string,
): Promise<Match[]> {
  const connection = repo.manager.connection;
  const sqlite = connection.options.type === 'better-sqlite3'
    ? (connection.driver as { databaseConnection?: { function?: (name: string, options: { deterministic: boolean }, impl: typeof normalizeIdentity) => void } }).databaseConnection
    : undefined;
  if (sqlite?.function) {
    if (!identityConnections.has(sqlite)) {
      // This connection-local function uses the exact JavaScript Unicode
      // normalization contract. No SQLite column/index or replica schema changes.
      sqlite.function('vocabmaster_identity', { deterministic: true }, normalizeIdentity);
      identityConnections.add(sqlite);
    }
    const query = repo.createQueryBuilder('vocabulary')
      .select(['vocabulary.id', 'vocabulary.word', 'vocabulary.meaning', 'vocabulary.partOfSpeech'])
      .where('vocabulary.userId = :userId', { userId })
      .andWhere('vocabmaster_identity(vocabulary.word) = :identity', { identity: key });
    if (excludeId) query.andWhere('vocabulary.id != :excludeId', { excludeId });
    return query.getMany();
  }
  const rows = await repo.find({
    where: { userId },
    select: { id: true, word: true, meaning: true, partOfSpeech: true },
  });
  return rows.filter(row => row.id !== excludeId && normalizeIdentity(row.word) === key);
}

export async function checkVocabularyIdentity(
  repo: Repository<Vocabulary>,
  userId: string,
  input: Identity,
  excludeId?: string,
) {
  const key = normalizeIdentity(input.word);
  if (!key) return { duplicate: false, total: 0, matches: [] as Match[] };
  const meaning = normalizeIdentity(input.meaning);
  const part = input.partOfSpeech ?? PartOfSpeech.UNSPECIFIED;
  const matches = await findIdentityMatches(repo, userId, key, excludeId);
  const isDuplicate = (row: Match) =>
    !!meaning &&
    normalizeIdentity(row.meaning) === meaning &&
    (row.partOfSpeech === part ||
      row.partOfSpeech === PartOfSpeech.UNSPECIFIED ||
      part === PartOfSpeech.UNSPECIFIED);
  matches.sort(
    (a, b) =>
      Number(isDuplicate(b)) - Number(isDuplicate(a)) ||
      a.id.localeCompare(b.id),
  );
  return {
    duplicate: matches.some(isDuplicate),
    total: matches.length,
    matches: matches.slice(0, 5),
  };
}

export async function assertVocabularyIdentity(
  repo: Repository<Vocabulary>,
  userId: string,
  input: Identity,
  previous?: Match,
) {
  // Do not prevent unrelated edits to pre-existing duplicate records.
  if (
    previous &&
    normalizeIdentity(previous.word) === normalizeIdentity(input.word) &&
    normalizeIdentity(previous.meaning) === normalizeIdentity(input.meaning) &&
    previous.partOfSpeech === (input.partOfSpeech ?? PartOfSpeech.UNSPECIFIED)
  )
    return;
  if (!normalizeIdentity(input.word) || !normalizeIdentity(input.meaning))
    throw new BadRequestException('Word and meaning are required');
  const result = await checkVocabularyIdentity(
    repo,
    userId,
    input,
    previous?.id,
  );
  if (result.duplicate)
    throw new ConflictException({
      code: 'VOCABULARY_DUPLICATE',
      message: 'This word, meaning and part of speech already exist.',
      ...result,
    });
}
