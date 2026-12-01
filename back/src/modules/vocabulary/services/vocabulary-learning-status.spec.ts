import { join } from 'path';
import { DataSource } from 'typeorm';
import { validate } from 'class-validator';
import { User } from '../../../entities/user.entity';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { PracticeHistory, PracticeType } from '../../../entities/practice-history.entity';
import { SrsReview } from '../../../entities/srs-review.entity';
import { SrsProgress } from '../../../entities/srs-progress.entity';
import { VocabularyLearningStatusDto } from '../vocabulary-learning-status.controller';
import { calculateLearningStatus, VocabularyLearningStatusService } from './vocabulary-learning-status.service';

const word = { id: 'fixture', image: '/sample.jpg' };
const noImage = { ...word, image: '  ' };
const allPractice = [
  PracticeType.FLASHCARD, PracticeType.TYPING, PracticeType.PRONUNCIATION,
  PracticeType.IMAGE_GUESS, PracticeType.BALL_SHOOTING, PracticeType.SNAKE,
].map(practiceType => ({ practiceType, attempts: 5, correct: 5 }));
const smartProgress = { lapses: 0, lastRating: 'good' as const, repetitions: 5,
  intervalDays: 7, nextReviewAt: new Date('2026-12-08T00:00:00Z') };

describe('Vocabulary learning status formula', () => {
  it('shows no evidence as not practiced rather than mastered', () => {
    const result = calculateLearningStatus(word, [], []);
    expect(result).toMatchObject({ score: 0, state: 'untrained', achievedSkills: 0, totalSkills: 6 });
  });

  it('requires repeated success and includes pronunciation and historical modes', () => {
    const result = calculateLearningStatus(word, [
      { practiceType: PracticeType.PRONUNCIATION, attempts: 1, correct: 1 },
      { practiceType: PracticeType.FLASHCARD, attempts: 2, correct: 2 },
      { practiceType: PracticeType.MULTIPLE_CHOICE, attempts: 1, correct: 1 },
      { practiceType: PracticeType.LISTENING, attempts: 4, correct: 4 },
    ], []);
    expect(result.skills.find(s => s.key === 'pronunciation')).toMatchObject({ score: 33, state: 'learning' });
    expect(result.skills.find(s => s.key === 'meaning')).toMatchObject({ score: 100, state: 'achieved', attempts: 3 });
    expect(result.skills.find(s => s.key === 'listening')).toMatchObject({ applicable: true, state: 'achieved' });
    expect(result.totalSkills).toBe(7);
  });

  it('excludes an ineligible picture mode from the denominator', () => {
    const result = calculateLearningStatus(noImage, allPractice.filter(p => p.practiceType !== PracticeType.IMAGE_GUESS), [
      { rating: 'good', practiceOnly: false, count: 3 },
    ], smartProgress);
    expect(result).toMatchObject({ state: 'achieved', score: 100, totalSkills: 5, achievedSkills: 5 });
    expect(result.skills.find(s => s.key === 'image_guess')).toMatchObject({ applicable: false, state: 'unavailable' });
  });

  it('counts scheduled and extra forgetting once, and gives forgotten reviews zero credit', () => {
    const ratings = [
      { rating: 'again' as const, practiceOnly: false, count: 2 },
      { rating: 'again' as const, practiceOnly: true, count: 1 },
      { rating: 'hard' as const, practiceOnly: false, count: 2 },
      { rating: 'good' as const, practiceOnly: false, count: 4 },
      { rating: 'easy' as const, practiceOnly: false, count: 1 },
    ];
    const result = calculateLearningStatus(word, allPractice, ratings, { ...smartProgress, lapses: 2, lastRating: 'again' });
    expect(result.smart).toMatchObject({ forgotten: 3, scheduledForgotten: 2, extraForgotten: 1, attempts: 10, score: 60, state: 'learning' });
    expect(result).toMatchObject({ score: 86, state: 'review' });
    const legacy = calculateLearningStatus(word, allPractice, ratings, { ...smartProgress, lapses: 5 });
    expect(legacy.smart).toMatchObject({ forgotten: 6, attempts: 13, score: 46 });
    const clean = calculateLearningStatus(word, allPractice, [{ rating: 'good', practiceOnly: false, count: 5 }], smartProgress);
    expect(clean.score).toBeGreaterThan(result.score);
    expect(clean.state).toBe('achieved');
  });

  it('returns only integer percentages and counts while preserving error penalties', () => {
    const evaluate = (correct: number, wrong: number) => calculateLearningStatus(word, [
      { practiceType: PracticeType.IMAGE_GUESS, attempts: correct + wrong, correct },
      { practiceType: PracticeType.BALL_SHOOTING, attempts: 1, correct: 1 },
    ], [{ rating: 'good', practiceOnly: false, count: 1 }]);
    const before = evaluate(4, 2);
    const after = evaluate(4, 3);
    expect(after.score).toBeLessThan(before.score);
    expect(after.skills.find(s => s.key === 'image_guess')).toMatchObject({ score: 57, accuracy: 57, wrong: 3 });
    expect(after.practiceWrong).toBe(3);
    for (const value of [after.score, after.practiceScore, after.errorPenalty, after.smart.score, ...after.skills.flatMap(s => [s.score, s.accuracy])]) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
    const zero = evaluate(0, 5);
    expect(zero.skills.find(s => s.key === 'image_guess')).toMatchObject({ score: 0, wrong: 5 });
    expect(zero.score).toBeLessThan(evaluate(0, 0).score);
  });

  it('rejects invalid and oversized requests', async () => {
    const bad = Object.assign(new VocabularyLearningStatusDto(), { vocabularyIds: ['invalid'] });
    expect(await validate(bad)).not.toHaveLength(0);
    const huge = Object.assign(new VocabularyLearningStatusDto(), { vocabularyIds: Array(101).fill('123e4567-e89b-42d3-a456-426614174000') });
    expect(await validate(huge)).not.toHaveLength(0);
  });
});

describe('Vocabulary learning status database integration', () => {
  let db: DataSource;
  beforeAll(async () => {
    db = await new DataSource({ type: 'better-sqlite3', database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')], synchronize: true, logging: false }).initialize();
  });
  afterAll(async () => { if (db?.isInitialized) await db.destroy(); });

  it('aggregates only the authenticated owner, deduplicates ids, returns new words and never mutates progress', async () => {
    const users = db.getRepository(User);
    const a = await users.save(users.create({ fullName: 'Learning test A' }));
    const b = await users.save(users.create({ fullName: 'Learning test B' }));
    const words = db.getRepository(Vocabulary);
    const make = (userId: string, word: string) => words.save(words.create({ userId, word, meaning: 'test', pronunciation: '/test/' }));
    const owned = await make(a.id, 'apple'), untouched = await make(a.id, 'pear'), foreign = await make(b.id, 'banana');
    const practice = db.getRepository(PracticeHistory);
    await practice.save([
      ...[true, true, false, true, true].map(isCorrect => practice.create({ userId: a.id, vocabularyId: owned.id, practiceType: PracticeType.PRONUNCIATION, isCorrect })),
      practice.create({ userId: b.id, vocabularyId: owned.id, practiceType: PracticeType.PRONUNCIATION, isCorrect: false }),
    ]);
    const reviews = db.getRepository(SrsReview);
    const nextReviewAt = new Date('2026-12-08T00:00:00Z');
    await reviews.save([
      reviews.create({ userId: a.id, vocabularyId: owned.id, rating: 'again', nextReviewAt, isPracticeOnly: false }),
      reviews.create({ userId: a.id, vocabularyId: owned.id, rating: 'again', nextReviewAt, isPracticeOnly: true }),
      reviews.create({ userId: a.id, vocabularyId: owned.id, rating: 'good', nextReviewAt, isPracticeOnly: false }),
      reviews.create({ userId: b.id, vocabularyId: owned.id, rating: 'again', nextReviewAt, isPracticeOnly: true }),
    ]);
    const srs = db.getRepository(SrsProgress);
    await srs.save(srs.create({ userId: a.id, vocabularyId: owned.id, lapses: 1, lastRating: 'good', nextReviewAt }));
    const before = await srs.find();
    const service = new VocabularyLearningStatusService(db);
    const results = await service.getBatch(a.id, [owned.id, untouched.id, foreign.id, owned.id]);
    expect(results.map(r => r.vocabularyId).sort()).toEqual([owned.id, untouched.id].sort());
    const result = results.find(r => r.vocabularyId === owned.id)!;
    expect(result.skills.find(s => s.key === 'pronunciation')).toMatchObject({ attempts: 5, correct: 4, score: 80, state: 'achieved' });
    expect(result.smart).toMatchObject({ forgotten: 2, scheduledForgotten: 1, extraForgotten: 1, attempts: 3, score: 33 });
    expect(results.find(r => r.vocabularyId === untouched.id)).toMatchObject({ score: 0, state: 'untrained' });
    expect(await srs.find()).toEqual(before);
    expect(await service.getBatch(b.id, [owned.id])).toEqual([]);
  });
});
