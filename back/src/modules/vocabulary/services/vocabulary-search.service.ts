import { Injectable } from '@nestjs/common';
import { VocabularyRepository } from '../repositories/vocabulary.repository';
import { PracticeType } from '../../../entities/practice-history.entity';

@Injectable()
export class VocabularySearchService {
  constructor(private readonly vocabularyRepository: VocabularyRepository) {}

  async findByTags(userId: string, tags: string[]) {
    return this.vocabularyRepository.findByTags(userId, tags);
  }

  async findForPractice(
    userId: string,
    limit: number = 10,
    tabId?: string,
    practiceType?: PracticeType,
    date?: string,
  ) {
    return this.vocabularyRepository.findForPractice(userId, limit, tabId, practiceType, date);
  }

  async findByLearningDate(userId: string, tabId?: string, practiceType?: PracticeType) {
    return this.vocabularyRepository.findByLearningDate(userId, tabId, practiceType);
  }
}
