import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { History, HistoryAction } from '../../../entities/history.entity';
import { PracticeHistory, PracticeType } from '../../../entities/practice-history.entity';
import { Category } from '../../../entities/category.entity';
import { CategoryDateTopic } from '../../../entities/category-date-topic.entity';
import { VocabularyTab } from '../../../entities/vocabulary-tab.entity';
import { User } from '../../../entities/user.entity';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { VocabularyRepository } from '../../vocabulary/repositories/vocabulary.repository';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';
import { PracticeQuizService } from './practice-quiz.service';

describe('Multiple choice practice (in-memory SQLite)', () => {
  let db: DataSource;
  let service: PracticeQuizService;
  let owner: User;
  let other: User;
  let words: Vocabulary[];
  let outsider: Vocabulary;
  const dueDate = new Date('2027-01-08T02:00:00Z');
  const emitPracticeSubmitted = jest.fn();
  const emitHistoryCreated = jest.fn();

  beforeAll(async () => {
    db = await new DataSource({
      type: 'better-sqlite3', database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')],
      synchronize: true,
      logging: false,
    }).initialize();
    service = new PracticeQuizService(db, {
      emitPracticeSubmitted, emitHistoryCreated,
    } as unknown as VocabularyWebSocketGateway, new VocabularyRepository(
      db.getRepository(Vocabulary), db.getRepository(Category), db.getRepository(CategoryDateTopic),
    ));
    [owner, other] = await db.getRepository(User).save([{ fullName: 'Quiz A' }, { fullName: 'Quiz B' }]);
    words = await db.getRepository(Vocabulary).save([
      ['apple', 'fruit'], ['read', 'read a book'], ['wake', 'get up'],
      ['run', 'move quickly'], ['apple', 'another sense'], ['tangerine', ' Fruit '],
    ].map(([word, meaning]) => ({
      userId: owner.id, word, meaning, pronunciation: '', nextReviewAt: dueDate,
    })));
    outsider = await db.getRepository(Vocabulary).save({
      userId: other.id, word: 'private', meaning: 'Other account data', pronunciation: '',
    });
  });

  afterAll(async () => { if (db?.isInitialized) await db.destroy(); });

  it('returns four distinct options without exposing the answer, aliases or private account data', async () => {
    const { questions } = await service.start(owner.id, { vocabularyIds: [words[0].id] });
    const [question] = questions;
    expect(Object.keys(question).sort()).toEqual(['options', 'prompt', 'vocabularyId']);
    expect(question.options).toHaveLength(4);
    const texts = question.options.map(item => item.text);
    expect(new Set(texts.map(text => text.trim().toLowerCase())).size).toBe(4);
    expect(texts).toContain('fruit');
    expect(texts).not.toContain('another sense');
    expect(texts).not.toContain(outsider.meaning);
  });

  it('honors practice tabs and all without letting a different owner reuse a tab', async () => {
    const tabs = db.getRepository(VocabularyTab);
    const tab = await tabs.save({ userId: owner.id, name: 'Quiz tab', vocabularies: [words[1], words[2]] });
    const result = await service.start(owner.id, { limit: 'all', tabId: tab.id });
    expect(result.questions.map(question => question.vocabularyId).sort()).toEqual([words[1].id, words[2].id].sort());
    await expect(service.start(other.id, { limit: 'all', tabId: tab.id })).rejects.toMatchObject({
      response: { code: 'QUIZ_NO_ELIGIBLE_QUESTIONS' },
    });
  });

  it('rejects cross-account words/sessions, and requires four distinct meanings', async () => {
    await expect(service.start(owner.id, { vocabularyIds: [outsider.id] })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.start(other.id, { vocabularyIds: [outsider.id] })).rejects.toMatchObject({
      response: { code: 'QUIZ_NOT_ENOUGH_OPTIONS' },
    });
    const { sessionId, questions } = await service.start(owner.id, { vocabularyIds: [words[1].id] });
    await expect(service.answer(other.id, sessionId, {
      vocabularyId: words[1].id, optionId: questions[0].options[0].id,
    })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects options forged or taken from another question, rejects skipping and rechecks ownership', async () => {
    const { sessionId, questions } = await service.start(owner.id, { vocabularyIds: [words[1].id, words[2].id] });
    const [first, second] = questions;
    for (const optionId of [randomUUID(), second.options[0].id]) {
      await expect(service.answer(owner.id, sessionId, { vocabularyId: first.vocabularyId, optionId }))
        .rejects.toBeInstanceOf(BadRequestException);
    }
    await expect(service.answer(owner.id, sessionId, { vocabularyId: second.vocabularyId, optionId: second.options[0].id }))
      .rejects.toBeInstanceOf(ConflictException);
    expect(await db.getRepository(PracticeHistory).countBy({ userId: owner.id, vocabularyId: first.vocabularyId })).toBe(0);
    const removed = await db.getRepository(Vocabulary).save({ userId: owner.id, word: 'temporary', meaning: 'temporary gloss', pronunciation: '' });
    const session = await service.start(owner.id, { vocabularyIds: [removed.id] });
    await db.getRepository(Vocabulary).delete(removed.id);
    await expect(service.answer(owner.id, session.sessionId, { vocabularyId: removed.id, optionId: session.questions[0].options[0].id }))
      .rejects.toBeInstanceOf(NotFoundException);
  });

  it('grades correctly, persists once on concurrent replay, and preserves the SRS dates', async () => {
    const { sessionId, questions: [question] } = await service.start(owner.id, { vocabularyIds: [words[0].id] });
    const correctChoice = question.options.find(item => item.text === words[0].meaning)!;
    const wrongChoice = question.options.find(item => item.id !== correctChoice.id)!;
    const submission = { vocabularyId: question.vocabularyId, optionId: correctChoice.id };
    const results = await Promise.all(Array.from({ length: 8 }, () => service.answer(owner.id, sessionId, submission)));
    expect(results.every(result => result.correct && result.correctOptionId === correctChoice.id)).toBe(true);
    await expect(service.answer(owner.id, sessionId, { ...submission, optionId: wrongChoice.id }))
      .rejects.toBeInstanceOf(ConflictException);
    const records = await db.getRepository(PracticeHistory).findBy({ vocabularyId: question.vocabularyId });
    const activity = await db.getRepository(History).findBy({ vocabularyId: question.vocabularyId });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ practiceType: PracticeType.MULTIPLE_CHOICE, isCorrect: true, score: 10 });
    expect(activity).toHaveLength(1);
    expect(activity[0].action).toBe(HistoryAction.PRACTICE_MULTIPLE_CHOICE);
    expect(await db.getRepository(Vocabulary).findOneByOrFail({ id: question.vocabularyId }))
      .toMatchObject({ correctCount: 1, incorrectCount: 0, nextReviewAt: dueDate, lastReviewedAt: null });
    expect(emitPracticeSubmitted).toHaveBeenCalledTimes(1);
    expect(emitHistoryCreated).toHaveBeenCalledTimes(1);
  });

  it('changes both orders on every completed replay, including two-question scopes', async () => {
    const selected = [words[1], words[2]];
    const meanings = new Map(selected.map(word => [word.id, word.meaning]));
    const vocabularyIds = selected.map(word => word.id);
    let previous = await service.start(owner.id, { vocabularyIds });
    for (let retry = 0; retry < 6; retry++) {
      for (const question of previous.questions) {
        const chosen = question.options.find(option => option.text === meanings.get(question.vocabularyId))!;
        await expect(service.answer(owner.id, previous.sessionId, {
          vocabularyId: question.vocabularyId, optionId: chosen.id,
        })).resolves.toMatchObject({ correct: true });
      }
      const next = await service.start(owner.id, { vocabularyIds, previousSessionId: previous.sessionId });
      expect(next.questions.map(question => question.vocabularyId))
        .toEqual(previous.questions.map(question => question.vocabularyId).reverse());
      for (const question of next.questions) {
        const meaning = meanings.get(question.vocabularyId);
        const old = previous.questions.find(item => item.vocabularyId === question.vocabularyId)!;
        expect(question.options.findIndex(option => option.text === meaning))
          .not.toBe(old.options.findIndex(option => option.text === meaning));
        expect(question.options.map(option => option.text)).not.toEqual(old.options.map(option => option.text));
        expect(Object.keys(question).sort()).toEqual(['options', 'prompt', 'vocabularyId']);
      }
      previous = next;
    }
  });

  it('also changes visible choices for a one-question retry without prior grading', async () => {
    const vocabularyIds = [words[2].id];
    let previous = await service.start(owner.id, { vocabularyIds });
    for (let retry = 0; retry < 10; retry++) {
      // No explicit previousSessionId: compare the latest owned session.
      const next = await service.start(owner.id, { vocabularyIds });
      expect(next.questions[0].vocabularyId).toBe(previous.questions[0].vocabularyId);
      expect(next.questions[0].options.map(option => option.text))
        .not.toEqual(previous.questions[0].options.map(option => option.text));
      previous = next;
    }
  });

  it('records an incorrect choice and reveals the actually correct answer', async () => {
    const { sessionId, questions: [question] } = await service.start(owner.id, { vocabularyIds: [words[3].id] });
    const correctChoice = question.options.find(item => item.text === words[3].meaning)!;
    const wrongChoice = question.options.find(item => item.id !== correctChoice.id)!;
    await expect(service.answer(owner.id, sessionId, { vocabularyId: question.vocabularyId, optionId: wrongChoice.id }))
      .resolves.toEqual({ correct: false, correctOptionId: correctChoice.id });
    expect(await db.getRepository(PracticeHistory).findOneByOrFail({ vocabularyId: question.vocabularyId }))
      .toMatchObject({ isCorrect: false, score: 0, userAnswer: wrongChoice.text });
  });
});
