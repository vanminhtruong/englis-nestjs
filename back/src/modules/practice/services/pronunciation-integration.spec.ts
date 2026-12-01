import { join } from 'path';
import { DataSource } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { User } from '../../../entities/user.entity';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { History, HistoryAction } from '../../../entities/history.entity';
import { PracticeHistory, PracticeType } from '../../../entities/practice-history.entity';
import { PracticeService } from './practice.service';
import { HistoryRepository } from '../../history/repositories/history.repository';
import { LearningProgressRepository } from '../../learning-progress/repositories/learning-progress.repository';
import { randomUUID } from 'crypto';

describe('Pronunciation integration', () => {
  let db: DataSource;
  beforeAll(async () => {
    db = await new DataSource({ type: 'better-sqlite3', database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')], synchronize: true }).initialize();
  });
  afterAll(async () => { if (db?.isInitialized) await db.destroy(); });

  it('persists authoritative scores, prevents duplicate attempts, and includes speaking in history and progress', async () => {
    const users = db.getRepository(User);
    const owner = await users.save(users.create({ fullName: 'Test learner' }));
    const other = await users.save(users.create({ fullName: 'Other learner' }));
    const words = db.getRepository(Vocabulary);
    const word = await words.save(words.create({ userId: owner.id, word: 'Hello', meaning: 'Greeting', pronunciation: '/test/' }));
    const gateway = { emitPracticeSubmitted: jest.fn(), emitHistoryCreated: jest.fn() };
    const mastery = { updateMastery: jest.fn() };
    const service = new PracticeService({} as any, mastery as any, gateway as any, {} as any, db);
    const dto = { vocabularyId: word.id, practiceType: PracticeType.PRONUNCIATION, attemptId: randomUUID(),
      userAnswer: 'HELLO!', isCorrect: false, score: 999, timeSpent: 5, questionStartTime: Date.now() - 60000 };
    const first = await service.submitPractice(owner.id, dto);
    expect(first).toMatchObject({ isCorrect: true, score: 10 });
    await expect(service.submitPractice(owner.id, dto)).resolves.toMatchObject({ id: first.id });
    await expect(service.submitPractice(other.id, dto)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.submitPractice(other.id, { ...dto, attemptId: randomUUID() })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.submitPractice(owner.id, { ...dto, attemptId: randomUUID(), userAnswer: 'wrong', isCorrect: true })).resolves.toMatchObject({ isCorrect: false, score: 0 });
    expect(gateway.emitHistoryCreated).toHaveBeenCalledTimes(2);
    expect(mastery.updateMastery).not.toHaveBeenCalled();
    expect(await db.getRepository(PracticeHistory).countBy({ userId: owner.id })).toBe(2);
    const histories = db.getRepository(History);
    expect(await histories.findBy({ userId: owner.id, action: HistoryAction.PRACTICE_PRONUNCIATION })).toEqual(expect.arrayContaining([
      expect.objectContaining({ metadata: expect.objectContaining({ word: 'Hello', userAnswer: 'HELLO!', score: 10 }) })
    ]));
    // More recent unrelated activity must not hide pronunciation results.
    for (let i = 0; i < 8; i++) await histories.save(histories.create({ userId: owner.id, action: HistoryAction.VOCABULARY_CREATED, createdAt: new Date(Date.now() + 10000 + i) }));
    const historyRepo = new HistoryRepository(histories);
    const page = await historyRepo.findByUserPaginated(owner.id, 1, 1, { action: HistoryAction.PRACTICE_PRONUNCIATION });
    expect(page.total).toBe(2);
    expect(page.items).toHaveLength(1);
    const page2 = await historyRepo.findByUserPaginated(owner.id, 2, 1, { action: HistoryAction.PRACTICE_PRONUNCIATION });
    expect(page2.items[0].id).not.toBe(page.items[0].id);
    expect((await historyRepo.findByUserPaginated(other.id, 1, 6, { action: HistoryAction.PRACTICE_PRONUNCIATION })).total).toBe(0);
    const progress = new LearningProgressRepository(words, histories, users);
    expect(await progress.getPracticeStats(owner.id)).toMatchObject({ pronunciationCount: 2, pronunciationCorrect: 1, pronunciationWrong: 1, pronunciationAccuracy: 50, pronunciationScore: 10, pronunciationTimeSpent: 10 });
    expect(await progress.getTotalScore(owner.id)).toBe(10);
    expect(await progress.getAverageScore(owner.id)).toBe(5);
    expect(await progress.getTotalScore(other.id)).toBe(0);
  });
});
