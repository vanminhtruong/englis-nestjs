import type { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { validate } from 'class-validator';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DataSource } from 'typeorm';
import { Category } from '../../../entities/category.entity';
import { CategoryDateTopic } from '../../../entities/category-date-topic.entity';
import { History, HistoryAction } from '../../../entities/history.entity';
import { User } from '../../../entities/user.entity';
import { PartOfSpeech, Vocabulary } from '../../../entities/vocabulary.entity';
import { UserRepository } from '../../auth/repositories/user.repository';
import { VocabularyRepository } from '../../vocabulary/repositories/vocabulary.repository';
import { VocabularyCrudService } from '../../vocabulary/services/vocabulary-crud.service';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';
import { HistoryRepository } from '../repositories/history.repository';
import { DeleteVocabularyAuditDto } from '../dto/delete-vocabulary-audit.dto';
import { parseVocabularyAuditQuery } from '../vocabulary-audit';
import { HistoryService } from './history.service';

describe('Vocabulary audit (isolated SQLite)', () => {
  let db: DataSource, owner: User, other: User;
  let history: HistoryService, crud: VocabularyCrudService;

  beforeAll(async () => {
    db = await new DataSource({
      type: 'better-sqlite3', database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')],
      synchronize: true, logging: false,
    }).initialize();
    const users = new UserRepository(db.getRepository(User));
    const vocabulary = new VocabularyRepository(db.getRepository(Vocabulary), db.getRepository(Category),
      db.getRepository(CategoryDateTopic));
    history = new HistoryService(new HistoryRepository(db.getRepository(History)),
      { emitHistoryCreated: jest.fn(), emitToUser: jest.fn() } as unknown as VocabularyWebSocketGateway);
    crud = new VocabularyCrudService(vocabulary, history, users);
    [owner, other] = await db.getRepository(User).save([{ fullName: 'Learner A' }, { fullName: 'Learner B' }]);
  });

  afterAll(async () => { if (db?.isInitialized) await db.destroy(); });

  it('retains structured create/edit/delete details after foreign key removal, without media links', async () => {
    const word = await crud.create(owner.id, {
      word: 'Đi học', meaning: 'First meaning', pronunciation: 'x', partOfSpeech: PartOfSpeech.VERB,
      image: 'https://example.invalid/sample-a.png?private=synthetic',
    });
    await crud.update(word.id, owner.id, {
      word: 'Đi làm', meaning: 'Second meaning', note: 'New note', image: 'https://example.invalid/sample-b.png?private=synthetic',
    });
    await crud.delete(word.id, owner.id);
    const result = await history.findVocabularyAudit(owner.id, parseVocabularyAuditQuery({ search: 'DI HOC' }));
    expect(result.meta.total).toBe(2);
    const changed = result.data.find(row => row.action === HistoryAction.VOCABULARY_UPDATED)!;
    expect(changed).toMatchObject({ vocabularyId: word.id, word: 'Đi làm', meaning: 'Second meaning' });
    expect(changed.createdAt).toMatch(/T\d\d:\d\d:\d\d\.\d{3}Z$/);
    expect(changed.changes).toEqual(expect.arrayContaining([
      { field: 'word', before: 'Đi học', after: 'Đi làm' },
      { field: 'meaning', before: 'First meaning', after: 'Second meaning' },
      { field: 'note', before: null, after: 'New note' },
      { field: 'image', before: true, after: true, imagePreview: { before: { kind: 'unknown' }, after: { kind: 'unknown' } } },
    ]));
    const deleted = await history.findVocabularyAudit(owner.id, parseVocabularyAuditQuery({
      action: 'vocabulary_deleted', search: 'new note',
    }));
    expect(deleted.data[0]).toMatchObject({ vocabularyId: word.id, word: 'Đi làm', meaning: 'Second meaning' });
    expect(deleted.data[0].changes).toContainEqual({ field: 'note', before: 'New note', after: null });
    expect(JSON.stringify({ result, deleted })).not.toContain('https://example.invalid/');
    expect(await db.getRepository(Vocabulary).countBy({ id: word.id })).toBe(0);
  });

  it('preserves both privately archived images after public cleanup and does not expose them to other accounts', async () => {
    const base = mkdtempSync(join(tmpdir(), 'vocab-audit-images-'));
    const restoreCwd = jest.spyOn(process, 'cwd').mockReturnValue(base);
    try {
      const files = ['7e166a23-a382-4ec3-b205-dc9b8f313c52.png', '82c4ed7e-2e29-4646-8a2d-c635ec2b5718.png'];
      const red = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l1kAAAAASUVORK5CYII=', 'base64');
      const blue = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR42mNk+M/wHwAF/gL+Kw9jAAAAAElFTkSuQmCC', 'base64');
      mkdirSync(join(base, 'uploads'));
      writeFileSync(join(base, 'uploads', files[0]), red);
      writeFileSync(join(base, 'uploads', files[1]), blue);
      const word = await crud.create(owner.id, {
        word: 'Snapshot fixture', meaning: 'image dates', pronunciation: '', image: '/uploads/' + files[0],
      });
      await crud.update(word.id, owner.id, { image: '/uploads/' + files[1] });
      await crud.delete(word.id, owner.id);
      expect(existsSync(join(base, 'uploads', files[0]))).toBe(false);
      expect(existsSync(join(base, 'uploads', files[1]))).toBe(false);
      // Both originally different assets are preserved and deduplicated across three events.
      expect(readdirSync(join(base, 'database', 'vocabulary-audit-images'))).toHaveLength(2);
      const result = await history.findVocabularyAudit(owner.id, parseVocabularyAuditQuery({
        action: 'vocabulary_updated', search: 'Snapshot fixture',
      }));
      const row = result.data[0];
      expect(row.changes.find(change => change.field === 'image')).toMatchObject({
        imagePreview: {
          before: { kind: 'local', url: '/history/vocabulary-audit/' + row.id + '/image/before' },
          after: { kind: 'local', url: '/history/vocabulary-audit/' + row.id + '/image/after' },
        },
      });
      expect(await history.findVocabularyAuditImage(owner.id, row.id, 'before')).toEqual({ bytes: red, type: 'image/png' });
      expect(await history.findVocabularyAuditImage(owner.id, row.id, 'after')).toEqual({ bytes: blue, type: 'image/png' });
      expect(await history.findVocabularyAuditImage(other.id, row.id, 'before')).toBeUndefined();
      rmSync(join(base, 'uploads'), { recursive: true });
      expect((await history.findVocabularyAuditImage(owner.id, row.id, 'before'))?.bytes).toEqual(red);
      await expect(history.deleteVocabularyAuditSelection(other.id, [row.id])).resolves.toBe(0);
      expect((await history.findVocabularyAuditImage(owner.id, row.id, 'before'))?.bytes).toEqual(red);
      await expect(history.deleteVocabularyAuditSelection(owner.id, [row.id])).resolves.toBe(1);
      await expect(history.findVocabularyAuditImage(owner.id, row.id, 'before')).resolves.toBeUndefined();
      expect(readdirSync(join(base, 'database', 'vocabulary-audit-images'))).toHaveLength(2);
    } finally {
      restoreCwd.mockRestore();
      rmSync(base, { recursive: true, force: true });
    }
  });

  it('keeps account and action isolation with literal search, inclusive local days, pagination and legacy rows', async () => {
    const repo = db.getRepository(History);
    const add = (userId: string, createdAt: string, action: HistoryAction, metadata: History['metadata']) =>
      repo.save({ userId, createdAt: new Date(createdAt), action, metadata });
    const legacy = { word: '99% Hoa', translation: 'Legacy meaning' };
    const inDay = await add(owner.id, '2026-12-16T17:00:00Z', HistoryAction.VOCABULARY_DELETED, legacy);
    await add(owner.id, '2026-12-17T16:59:59.999Z', HistoryAction.VOCABULARY_CREATED, legacy);
    await add(owner.id, '2026-12-16T16:59:59.999Z', HistoryAction.VOCABULARY_DELETED, legacy);
    await add(owner.id, '2026-12-17T17:00:00Z', HistoryAction.VOCABULARY_UPDATED, legacy);
    await add(owner.id, '2026-12-17T12:00:00Z', HistoryAction.PRACTICE_TYPING, legacy);
    await add(owner.id, '2026-12-17T14:00:00Z', HistoryAction.VOCABULARY_CREATED, { word: '99x Hoa' });
    await add(other.id, '2026-12-17T08:00:00Z', HistoryAction.VOCABULARY_DELETED, { ...legacy, translation: 'Other private meaning' });
    const params = { from: '2026-12-17', to: '2026-12-17', tzOffsetMinutes: '420', limit: '1', search: '99%' };
    const first = await history.findVocabularyAudit(owner.id, parseVocabularyAuditQuery(params));
    const second = await history.findVocabularyAudit(owner.id, parseVocabularyAuditQuery({ ...params, page: '2' }));
    expect(first.meta).toEqual({ page: 1, limit: 1, total: 2, pageCount: 2 });
    expect(first.data[0].action).toBe(HistoryAction.VOCABULARY_CREATED);
    expect(second.data[0]).toMatchObject({
      id: inDay.id, word: '99% Hoa', meaning: 'Legacy meaning', vocabularyId: null, changes: [],
    });
    const filtered = await history.findVocabularyAudit(owner.id, parseVocabularyAuditQuery({
      ...params, action: 'vocabulary_deleted',
    }));
    expect(filtered.data.map(row => row.id)).toEqual([inDay.id]);
    expect(JSON.stringify({ first, second, filtered })).not.toContain('Other private meaning');
  });

  it('rejects wrong dates, actions, ranges and paging before querying', () => {
    for (const input of [
      { from: '2026-02-30' }, { from: '2026-02-03', to: '2026-02-02' },
      { action: 'practice_typing' }, { tzOffsetMinutes: '870' }, { limit: '1000' }, { page: ['1', '2'] },
    ]) expect(() => parseVocabularyAuditQuery(input)).toThrow();
  });

  it('validate selection input without treating malformed data as clear-all', async () => {
    const id = randomUUID();
    const dto = (ids: unknown) => Object.assign(new DeleteVocabularyAuditDto(), { ids });
    for (const invalid of [undefined, null, '', [], [id, 'unknown'], Array.from({ length: 5001 }, () => id)]) {
      expect(await validate(dto(invalid))).not.toHaveLength(0);
    }
    expect(await validate(dto([id, id]))).toHaveLength(0);
  });

  it('deletes exactly the selected owner audit rows, including rollback across SQLite chunks', async () => {
    const acting = await db.getRepository(User).save({ fullName: 'Audit deletion actor' });
    const word = await crud.create(acting.id, { word: 'Keep actual word', meaning: 'not an audit row', pronunciation: '' });
    const repo = db.getRepository(History);
    const created = await repo.findOneByOrFail({ userId: acting.id, action: HistoryAction.VOCABULARY_CREATED });
    const [updated, deleted, practice, foreign] = await repo.save([
      { userId: acting.id, action: HistoryAction.VOCABULARY_UPDATED },
      { userId: acting.id, action: HistoryAction.VOCABULARY_DELETED },
      { userId: acting.id, action: HistoryAction.PRACTICE_TYPING },
      { userId: other.id, action: HistoryAction.VOCABULARY_CREATED },
    ]);
    const ids = [created.id, practice.id, foreign.id, ...Array.from({ length: 401 }, () => randomUUID()),
      updated.id, created.id.toUpperCase()];
    await db.query(`CREATE TEMP TRIGGER reject_audit_delete BEFORE DELETE ON histories
      WHEN OLD.id = '${updated.id}' BEGIN SELECT RAISE(ABORT,'synthetic-audit-delete-rollback'); END`);
    try {
      await expect(history.deleteVocabularyAuditSelection(acting.id, ids)).rejects.toThrow('synthetic-audit-delete-rollback');
      expect(await repo.findOneBy({ id: created.id })).not.toBeNull();
      expect(await repo.findOneBy({ id: updated.id })).not.toBeNull();
    } finally { await db.query('DROP TRIGGER reject_audit_delete'); }

    await expect(history.deleteVocabularyAuditSelection(acting.id, ids)).resolves.toBe(2);
    await expect(history.deleteVocabularyAuditSelection(acting.id, ids)).resolves.toBe(0);
    await expect(history.deleteVocabularyAuditSelection(acting.id, [])).resolves.toBe(0);
    expect(await repo.findOneBy({ id: deleted.id })).not.toBeNull();

    await expect(history.deleteAllVocabularyAudit(acting.id)).resolves.toBe(1);
    await expect(history.deleteAllVocabularyAudit(acting.id)).resolves.toBe(0);
    expect(await repo.findOneBy({ id: practice.id })).not.toBeNull();
    expect(await repo.findOneBy({ id: foreign.id })).not.toBeNull();
    expect(await db.getRepository(Vocabulary).findOneBy({ id: word.id })).not.toBeNull();
  });

  it('routes history update/delete events only to the authenticated owner sockets', async () => {
    const gateway = new VocabularyWebSocketGateway({
      verify: (token: string) => ({ sub: token }),
    } as unknown as JwtService);
    const sockets: Record<string, jest.Mock> = { socketA: jest.fn(), socketB: jest.fn() };
    const emit = jest.fn();
    gateway.server = { emit, to: (id: string) => ({ emit: sockets[id] }) } as unknown as Server;
    const socket = (id: string, user: string) =>
      ({ id, handshake: { auth: { token: user } }, disconnect: jest.fn() }) as unknown as Socket;
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      await gateway.handleConnection(socket('socketA', owner.id));
      await gateway.handleConnection(socket('socketB', other.id));
      emit.mockClear();
      gateway.emitHistoryCreated({ id: 'synthetic-history-id', userId: owner.id, metadata: { word: 'synthetic' } });
      gateway.emitHistoryDeleted('synthetic-history-id', owner.id);
      expect(sockets.socketA.mock.calls.map(call => call[0])).toEqual(['history:created', 'history:deleted']);
      expect(sockets.socketB).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
});
