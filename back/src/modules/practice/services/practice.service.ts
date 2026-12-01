import { BadRequestException, Injectable, Inject, NotFoundException, forwardRef } from '@nestjs/common';
import { PracticeHistoryRepository } from '../repositories/practice-history.repository';
import { VocabularyRepository } from '../../vocabulary/repositories/vocabulary.repository';
import { SubmitPracticeDto } from '../dto/submit-practice.dto';
import { SaveIncompletePracticeDto } from '../dto/save-incomplete-practice.dto';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';
import { HistoryService } from '../../history/services/history.service';
import { DataSource } from 'typeorm';
import { History, HistoryAction } from '../../../entities/history.entity';
import { PracticeHistory, PracticeType } from '../../../entities/practice-history.entity';
import { Vocabulary } from '../../../entities/vocabulary.entity';

function comparableSpeech(text: string): string {
  return text.normalize('NFKC').toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

@Injectable()
export class PracticeService {
  // Serialize pronunciation transactions on the shared SQLite connection.
  private pronunciationWrites: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly practiceHistoryRepository: PracticeHistoryRepository,
    private readonly vocabularyRepository: VocabularyRepository,
    private readonly websocketGateway: VocabularyWebSocketGateway,
    @Inject(forwardRef(() => HistoryService))
    private readonly historyService: HistoryService,
    private readonly dataSource: DataSource,
  ) { }

  async submitPractice(userId: string, submitDto: SubmitPracticeDto) {
    if (submitDto.practiceType === PracticeType.PRONUNCIATION) {
      const write = this.pronunciationWrites.then(() => this.submitPronunciation(userId, submitDto));
      this.pronunciationWrites = write.catch(() => undefined);
      return write;
    }

    if (submitDto.practiceType === PracticeType.IMAGE_GUESS) {
      await this.assertImageGuessVocabulary(userId, submitDto.vocabularyId);
    }

    const isTimeExceeded = Date.now() - submitDto.questionStartTime > 30_000;
    const finalIsCorrect = !isTimeExceeded && submitDto.isCorrect;
    const finalScore = isTimeExceeded ? 0 : submitDto.score;

    // Create practice history
    const history = await this.practiceHistoryRepository.create({
      userId,
      ...submitDto,
      isCorrect: finalIsCorrect,
      score: finalScore,
    });

    // Update vocabulary mastery
    await this.vocabularyRepository.updateMastery(
      submitDto.vocabularyId,
      userId,
      finalIsCorrect,
    );

    // Emit real-time event for practice history
    this.websocketGateway.emitPracticeSubmitted(history);

    // Log to unified history with correct action based on practice type
    let historyAction: HistoryAction;
    switch (submitDto.practiceType) {
      case 'flashcard':
        historyAction = HistoryAction.PRACTICE_FLASHCARD;
        break;
      case 'multiple_choice':
        historyAction = HistoryAction.PRACTICE_MULTIPLE_CHOICE;
        break;
      case 'typing':
        historyAction = HistoryAction.PRACTICE_TYPING;
        break;
      case 'listening':
        historyAction = HistoryAction.PRACTICE_LISTENING;
        break;
      case 'image_guess':
        historyAction = HistoryAction.PRACTICE_TYPING; // Use typing action for image_guess
        break;
      case 'ball_shooting':
        historyAction = HistoryAction.PRACTICE_BALL_SHOOTING;
        break;
      case 'snake':
        historyAction = HistoryAction.PRACTICE_SNAKE;
        break;
      default:
        historyAction = HistoryAction.PRACTICE_FLASHCARD;
    }

    await this.historyService.create({
      userId,
      vocabularyId: submitDto.vocabularyId,
      action: historyAction,
      metadata: {
        practiceType: submitDto.practiceType,
        isCorrect: finalIsCorrect,
        score: finalScore,
        timeSpent: submitDto.timeSpent,
        userAnswer: submitDto.userAnswer,
        isTimeExceeded,
      },
      description: `Practiced ${submitDto.practiceType}: ${isTimeExceeded ? 'Time exceeded' : finalIsCorrect ? 'Correct' : 'Incorrect'}`,
    });

    return history;
  }

  private async assertImageGuessVocabulary(userId: string, vocabularyId: string) {
    if (typeof vocabularyId !== 'string' || !vocabularyId.trim()) {
      throw new BadRequestException('Vocabulary ID is required for image guessing practice');
    }
    const vocabulary = await this.vocabularyRepository.findById(vocabularyId, userId);
    if (!vocabulary) throw new NotFoundException('Vocabulary not found');
    if (typeof vocabulary.image !== 'string' || !vocabulary.image.trim()) {
      throw new BadRequestException('Image guessing practice requires a vocabulary image');
    }
  }

  private async submitPronunciation(userId: string, dto: SubmitPracticeDto) {
    const { attemptId, vocabularyId, userAnswer } = dto;
    const transcript = comparableSpeech(userAnswer);
    if (!attemptId || !transcript) {
      throw new BadRequestException('An attempt ID and speech transcript are required');
    }

    const result = await this.dataSource.transaction(async manager => {
      const history = await manager.findOneBy(PracticeHistory, { id: attemptId });
      if (history) {
        if (history.userId !== userId || history.vocabularyId !== vocabularyId ||
          history.practiceType !== PracticeType.PRONUNCIATION) {
          throw new BadRequestException('Invalid pronunciation attempt');
        }
        return { practice: history };
      }

      const vocabulary = await manager.findOneBy(Vocabulary, { id: vocabularyId, userId });
      if (!vocabulary) throw new NotFoundException('Vocabulary not found');

      const isCorrect = transcript === comparableSpeech(vocabulary.word);
      const score = isCorrect ? 10 : 0;
      const timeSpent = Math.max(0, Math.floor(dto.timeSpent));
      const practiceType = PracticeType.PRONUNCIATION;
      const practice = await manager.save(PracticeHistory, {
        id: attemptId, userId, vocabularyId, practiceType, isCorrect, userAnswer, timeSpent, score,
      });
      // Speaking contributes to practice statistics without rescheduling the vocabulary review.
      const activity = await manager.save(History, {
        userId,
        vocabularyId,
        action: HistoryAction.PRACTICE_PRONUNCIATION,
        metadata: { practiceType, isCorrect, score, timeSpent, userAnswer, word: vocabulary.word },
        description: `Pronunciation: ${isCorrect ? 'Matched' : 'Not matched'}`, 
      });
      return { practice, activity };
    });

    if (result.activity) {
      this.websocketGateway.emitPracticeSubmitted(result.practice);
      this.websocketGateway.emitHistoryCreated(result.activity);
    }
    return result.practice;
  }

  async saveIncompletePractice(userId: string, dto: SaveIncompletePracticeDto) {
    if (dto.practiceType === PracticeType.PRONUNCIATION) {
      throw new BadRequestException('Pronunciation attempts are submitted individually');
    }
    if (dto.practiceType === PracticeType.IMAGE_GUESS) {
      // Validate the whole batch before recording any history or changing mastery.
      const vocabularyIds = new Set(dto.questions.map(question => question.vocabularyId));
      for (const vocabularyId of vocabularyIds) {
        await this.assertImageGuessVocabulary(userId, vocabularyId);
      }
    }
    console.log('=== Saving Incomplete Practice ===');
    console.log('User ID:', userId);
    console.log('Practice Type:', dto.practiceType);
    console.log('Total Questions:', dto.totalQuestions);
    console.log('Answered Count:', dto.answeredCount);
    console.log('Questions:', dto.questions);

    const results: any[] = [];

    // Save each answered question as practice history
    for (const question of dto.questions) {
      console.log('Processing question:', question.vocabularyId);

      const history = await this.practiceHistoryRepository.create({
        userId,
        vocabularyId: question.vocabularyId,
        practiceType: dto.practiceType,
        isCorrect: question.isCorrect,
        userAnswer: question.userAnswer,
        timeSpent: question.timeSpent,
        score: question.isCorrect ? 10 : 0,
      });

      console.log('Practice history created:', history.id);

      // Update vocabulary mastery for each question
      await this.vocabularyRepository.updateMastery(
        question.vocabularyId,
        userId,
        question.isCorrect,
      );

      console.log('Vocabulary mastery updated');

      results.push(history);
      this.websocketGateway.emitPracticeSubmitted(history);

      // Log to unified history for each question
      let historyAction: HistoryAction;
      switch (dto.practiceType) {
        case 'flashcard':
          historyAction = HistoryAction.PRACTICE_FLASHCARD;
          break;
        case 'multiple_choice':
          historyAction = HistoryAction.PRACTICE_MULTIPLE_CHOICE;
          break;
        case 'typing':
          historyAction = HistoryAction.PRACTICE_TYPING;
          break;
        case 'listening':
          historyAction = HistoryAction.PRACTICE_LISTENING;
          break;
        case 'image_guess':
          historyAction = HistoryAction.PRACTICE_TYPING; // Use typing action for image_guess
          break;
        case 'ball_shooting':
          historyAction = HistoryAction.PRACTICE_BALL_SHOOTING;
          break;
        case 'snake':
          historyAction = HistoryAction.PRACTICE_SNAKE;
          break;
        default:
          historyAction = HistoryAction.PRACTICE_FLASHCARD;
      }

      console.log('History action:', historyAction);

      // Create appropriate description key and data for i18n
      let descriptionKey: string;
      let descriptionData: any = {};

      if (dto.answeredCount === 1 && question.userAnswer === '' && !question.isCorrect) {
        // User exited immediately without answering any question
        descriptionKey = 'history.exitedPractice';
        descriptionData = { mode: dto.practiceType };
      } else {
        // User answered some questions before exiting
        descriptionKey = 'history.incompletePractice';
        descriptionData = {
          mode: dto.practiceType,
          status: question.isCorrect ? 'Correct' : 'Incorrect',
          answered: dto.answeredCount,
          total: dto.totalQuestions
        };
      }

      const unifiedHistory = await this.historyService.create({
        userId,
        vocabularyId: question.vocabularyId,
        action: historyAction,
        metadata: {
          practiceType: dto.practiceType,
          isCorrect: question.isCorrect,
          score: question.isCorrect ? 10 : 0,
          timeSpent: question.timeSpent,
          userAnswer: question.userAnswer,
          isIncomplete: true,
          totalQuestions: dto.totalQuestions,
          answeredCount: dto.answeredCount,
          descriptionKey,
          descriptionData,
        },
        description: `Exited practice ${dto.practiceType}`, // Fallback for non-i18n contexts
      });

      console.log('Unified history created:', unifiedHistory.id);

      // Emit WebSocket event for real-time update
      this.websocketGateway.emitHistoryCreated(unifiedHistory);
      console.log('WebSocket event emitted for history:', unifiedHistory.id);
    }

    console.log('=== Save Complete ===');
    console.log('Total saved:', results.length);

    return {
      message: 'Incomplete practice saved successfully',
      savedCount: results.length,
      results,
    };
  }
}
