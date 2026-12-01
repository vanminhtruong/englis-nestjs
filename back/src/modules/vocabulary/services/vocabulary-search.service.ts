import { Injectable } from '@nestjs/common';
import { getDateGroupProgress } from './vocabulary-date-progress';
import type { Vocabulary } from '../../../entities/vocabulary.entity';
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
    limit: number | 'all' = 10,
    tabId?: string,
    practiceType?: PracticeType,
    date?: string,
    previousFirstId?: string,
  ) {
    return this.vocabularyRepository.findForPractice(userId, limit, tabId, practiceType, date, previousFirstId);
  }

  async findByLearningDate(userId: string, tabId?: string, practiceType?: PracticeType) {
    const groups = await this.vocabularyRepository.findByLearningDate(userId, tabId, practiceType);
    return groups.map((group: { date: string; count: number; vocabularies: Vocabulary[]; topic: string; icon: string; color: string }) => ({
      ...group,
      progress: getDateGroupProgress(group.count),
    }));
  }
}
