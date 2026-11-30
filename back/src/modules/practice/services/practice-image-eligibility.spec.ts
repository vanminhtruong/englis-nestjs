import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PracticeService } from './practice.service';
import { PracticeType } from '../../../entities/practice-history.entity';
import { PracticeHistoryRepository } from '../repositories/practice-history.repository';
import { VocabularyRepository } from '../../vocabulary/repositories/vocabulary.repository';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';
import { HistoryService } from '../../history/services/history.service';
import { SubmitPracticeDto } from '../dto/submit-practice.dto';
import { SaveIncompletePracticeDto } from '../dto/save-incomplete-practice.dto';

describe('Image-guess practice eligibility', () => {
  const userId = 'image-learner';
  const practiceHistory = { create: jest.fn() };
  const vocabulary = { findById: jest.fn(), updateMastery: jest.fn() };
  const websocket = { emitPracticeSubmitted: jest.fn(), emitHistoryCreated: jest.fn() };
  const history = { create: jest.fn() };
  let service: PracticeService;

  const submission = (practiceType = PracticeType.IMAGE_GUESS): SubmitPracticeDto => ({
    vocabularyId: 'illustrated-word',
    practiceType,
    isCorrect: true,
    userAnswer: 'answer',
    timeSpent: 2,
    score: 10,
    questionStartTime: Date.now(),
  });

  const incomplete = (ids: string[]): SaveIncompletePracticeDto => ({
    practiceType: PracticeType.IMAGE_GUESS,
    totalQuestions: ids.length + 1,
    answeredCount: ids.length,
    isComplete: false,
    questions: ids.map(vocabularyId => ({
      vocabularyId, isCorrect: true, userAnswer: 'answer', timeSpent: 2,
    })),
  });

  const expectNoWrites = () => {
    expect(practiceHistory.create).not.toHaveBeenCalled();
    expect(vocabulary.updateMastery).not.toHaveBeenCalled();
    expect(history.create).not.toHaveBeenCalled();
    expect(websocket.emitPracticeSubmitted).not.toHaveBeenCalled();
    expect(websocket.emitHistoryCreated).not.toHaveBeenCalled();
  };

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    vocabulary.findById.mockImplementation(async id => ({
      id, userId, image: '/uploads/illustration.png',
    }));
    practiceHistory.create.mockImplementation(async data => ({ id: 'practice-result', ...data }));
    history.create.mockImplementation(async data => ({ id: 'activity-result', ...data }));
    service = new PracticeService(
      practiceHistory as unknown as PracticeHistoryRepository,
      vocabulary as unknown as VocabularyRepository,
      websocket as unknown as VocabularyWebSocketGateway,
      history as unknown as HistoryService,
      {} as DataSource,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([undefined, null, '', '   ', ' \t\r\n '])(
    'rejects a submitted image-guess answer with image %p before updating progress',
    async image => {
      vocabulary.findById.mockResolvedValue({ id: 'illustrated-word', userId, image });
      await expect(service.submitPractice(userId, submission()))
        .rejects.toBeInstanceOf(BadRequestException);
      expect(vocabulary.findById).toHaveBeenCalledWith('illustrated-word', userId);
      expectNoWrites();
    },
  );

  it('rejects a missing or unowned vocabulary instead of recording a result', async () => {
    vocabulary.findById.mockResolvedValue(null);
    await expect(service.submitPractice(userId, submission()))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(vocabulary.findById).toHaveBeenCalledWith('illustrated-word', userId);
    expectNoWrites();
  });

  it('records image-guess results when the owned vocabulary has an image', async () => {
    await expect(service.submitPractice(userId, submission()))
      .resolves.toMatchObject({ practiceType: PracticeType.IMAGE_GUESS, score: 10 });
    expect(practiceHistory.create).toHaveBeenCalledTimes(1);
    expect(vocabulary.updateMastery).toHaveBeenCalledWith('illustrated-word', userId, true);
    expect(history.create).toHaveBeenCalledTimes(1);
    expect(websocket.emitPracticeSubmitted).toHaveBeenCalledTimes(1);
  });

  it('keeps non-image practice available for words without images', async () => {
    vocabulary.findById.mockResolvedValue({ id: 'illustrated-word', userId, image: null });
    await expect(service.submitPractice(userId, submission(PracticeType.TYPING)))
      .resolves.toMatchObject({ practiceType: PracticeType.TYPING });
    expect(practiceHistory.create).toHaveBeenCalledTimes(1);
    expect(vocabulary.updateMastery).toHaveBeenCalledTimes(1);
  });

  it('checks every incomplete answer before writing even the first valid answer', async () => {
    vocabulary.findById.mockImplementation(async id => ({
      id, userId, image: id === 'valid-word' ? '/uploads/valid.png' : ' \t\n ',
    }));
    await expect(service.saveIncompletePractice(
      userId, incomplete(['valid-word', 'no-image-word']),
    )).rejects.toBeInstanceOf(BadRequestException);
    expectNoWrites();
  });

  it('rejects incomplete answers for missing or unowned vocabulary before any writes', async () => {
    vocabulary.findById.mockImplementation(async id =>
      id === 'valid-word' ? { id, userId, image: '/uploads/valid.png' } : null,
    );
    await expect(service.saveIncompletePractice(
      userId, incomplete(['valid-word', 'missing-word']),
    )).rejects.toBeInstanceOf(NotFoundException);
    expect(vocabulary.findById).toHaveBeenCalledWith('missing-word', userId);
    expectNoWrites();
  });

  it('saves incomplete practice when every answered word has an image', async () => {
    await expect(service.saveIncompletePractice(
      userId, incomplete(['first-image', 'second-image']),
    )).resolves.toMatchObject({ savedCount: 2 });
    expect(practiceHistory.create).toHaveBeenCalledTimes(2);
    expect(vocabulary.updateMastery).toHaveBeenCalledTimes(2);
    expect(history.create).toHaveBeenCalledTimes(2);
    expect(websocket.emitHistoryCreated).toHaveBeenCalledTimes(2);
  });
});
