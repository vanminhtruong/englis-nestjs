import {
  BadRequestException, ConflictException, Injectable, Logger, NotFoundException, UnprocessableEntityException,
} from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { runSqliteWrite } from '../../../common/sqlite-writer';
import { History, HistoryAction } from '../../../entities/history.entity';
import { PracticeHistory, PracticeType } from '../../../entities/practice-history.entity';
import { Vocabulary } from '../../../entities/vocabulary.entity';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';
import { AnswerPracticeQuizDto, StartPracticeQuizDto } from '../dto/practice-quiz.dto';
import { VocabularyRepository } from '../../vocabulary/repositories/vocabulary.repository';

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS_PER_USER = 8;
const MAX_SESSIONS = 1000;
type Word = Pick<Vocabulary, 'id' | 'word' | 'meaning'>;
type Choice = { id: string; text: string };
type Graded = { correct: boolean; correctOptionId: string };
type Question = {
  vocabularyId: string;
  prompt: string;
  options: Choice[];
  correctOptionId: string;
  attemptId: string;
  submission?: { choiceId: string; result: Promise<Graded> };
};
type Session = { userId: string; createdAt: number; questionStartedAt: number; activeIndex: number; questions: Question[] };

function textKey(text: string): string {
  return text.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
}

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

@Injectable()
export class PracticeQuizService {
  private readonly logger = new Logger(PracticeQuizService.name);
  private readonly sessions = new Map<string, Session>();

  constructor(
    private readonly dataSource: DataSource,
    private readonly websocketGateway: VocabularyWebSocketGateway,
    private readonly vocabularyRepository: VocabularyRepository,
  ) {}

  async start(userId: string, dto: StartPracticeQuizDto) {
    const { limit, tabId, date, previousFirstId } = dto;
    if (dto.vocabularyIds && [limit, tabId, date, previousFirstId].some(value => value !== undefined)) {
      throw new BadRequestException('Use either explicit vocabulary IDs or one practice scope');
    }
    if (!dto.vocabularyIds && limit !== 'all' &&
        (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit < 1)) {
      throw new BadRequestException('Practice limit must be a positive integer or all');
    }
    const vocabularyIds = dto.vocabularyIds ?? (await this.vocabularyRepository.findForPractice(
      userId, limit, tabId, PracticeType.MULTIPLE_CHOICE, date, previousFirstId,
    )).map(row => row.id);
    const words: Word[] = await this.dataSource.getRepository(Vocabulary).find({
      where: { userId },
      select: { id: true, word: true, meaning: true },
    });
    const owned = new Map(words.map(word => [word.id, word]));
    if (vocabularyIds.some(id => !owned.has(id))) throw new NotFoundException('Vocabulary not found');

    const choices = new Map<string, string>();
    const meaningsByPrompt = new Map<string, Set<string>>();
    for (const row of words) {
      const meaning = textKey(row.meaning);
      const prompt = textKey(row.word);
      if (!prompt || !meaning) continue;
      if (!choices.has(meaning)) choices.set(meaning, row.meaning.trim());
      const seen = meaningsByPrompt.get(prompt) ?? new Set<string>();
      seen.add(meaning);
      meaningsByPrompt.set(prompt, seen);
    }

    const candidates = vocabularyIds.map(id => owned.get(id)!)
      .filter(row => textKey(row.word) && textKey(row.meaning));
    if (!candidates.length) {
      throw new UnprocessableEntityException({ code: 'QUIZ_NO_ELIGIBLE_QUESTIONS', message: 'No selected words have a meaning' });
    }

    const now = Date.now();
    for (const [id, session] of this.sessions) {
      if (now - session.createdAt >= SESSION_TTL_MS) this.sessions.delete(id);
    }
    const userSessions = [...this.sessions].filter(([, session]) => session.userId === userId);
    const requestedPrevious = dto.previousSessionId ? this.sessions.get(dto.previousSessionId) : undefined;
    const previous = requestedPrevious?.userId === userId
      ? requestedPrevious
      : userSessions[userSessions.length - 1]?.[1];
    const previousByWord = new Map(previous?.questions.map((question, index) => [question.vocabularyId, {
      question, wasGraded: index < previous.activeIndex,
    }]));

    const pool = shuffle([...choices]);
    const questions: Question[] = [];
    for (const row of candidates) {
      const possibleCorrect = meaningsByPrompt.get(textKey(row.word))!;
      if (pool.length - possibleCorrect.size < 3) continue;
      const distractors: Choice[] = [];
      const start = randomInt(pool.length);
      for (let i = 0; i < pool.length && distractors.length < 3; i++) {
        const [key, text] = pool[(start + i) % pool.length];
        if (!possibleCorrect.has(key)) distractors.push({ id: randomUUID(), text });
      }
      const correctChoice = { id: randomUUID(), text: row.meaning.trim() };
      const options = shuffle([correctChoice, ...distractors]);
      const prior = previousByWord.get(row.id);
      if (prior?.wasGraded) {
        // Exclude the previous correct position only if its answer was already revealed.
        const oldPosition = prior.question.options.findIndex(option => option.id === prior.question.correctOptionId);
        if (options[oldPosition]?.id === correctChoice.id) {
          const otherPositions = options.map((_, index) => index).filter(index => index !== oldPosition);
          const next = otherPositions[randomInt(otherPositions.length)];
          [options[oldPosition], options[next]] = [options[next], options[oldPosition]];
        }
      } else if (prior && options.every((option, index) =>
        textKey(option.text) === textKey(prior.question.options[index].text))) {
        // On an unfinished quiz, just reroll its visible order without exposing answer position.
        const swap = 1 + randomInt(options.length - 1);
        [options[0], options[swap]] = [options[swap], options[0]];
      }
      questions.push({
        vocabularyId: row.id,
        prompt: row.word.trim(),
        options,
        correctOptionId: correctChoice.id,
        attemptId: randomUUID(),
      });
    }
    if (!questions.length) {
      throw new UnprocessableEntityException({ code: 'QUIZ_NOT_ENOUGH_OPTIONS', message: 'Quiz requires four distinct meanings' });
    }

    const previousFirst = previous?.questions[0]?.vocabularyId ?? previousFirstId;
    if (questions.length > 1 && questions[0].vocabularyId === previousFirst) {
      const swap = 1 + randomInt(questions.length - 1);
      [questions[0], questions[swap]] = [questions[swap], questions[0]];
    }

    if (userSessions.length >= MAX_SESSIONS_PER_USER) this.sessions.delete(userSessions[0][0]);
    if (this.sessions.size >= MAX_SESSIONS) {
      const oldest = this.sessions.keys().next();
      if (!oldest.done) this.sessions.delete(oldest.value);
    }
    const sessionId = randomUUID();
    this.sessions.set(sessionId, { userId, createdAt: now, questionStartedAt: now, activeIndex: 0, questions });
    return {
      sessionId,
      questions: questions.map(({ vocabularyId, prompt, options }) => ({ vocabularyId, prompt, options })),
    };
  }

  async answer(userId: string, sessionId: string, dto: AnswerPracticeQuizDto): Promise<Graded> {
    const session = this.sessions.get(sessionId);
    if (!session || session.userId !== userId || Date.now() - session.createdAt >= SESSION_TTL_MS) {
      throw new NotFoundException('Quiz session not found or expired');
    }
    const question = session.questions.find(item => item.vocabularyId === dto.vocabularyId);
    const choice = question?.options.find(option => option.id === dto.optionId);
    if (!question || !choice) throw new BadRequestException('Invalid quiz answer');
    if (question.submission) {
      if (question.submission.choiceId !== choice.id) throw new ConflictException('Quiz question was already answered');
      return question.submission.result;
    }
    if (session.questions[session.activeIndex] !== question) {
      throw new ConflictException('Answer the current quiz question first');
    }

    const grade = { correct: choice.id === question.correctOptionId, correctOptionId: question.correctOptionId };
    const timeSpent = Math.max(0, Math.floor((Date.now() - session.questionStartedAt) / 1000));
    const result = this.saveAnswer(userId, question, grade, choice, timeSpent)
      .then(({ practice, activity }) => {
        session.activeIndex++;
        session.questionStartedAt = Date.now();
        try {
          this.websocketGateway.emitPracticeSubmitted(practice);
          this.websocketGateway.emitHistoryCreated(activity);
        } catch {
          this.logger.warn('Could not broadcast a committed quiz answer');
        }
        return grade;
      })
      .catch(error => {
        // Allow a successful retry after a rolled-back write, but not after commit.
        if (session.questions[session.activeIndex] === question) question.submission = undefined;
        throw error;
      });
    question.submission = { choiceId: choice.id, result };
    return result;
  }

  private saveAnswer(userId: string, question: Question, grade: Graded, choice: Choice, timeSpent: number) {
    return runSqliteWrite(this.dataSource, () => this.dataSource.transaction(async manager => {
      const vocabularyId = question.vocabularyId;
      const vocabulary = await manager.findOneBy(Vocabulary, { id: vocabularyId, userId });
      if (!vocabulary) throw new NotFoundException('Vocabulary not found');
      const isCorrect = grade.correct;
      const score = isCorrect ? 10 : 0;
      const practiceType = PracticeType.MULTIPLE_CHOICE;
      const userAnswer = choice.text;
      const practice = await manager.save(PracticeHistory, {
        id: question.attemptId, userId, vocabularyId, practiceType, isCorrect, userAnswer, timeSpent, score,
      });
      // Count mastery evidence without moving official review dates.
      await manager.increment(Vocabulary, { id: vocabularyId, userId }, isCorrect ? 'correctCount' : 'incorrectCount', 1);
      const activity = await manager.save(History, {
        userId, vocabularyId,
        action: HistoryAction.PRACTICE_MULTIPLE_CHOICE,
        metadata: { practiceType, isCorrect, score, timeSpent, userAnswer, word: question.prompt },
        description: `Practiced multiple_choice: ${isCorrect ? 'Correct' : 'Incorrect'}`,
      });
      return { practice, activity };
    }));
  }
}
