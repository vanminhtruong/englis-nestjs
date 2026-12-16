import { join } from 'path';
import { DataSource } from 'typeorm';
import { Category } from '../../../entities/category.entity';
import { CategoryDateTopic } from '../../../entities/category-date-topic.entity';
import { History, HistoryAction } from '../../../entities/history.entity';
import { User } from '../../../entities/user.entity';
import { PartOfSpeech, Vocabulary } from '../../../entities/vocabulary.entity';
import { AddCaseInsensitiveEmailLookup1797200000000 } from '../../../migrations/1797200000000-AddCaseInsensitiveEmailLookup';
import { UserRepository } from '../../auth/repositories/user.repository';
import { HistoryRepository } from '../../history/repositories/history.repository';
import { HistoryService } from '../../history/services/history.service';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';
import { VocabularyRepository } from '../repositories/vocabulary.repository';
import { VocabularyCrudService } from './vocabulary-crud.service';

describe('SQLite vocabulary write throughput and integrity', () => {
  let db: DataSource, users: UserRepository, repository: VocabularyRepository;
  let crud: VocabularyCrudService, history: HistoryService;
  const notify = jest.fn();
  const word = (value: string) => ({
    word: value, pronunciation: 'synthetic',
    meaning: 'test meaning', partOfSpeech: PartOfSpeech.NOUN,
  });

  beforeAll(async () => {
    db = new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')],
      synchronize: true,
      logging: false,
    });
    await db.initialize();
    users = new UserRepository(db.getRepository(User));
    repository = new VocabularyRepository(db.getRepository(Vocabulary), db.getRepository(Category), db.getRepository(CategoryDateTopic));
    history = new HistoryService(
      new HistoryRepository(db.getRepository(History)),
      { emitHistoryCreated: notify } as unknown as VocabularyWebSocketGateway,
    );
    crud = new VocabularyCrudService(repository, history, users);
  });
  afterAll(async () => { await db?.destroy(); });

  it('commits concurrent writes across users together with word counts and exactly one event per change', async () => {
    const owners = await Promise.all([
      users.create({ email: 'test-a@example.invalid', fullName: 'A' }),
      users.create({ email: 'test-b@example.invalid', fullName: 'B' }),
    ]);
    const batch = Array.from({ length: 48 }, (_, i) => ({ id: owners[i % 2].id, index: i }));
    const jobs = batch.map(x => crud.create(x.id, word('Test word ' + x.index)));
    const writes = await Promise.all(jobs);
    for (const owner of owners) expect((await users.findById(owner.id))?.totalWords).toBe(24);
    await Promise.all(writes.map((row, i) => crud.update(row.id, batch[i].id, { note: 'edited-' + i })));
    const target = writes[0];
    await Promise.all([crud.delete(target.id, owners[0].id), crud.delete(target.id, owners[0].id)]);
    expect((await users.findById(owners[0].id))?.totalWords).toBe(23);
    expect((await users.findById(owners[1].id))?.totalWords).toBe(24);
    expect(await db.getRepository(History).countBy({ action: HistoryAction.VOCABULARY_CREATED })).toBe(48);
    expect(await db.getRepository(History).countBy({ action: HistoryAction.VOCABULARY_UPDATED })).toBe(48);
    expect(await db.getRepository(History).countBy({ action: HistoryAction.VOCABULARY_DELETED })).toBe(1);
    expect(notify).toHaveBeenCalledTimes(97);
  });

  it('rolls back vocabulary and counters if history fails, emitting no hypothetical event', async () => {
    const owner = await users.create({ email: 'test-rollback@example.invalid', fullName: 'Rollback' });
    const independent = await users.create({ email: 'test-independent@example.invalid', fullName: 'Independent' });
    const events = notify.mock.calls.length;
    const reject = jest.spyOn(history, 'recordInTransaction').mockRejectedValueOnce(new Error('synthetic failure'));
    try {
      const [failed, saved, account] = await Promise.allSettled([
        crud.create(owner.id, word('must roll back')),
        crud.create(independent.id, word('independent operation')),
        users.create({ email: 'test-registration@example.invalid', fullName: 'Concurrent registration' }),
      ]);
      expect(failed).toMatchObject({ status: 'rejected', reason: new Error('synthetic failure') });
      expect(saved).toMatchObject({ status: 'fulfilled', value: { userId: independent.id } });
      expect(account).toMatchObject({ status: 'fulfilled', value: { email: 'test-registration@example.invalid' } });
    } finally { reject.mockRestore(); }
    expect((await users.findById(owner.id))?.totalWords).toBe(0);
    expect(await db.getRepository(Vocabulary).countBy({ userId: owner.id })).toBe(0);
    expect((await users.findById(independent.id))?.totalWords).toBe(1);
    expect(await db.getRepository(Vocabulary).countBy({ userId: independent.id })).toBe(1);
    expect(await users.findByEmail('test-registration@example.invalid')).not.toBeNull();
    expect(notify).toHaveBeenCalledTimes(events + 1);
    await expect(crud.create(owner.id, word('queue continues'))).resolves.toMatchObject({ userId: owner.id });
  });

  it('creates only one entry when same-identity inserts and renames collide', async () => {
    const owner = await users.create({ email: 'test-duplicate-race@example.invalid', fullName: 'Race' });
    const pair = await Promise.allSettled([
      crud.create(owner.id, word('race-source')),
      crud.create(owner.id, word(' ＲＡＣＥ-ＳＯＵＲＣＥ ')),
    ]);
    expect(pair.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect(pair.find(item => item.status === 'rejected')).toMatchObject({ reason: { status: 409 } });
    const left = await crud.create(owner.id, word('left side'));
    const right = await crud.create(owner.id, word('right side'));
    const renames = await Promise.allSettled([
      crud.update(left.id, owner.id, { word: 'same destination' }),
      crud.update(right.id, owner.id, { word: ' SAME  DESTINATION ' }),
    ]);
    expect(renames.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect(renames.find(item => item.status === 'rejected')).toMatchObject({ reason: { status: 409 } });
    expect(await repository.checkDuplicate(owner.id, word('same destination'))).toMatchObject({ total: 1 });
  });

  it('preserves Unicode normalization and isolates duplicate checks by account', async () => {
    const owner = await users.create({ email: 'test-unicode@example.invalid', fullName: 'Unicode' });
    const other = await users.create({ email: 'test-other@example.invalid', fullName: 'Other' });
    const value = 'Ｃａｆｅ\u0301\u00a0  ＴＥＡ';
    await crud.create(owner.id, word(value));
    expect(await repository.checkDuplicate(owner.id, word('café tea'))).toMatchObject({ duplicate: true, total: 1 });
    expect(await repository.checkDuplicate(other.id, word('café tea'))).toMatchObject({ duplicate: false, total: 0 });
  });

  it('indexes case-insensitive lookup without rewriting old email data', async () => {
    const row = await db.getRepository(User).save({ email: 'LEGACY@Example.Invalid', fullName: 'Legacy' });
    const runner = db.createQueryRunner();
    const migration = new AddCaseInsensitiveEmailLookup1797200000000();
    try {
      await migration.up(runner);
      await migration.up(runner);
      expect((await users.findByEmail('legacy@example.invalid'))?.id).toBe(row.id);
      expect((await users.findById(row.id))?.email).toBe('LEGACY@Example.Invalid');
      const plan = await runner.query('EXPLAIN QUERY PLAN SELECT id FROM users WHERE LOWER(email) = ?', ['legacy@example.invalid']);
      expect(JSON.stringify(plan)).toContain('IDX_users_email_lookup_ci');
    } finally { await runner.release(); }
  });
});
