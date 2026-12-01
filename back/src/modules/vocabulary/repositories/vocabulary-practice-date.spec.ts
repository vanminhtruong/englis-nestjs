import { BadRequestException } from '@nestjs/common';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { VocabularyTab } from '../../../entities/vocabulary-tab.entity';
import { User } from '../../../entities/user.entity';
import { Category } from '../../../entities/category.entity';
import { CategoryDateTopic } from '../../../entities/category-date-topic.entity';
import { PracticeType } from '../../../entities/practice-history.entity';
import { VocabularyRepository } from './vocabulary.repository';

describe('Practice vocabulary selected date (SQLite)', () => {
  const selectedDate = '2026-11-30';
  const playableModes = [
    PracticeType.FLASHCARD,
    PracticeType.TYPING,
    PracticeType.IMAGE_GUESS,
    PracticeType.BALL_SHOOTING,
    PracticeType.SNAKE,
    PracticeType.PRONUNCIATION,
  ];
  let db: DataSource;
  let repository: VocabularyRepository;
  let owner: User;
  let other: User;
  let selectedTab: VocabularyTab;
  let otherTab: VocabularyTab;
  let noImagesTab: VocabularyTab;
  let foreignTab: VocabularyTab;
  let beforeDay: Vocabulary;
  let startOfDay: Vocabulary;
  let midday: Vocabulary;
  let endOfDay: Vocabulary;
  let afterDay: Vocabulary;
  let otherTabWord: Vocabulary;

  beforeAll(async () => {
    db = new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')],
      synchronize: true,
      logging: false,
    });
    await db.initialize();
    repository = new VocabularyRepository(
      db.getRepository(Vocabulary),
      db.getRepository(Category),
      db.getRepository(CategoryDateTopic),
    );
    const users = db.getRepository(User);
    owner = await users.save(users.create({ fullName: 'Date practice learner' }));
    other = await users.save(users.create({ fullName: 'Other date learner' }));
    const words = db.getRepository(Vocabulary);
    const saveWord = (userId: string, word: string, date: string, image = '/uploads/date.png') =>
      words.save(words.create({
        userId, word, meaning: word + ' meaning', pronunciation: '/test/',
        image, createdAt: new Date(date),
      }));

    beforeDay = await saveWord(owner.id, 'before-day', '2026-11-29T23:59:59.999Z');
    startOfDay = await saveWord(owner.id, 'start-of-day', '2026-11-30T00:00:00.000Z', ' \t\n ');
    midday = await saveWord(owner.id, 'midday', '2026-11-30T12:00:00.000Z');
    endOfDay = await saveWord(owner.id, 'end-of-day', '2026-11-30T23:59:59.999Z');
    afterDay = await saveWord(owner.id, 'after-day', '2026-12-01T00:00:00.000Z');
    otherTabWord = await saveWord(owner.id, 'other-tab-word', '2026-11-30T08:00:00.000Z');
    const foreignWord = await saveWord(other.id, 'foreign-word', '2026-11-30T08:00:00.000Z');
    const tabs = db.getRepository(VocabularyTab);
    selectedTab = await tabs.save(tabs.create({
      userId: owner.id, name: 'Selected date tab',
      vocabularies: [beforeDay, startOfDay, midday, endOfDay, afterDay, foreignWord],
    }));
    otherTab = await tabs.save(tabs.create({
      userId: owner.id, name: 'Other date tab', vocabularies: [otherTabWord],
    }));
    noImagesTab = await tabs.save(tabs.create({
      userId: owner.id, name: 'Date without images', vocabularies: [startOfDay],
    }));
    foreignTab = await tabs.save(tabs.create({
      userId: other.id, name: 'Foreign date tab', vocabularies: [midday, foreignWord],
    }));
  });

  afterAll(async () => {
    if (db?.isInitialized) await db.destroy();
  });

  it.each(playableModes)('scopes %s to the selected UTC day and owned tab', async mode => {
    const words = await repository.findForPractice(
      owner.id, 50, selectedTab.id, mode, selectedDate,
    );
    const expected = mode === PracticeType.IMAGE_GUESS
      ? [midday, endOfDay]
      : [startOfDay, midday, endOfDay];
    expect(words.map(word => word.id).sort()).toEqual(expected.map(word => word.id).sort());
  });

  it('applies both the selected date and image eligibility before the limit', async () => {
    const sampled = await repository.findForPractice(
      owner.id, 1, selectedTab.id, PracticeType.IMAGE_GUESS, selectedDate,
    );
    expect(sampled).toHaveLength(1);
    expect([midday.id, endOfDay.id]).toContain(sampled[0].id);
    expect((await repository.findForPractice(
      owner.id, 2, selectedTab.id, PracticeType.IMAGE_GUESS, selectedDate,
    )).map(word => word.id).sort()).toEqual([midday.id, endOfDay.id].sort());
  });

  it('does not fall back to another day, tab or learner when no eligible words exist', async () => {
    expect(await repository.findForPractice(
      owner.id, 10, selectedTab.id, PracticeType.SNAKE, '2026-11-28',
    )).toEqual([]);
    expect(await repository.findForPractice(
      owner.id, 10, noImagesTab.id, PracticeType.IMAGE_GUESS, selectedDate,
    )).toEqual([]);
    expect(await repository.findForPractice(
      owner.id, 10, foreignTab.id, PracticeType.BALL_SHOOTING, selectedDate,
    )).toEqual([]);
    expect(await repository.findForPractice(
      other.id, 10, selectedTab.id, PracticeType.PRONUNCIATION, selectedDate,
    )).toEqual([]);
    expect((await repository.findForPractice(
      owner.id, 10, otherTab.id, PracticeType.TYPING, selectedDate,
    )).map(word => word.id)).toEqual([otherTabWord.id]);
  });

  it('preserves date-less practice and supports the all-tabs scope for a selected date', async () => {
    expect((await repository.findForPractice(
      owner.id, 50, selectedTab.id, PracticeType.FLASHCARD,
    )).map(word => word.id).sort()).toEqual([
      beforeDay.id, startOfDay.id, midday.id, endOfDay.id, afterDay.id,
    ].sort());
    expect((await repository.findForPractice(
      owner.id, 50, undefined, PracticeType.FLASHCARD, selectedDate,
    )).map(word => word.id).sort()).toEqual([
      startOfDay.id, otherTabWord.id, midday.id, endOfDay.id,
    ].sort());
  });

  it.each(playableModes)('changes the first %s question on each retry without changing its date or tab scope', async mode => {
    const expected = (mode === PracticeType.IMAGE_GUESS ? [midday.id, endOfDay.id] : [startOfDay.id, midday.id, endOfDay.id]).sort();
    let previousFirstId: string | undefined;
    for (let round = 0; round < 6; round++) {
      const words = await repository.findForPractice(
        owner.id, 10, selectedTab.id, mode, selectedDate, previousFirstId,
      );
      expect(words.map(word => word.id).sort()).toEqual(expected);
      expect(words[0].id).not.toBe(previousFirstId);
      previousFirstId = words[0].id;
    }
  });

  it('shuffles undated pronunciation within the current tab, respects the limit and allows a single word', async () => {
    const first = await repository.findForPractice(owner.id, 2, selectedTab.id, PracticeType.PRONUNCIATION);
    const replay = await repository.findForPractice(
      owner.id, 2, selectedTab.id, PracticeType.PRONUNCIATION, undefined, first[0].id,
    );
    expect(first).toHaveLength(2);
    expect(replay.map(word => word.id)).toEqual(first.map(word => word.id).reverse());
    const single = await repository.findForPractice(
      owner.id, 1, otherTab.id, PracticeType.PRONUNCIATION, undefined, otherTabWord.id,
    );
    expect(single.map(word => word.id)).toEqual([otherTabWord.id]);
  });

  it.each(playableModes)('counts exactly the eligible words and honors all for %s', async mode => {
    const expected = mode === PracticeType.IMAGE_GUESS ? 2 : 3;
    expect(await repository.countForPractice(owner.id, selectedTab.id, mode, selectedDate)).toBe(expected);
    const all = await repository.findForPractice(owner.id, 'all', selectedTab.id, mode, selectedDate);
    expect(all).toHaveLength(expected);
    expect(new Set(all.map(w => w.id)).size).toBe(expected);
    expect(await repository.countForPractice(other.id, selectedTab.id, mode, selectedDate)).toBe(0);
    expect(await repository.countForPractice(owner.id, foreignTab.id, mode, selectedDate)).toBe(0);
  });

  it('supports a real all selection and numeric quantities above 50 without leaking words', async () => {
    const words = db.getRepository(Vocabulary);
    const extra = await words.save(Array.from({length: 61}, (_, i) => words.create({
      userId: owner.id, word: 'quantity-test-' + i, meaning: 'meaning-' + i,
      pronunciation: '/test/', image: i % 2 === 0 ? '/uploads/test.png' : '',
      createdAt: new Date('2026-11-29T12:00:00Z'),
    })));
    const tabs = db.getRepository(VocabularyTab);
    const tab = await tabs.save(tabs.create({userId: owner.id, name: 'Quantity test', vocabularies: extra}));
    expect(await repository.countForPractice(owner.id, tab.id, PracticeType.TYPING)).toBe(61);
    expect(await repository.findForPractice(owner.id, 55, tab.id, PracticeType.TYPING)).toHaveLength(55);
    expect(await repository.findForPractice(owner.id, 'all', tab.id, PracticeType.TYPING)).toHaveLength(61);
    expect(await repository.findForPractice(owner.id, 'all', tab.id, PracticeType.IMAGE_GUESS)).toHaveLength(31);
    expect(await repository.countForPractice(owner.id, tab.id, PracticeType.IMAGE_GUESS)).toBe(31);
    expect(await repository.findForPractice(other.id, 'all', tab.id)).toEqual([]);
    await tabs.remove(tab);
    await words.remove(extra);
  });

  it('rejects invalid numeric quantities', async () => {
    for (const limit of [0,-1,1.5,NaN,Infinity]) {
      await expect(repository.findForPractice(owner.id, limit, selectedTab.id)).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('rejects malformed or impossible date values while accepting a real leap day', async () => {
    for (const date of [
      '', 'not-a-date', '2026-2-03', '2026-11-30T00:00:00.000Z',
      '2026-11-31', '2026-02-29',
    ]) {
      await expect(repository.findForPractice(
        owner.id, 10, selectedTab.id, PracticeType.FLASHCARD, date,
      )).rejects.toBeInstanceOf(BadRequestException);
    }
    await expect(repository.findForPractice(
      owner.id, 10, selectedTab.id, PracticeType.FLASHCARD, '2024-02-29',
    )).resolves.toEqual([]);
  });
});
