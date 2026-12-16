import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { History, HistoryAction } from '../../../entities/history.entity';
import { CreateHistoryDto } from '../dto/create-history.dto';

@Injectable()
export class HistoryRepository {
  constructor(
    @InjectRepository(History)
    private readonly repository: Repository<History>,
  ) {}

  async create(createHistoryDto: CreateHistoryDto, manager?: EntityManager): Promise<History> {
    const repository = manager?.getRepository(History) ?? this.repository;
    return repository.save(repository.create(createHistoryDto));
  }

  async findByUser(userId: string): Promise<History[]> {
    return this.repository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      relations: ['vocabulary', 'user'],
      take: 100, // Limit to latest 100 records (legacy)
    });
  }

  async findByUserPaginated(
    userId: string,
    page: number,
    limit: number,
    filter: { action?: HistoryAction; from?: Date } = {},
  ): Promise<{ items: History[]; total: number }> {
    const qb = this.repository
      .createQueryBuilder('history')
      .leftJoinAndSelect('history.vocabulary', 'vocabulary')
      .leftJoinAndSelect('history.user', 'user')
      .where('history.userId = :userId', { userId });
    if (filter.action) qb.andWhere('history.action = :action', { action: filter.action });
    if (filter.from) qb.andWhere('history.createdAt >= :from', { from: filter.from });
    qb.orderBy('history.createdAt', 'DESC').addOrderBy('history.id', 'DESC')
      .skip((Math.max(page, 1) - 1) * limit)
      .take(limit)

    const [items, total] = await qb.getManyAndCount()
    return { items, total }
  }

  async getStatistics(userId: string) {
    const histories = await this.repository.find({
      where: { userId },
      select: { action: true, metadata: true },
    });

    // Count actions
    const vocabularyCreated = histories.filter(
      (h) => h.action === 'vocabulary_created',
    ).length;
    const vocabularyUpdated = histories.filter(
      (h) => h.action === 'vocabulary_updated',
    ).length;
    const vocabularyDeleted = histories.filter(
      (h) => h.action === 'vocabulary_deleted',
    ).length;

    // Practice statistics
    const practiceActions = histories.filter((h) =>
      h.action.startsWith('practice_'),
    );
    const totalPractices = practiceActions.length;
    const correctAnswers = practiceActions.filter(
      (h) => h.metadata?.isCorrect === true,
    ).length;
    const totalScore = practiceActions.reduce(
      (sum, h) => sum + (h.metadata?.score || 0),
      0,
    );
    const totalTimeSpent = practiceActions.reduce(
      (sum, h) => sum + (h.metadata?.timeSpent || 0),
      0,
    );

    return {
      vocabulary: {
        created: vocabularyCreated,
        updated: vocabularyUpdated,
        deleted: vocabularyDeleted,
        total: vocabularyCreated + vocabularyUpdated + vocabularyDeleted,
      },
      practice: {
        totalPractices,
        correctAnswers,
        incorrectAnswers: totalPractices - correctAnswers,
        accuracy:
          totalPractices > 0 ? (correctAnswers / totalPractices) * 100 : 0,
        totalScore,
        totalTimeSpent,
        averageTimePerPractice:
          totalPractices > 0 ? totalTimeSpent / totalPractices : 0,
      },
      totalActivities: histories.length,
    };
  }

  async findSelectionIds(userId: string, filter: { action?: HistoryAction; from?: Date } = {}): Promise<string[]> {
    const qb = this.repository.createQueryBuilder('history').select('history.id', 'id')
      .where('history.userId = :userId', { userId });
    if (filter.action) qb.andWhere('history.action = :action', { action: filter.action });
    if (filter.from) qb.andWhere('history.createdAt >= :from', { from: filter.from });
    return (await qb.getRawMany<{ id: string }>()).map(row => row.id);
  }

  async deleteSelected(ids: string[], userId: string): Promise<number> {
    const unique = [...new Set(ids)];
    return this.repository.manager.transaction(async manager => {
      let count = 0;
      // Stay below SQLite's parameter limit even with thousands of records.
      for (let i = 0; i < unique.length; i += 400) {
        const result = await manager.delete(History, { userId, id: In(unique.slice(i, i + 400)) });
        count += result.affected ?? 0;
      }
      return count;
    });
  }

  async deleteAllByUser(userId: string): Promise<number> {
    const result = await this.repository.delete({ userId });
    return result.affected ?? 0;
  }

  async deleteById(id: string, userId: string): Promise<void> {
    await this.repository.delete({ id, userId });
  }
}
