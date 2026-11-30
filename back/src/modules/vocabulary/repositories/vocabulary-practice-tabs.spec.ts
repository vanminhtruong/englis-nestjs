import { join } from 'path';
import { DataSource } from 'typeorm';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { VocabularyTab } from '../../../entities/vocabulary-tab.entity';
import { User } from '../../../entities/user.entity';
import { Category } from '../../../entities/category.entity';
import { CategoryDateTopic } from '../../../entities/category-date-topic.entity';
import { VocabularyRepository } from './vocabulary.repository';
import { PracticeType } from '../../../entities/practice-history.entity';

describe('Practice vocabulary tab scope (SQLite)', () => {
  let db: DataSource;
  let repository: VocabularyRepository;
  let userA: User;
  let userB: User;
  let tabA: VocabularyTab;
  let tabB: VocabularyTab;
  let alpha: Vocabulary;
  let beta: Vocabulary;
  let shared: Vocabulary;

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
    userA = await users.save(users.create({ fullName: 'Practice learner' }));
    userB = await users.save(users.create({ fullName: 'Other learner' }));

    const words = db.getRepository(Vocabulary);
    const saveWord = (userId: string, word: string, date: string) =>
      words.save(
        words.create({
          userId,
          word,
          meaning: word + ' meaning',
          pronunciation: '/test/',
          createdAt: new Date(date),
        }),
      );

    alpha = await saveWord(
      userA.id,
      'practice-alpha',
      '2026-10-01T08:00:00.000Z',
    );
    beta = await saveWord(
      userA.id,
      'practice-beta',
      '2026-10-02T08:00:00.000Z',
    );
    shared = await saveWord(
      userA.id,
      'practice-shared',
      '2026-10-03T08:00:00.000Z',
    );
    const foreign = await saveWord(
      userB.id,
      'other-private-word',
      '2026-10-03T08:00:00.000Z',
    );

    const tabs = db.getRepository(VocabularyTab);
    tabA = await tabs.save(
      tabs.create({
        userId: userA.id,
        name: 'Practice A',
        vocabularies: [alpha, shared, foreign],
      }),
    );
    tabB = await tabs.save(
      tabs.create({
        userId: userA.id,
        name: 'Practice B',
        vocabularies: [beta, shared],
      }),
    );
  });

  afterAll(async () => {
    if (db?.isInitialized) await db.destroy();
  });

  it('only returns words in the selected owned tab for every practice mode', async () => {
    const ids = (words: Vocabulary[]) => words.map((word) => word.id).sort();
    expect(
      ids(await repository.findForPractice(userA.id, 10, tabA.id)),
    ).toEqual([alpha.id, shared.id].sort());
    expect(
      ids(await repository.findForPractice(userA.id, 10, tabB.id)),
    ).toEqual([beta.id, shared.id].sort());
    expect(ids(await repository.findForPractice(userA.id, 10))).toEqual(
      [alpha.id, beta.id, shared.id].sort(),
    );
    expect(
      await repository.findForPractice(userA.id, 10, 'missing-tab'),
    ).toEqual([]);
    expect(await repository.findForPractice(userB.id, 10, tabA.id)).toEqual([]);
    expect(await repository.findForPractice(userA.id, 1, tabA.id)).toHaveLength(
      1,
    );
  });

  it('deletes an owned vocabulary from all tabs without a SQLite FK error', async () => {
    // Use a dedicated word so the existing practice-tab tests remain independent.
    const words = db.getRepository(Vocabulary);
    const tabs = db.getRepository(VocabularyTab);
    const target = await words.save(words.create({
      userId: userA.id,
      word: 'deletable-tab-word',
      meaning: 'Delete test',
      pronunciation: '/test/',
    }));
    const first = await tabs.save(tabs.create({
      userId: userA.id,
      name: 'Delete test first tab',
      vocabularies: [target],
    }));
    const second = await tabs.save(tabs.create({
      userId: userA.id,
      name: 'Delete test second tab',
      vocabularies: [target],
    }));

    await repository.delete(target.id, userB.id);
    expect(await words.findOneBy({ id: target.id })).not.toBeNull();
    await expect(repository.delete(target.id, userA.id)).resolves.toBeUndefined();
    expect(await words.findOneBy({ id: target.id })).toBeNull();
    const remaining = await db.query(
      'SELECT COUNT(*) AS total FROM "vocabulary_tab_vocabularies_vocabularies" WHERE "vocabulariesId" = ?',
      [target.id],
    );
    expect(remaining[0].total).toBe(0);
    expect(await tabs.findOneBy({ id: first.id })).not.toBeNull();
    expect(await tabs.findOneBy({ id: second.id })).not.toBeNull();
    expect(await db.query('PRAGMA foreign_key_check')).toEqual([]);
  });

  it('filters date options and date vocabulary by the same tab', async () => {
    const datesA = await repository.findByLearningDate(userA.id, tabA.id);
    const datesB = await repository.findByLearningDate(userA.id, tabB.id);
    expect(datesA.map((item: { date: string }) => item.date).sort()).toEqual([
      '2026-10-01',
      '2026-10-03',
    ]);
    expect(datesB.map((item: { date: string }) => item.date).sort()).toEqual([
      '2026-10-02',
      '2026-10-03',
    ]);
    expect(
      datesA
        .flatMap((item: { vocabularies: Vocabulary[] }) =>
          item.vocabularies.map((word) => word.id),
        )
        .sort(),
    ).toEqual([alpha.id, shared.id].sort());
    expect(
      (await repository.findByLearningDate(userA.id)).flatMap(
        (item: { vocabularies: Vocabulary[] }) => item.vocabularies,
      ),
    ).toHaveLength(3);
    expect(
      await repository.findByLearningDate(userA.id, 'missing-tab'),
    ).toEqual([]);
  });
});

describe('Image-guess vocabulary eligibility (SQLite)', () => {
  let db: DataSource;
  let repository: VocabularyRepository;
  let owner: User;
  let other: User;
  let mixedTab: VocabularyTab;
  let noImagesTab: VocabularyTab;
  let foreignTab: VocabularyTab;
  let illustrated: Vocabulary;
  let outsideTab: Vocabulary;
  let withoutImages: Vocabulary[];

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
    owner = await users.save(users.create({ fullName: 'Image practice learner' }));
    other = await users.save(users.create({ fullName: 'Other image learner' }));
    const words = db.getRepository(Vocabulary);
    const saveWord = (userId: string, word: string, image: string | undefined, date: string) =>
      words.save(words.create({
        userId,
        word,
        meaning: word + ' meaning',
        pronunciation: '/test/',
        image,
        createdAt: new Date(date),
      }));

    withoutImages = [];
    for (const [index, image] of [undefined, '', '   ', ' \t\r\n '].entries()) {
      withoutImages.push(await saveWord(
        owner.id, 'no-image-' + index, image, '2026-11-01T08:00:00.000Z',
      ));
    }
    illustrated = await saveWord(
      owner.id, 'illustrated', '/uploads/illustrated.png', '2026-11-02T08:00:00.000Z',
    );
    outsideTab = await saveWord(
      owner.id, 'outside-tab', '/uploads/outside.png', '2026-11-03T08:00:00.000Z',
    );
    const foreignWord = await saveWord(
      other.id, 'foreign-image', '/uploads/foreign.png', '2026-11-01T08:00:00.000Z',
    );
    const tabs = db.getRepository(VocabularyTab);
    mixedTab = await tabs.save(tabs.create({
      userId: owner.id, name: 'Mixed image tab',
      vocabularies: [...withoutImages, illustrated, foreignWord],
    }));
    noImagesTab = await tabs.save(tabs.create({
      userId: owner.id, name: 'No owned images',
      vocabularies: [...withoutImages, foreignWord],
    }));
    foreignTab = await tabs.save(tabs.create({
      userId: other.id, name: 'Foreign tab', vocabularies: [illustrated, foreignWord],
    }));
  });

  afterAll(async () => {
    if (db?.isInitialized) await db.destroy();
  });

  it('excludes null, empty and whitespace images before applying the question limit', async () => {
    const results = await repository.findForPractice(
      owner.id, 1, mixedTab.id, PracticeType.IMAGE_GUESS,
    );
    expect(results.map(word => word.id)).toEqual([illustrated.id]);
    expect((await repository.findForPractice(
      owner.id, 50, mixedTab.id, PracticeType.IMAGE_GUESS,
    )).map(word => word.id)).toEqual([illustrated.id]);
  });

  it('keeps vocabulary without images available in other practice modes', async () => {
    const expectedIds = [...withoutImages, illustrated].map(word => word.id).sort();
    expect((await repository.findForPractice(owner.id, 50, mixedTab.id))
      .map(word => word.id).sort()).toEqual(expectedIds);
    expect((await repository.findForPractice(
      owner.id, 50, mixedTab.id, PracticeType.FLASHCARD,
    )).map(word => word.id).sort()).toEqual(expectedIds);
  });

  it('never borrows images from another tab or learner', async () => {
    expect(await repository.findForPractice(
      owner.id, 10, noImagesTab.id, PracticeType.IMAGE_GUESS,
    )).toEqual([]);
    expect(await repository.findForPractice(
      owner.id, 10, foreignTab.id, PracticeType.IMAGE_GUESS,
    )).toEqual([]);
    expect(await repository.findForPractice(
      owner.id, 10, 'missing-tab', PracticeType.IMAGE_GUESS,
    )).toEqual([]);
    expect(await repository.findForPractice(
      other.id, 10, mixedTab.id, PracticeType.IMAGE_GUESS,
    )).toEqual([]);
    expect((await repository.findForPractice(
      owner.id, 10, undefined, PracticeType.IMAGE_GUESS,
    )).map(word => word.id).sort()).toEqual([illustrated.id, outsideTab.id].sort());
  });

  it('only groups eligible images for the selected tab in date-based image practice', async () => {
    const groups = await repository.findByLearningDate(
      owner.id, mixedTab.id, PracticeType.IMAGE_GUESS,
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].date).toBe('2026-11-02');
    expect(groups[0].count).toBe(1);
    expect(groups[0].vocabularies.map((word: Vocabulary) => word.id))
      .toEqual([illustrated.id]);
    expect(await repository.findByLearningDate(
      owner.id, noImagesTab.id, PracticeType.IMAGE_GUESS,
    )).toEqual([]);
    expect(await repository.findByLearningDate(
      owner.id, foreignTab.id, PracticeType.IMAGE_GUESS,
    )).toEqual([]);
  });
});
