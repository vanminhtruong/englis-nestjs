import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { VocabularyRepository } from '../repositories/vocabulary.repository';
import { CreateVocabularyDto } from '../dto/create-vocabulary.dto';
import { UpdateVocabularyDto } from '../dto/update-vocabulary.dto';
import { HistoryService } from '../../history/services/history.service';
import { vocabularyAuditChanges } from '../../history/vocabulary-audit';
import { captureVocabularyAuditImages } from '../../history/vocabulary-audit-images';
import { History, HistoryAction } from '../../../entities/history.entity';
import { UserRepository } from '../../auth/repositories/user.repository';

@Injectable()
export class VocabularyCrudService {
  constructor(
    private readonly vocabularyRepository: VocabularyRepository,
    @Inject(forwardRef(() => HistoryService))
    private readonly historyService: HistoryService,
    private readonly userRepository: UserRepository,
  ) {}

  async findAll(userId: string) {
    return this.vocabularyRepository.findAll(userId);
  }

  async findById(id: string, userId: string) {
    return this.vocabularyRepository.findById(id, userId);
  }

  async create(userId: string, createDto: CreateVocabularyDto) {
    let history: History | undefined;
    const vocabulary = await this.vocabularyRepository.create(
      { ...createDto, userId },
      async (manager, saved) => {
        await this.userRepository.incrementTotalWords(userId, manager);
        history = await this.historyService.recordInTransaction(manager, {
          userId,
          vocabularyId: saved.id,
          action: HistoryAction.VOCABULARY_CREATED,
          metadata: {
            word: saved.word, translation: saved.meaning, originalVocabularyId: saved.id,
            changes: vocabularyAuditChanges(undefined, saved),
            imageSnapshots: captureVocabularyAuditImages(undefined, saved.image),
          },
          description: `Created vocabulary: ${saved.word}`,
        });
      },
    );
    if (history) this.historyService.notifyCreated(history);
    return vocabulary;
  }

  async update(id: string, userId: string, updateDto: UpdateVocabularyDto) {
    let history: History | undefined;
    const vocabulary = await this.vocabularyRepository.update(
      id, userId, updateDto,
      async (manager, saved, previous) => {
        history = await this.historyService.recordInTransaction(manager, {
          userId,
          vocabularyId: saved.id,
          action: HistoryAction.VOCABULARY_UPDATED,
          metadata: {
            oldWord: previous?.word,
            newWord: saved.word,
            oldTranslation: previous?.meaning,
            newTranslation: saved.meaning,
            originalVocabularyId: saved.id,
            changes: vocabularyAuditChanges(previous, saved),
            imageSnapshots: captureVocabularyAuditImages(previous?.image, saved.image),
          },
          description: `Updated vocabulary: ${saved.word}`,
        });
      },
    );
    if (history) this.historyService.notifyCreated(history);
    return vocabulary;
  }

  async delete(id: string, userId: string) {
    let history: History | undefined;
    await this.vocabularyRepository.delete(id, userId, async (manager, deleted) => {
      // The word is gone, so history stores its name/meaning without a foreign key.
      history = await this.historyService.recordInTransaction(manager, {
        userId,
        action: HistoryAction.VOCABULARY_DELETED,
        metadata: {
          word: deleted.word, translation: deleted.meaning, originalVocabularyId: deleted.id,
          changes: vocabularyAuditChanges(deleted),
          imageSnapshots: captureVocabularyAuditImages(deleted.image),
        },
        description: `Deleted vocabulary: ${deleted.word}`,
      });
      await this.userRepository.decrementTotalWords(userId, manager);
    });
    if (history) this.historyService.notifyCreated(history);
  }

  async toggleFavorite(id: string, userId: string) {
    return this.vocabularyRepository.toggleFavorite(id, userId);
  }

  async getFavorites(userId: string) {
    return this.vocabularyRepository.getFavorites(userId);
  }

  async togglePin(id: string, userId: string) {
    return this.vocabularyRepository.togglePin(id, userId);
  }
}
