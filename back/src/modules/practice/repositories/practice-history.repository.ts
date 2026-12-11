import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PracticeHistory } from '../../../entities/practice-history.entity';

@Injectable()
export class PracticeHistoryRepository {
  constructor(
    @InjectRepository(PracticeHistory)
    private readonly repository: Repository<PracticeHistory>,
  ) {}

  async create(historyData: Partial<PracticeHistory>): Promise<PracticeHistory> {
    const history = this.repository.create(historyData);
    return this.repository.save(history);
  }

  async findByUser(userId: string): Promise<PracticeHistory[]> {
    return this.repository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      relations: ['vocabulary'],
    });
  }

  async getStatistics(userId: string) {
    const row = await this.repository.createQueryBuilder('p')
      .select('COUNT(*)', 'totalPractices')
      .addSelect('COALESCE(SUM(CASE WHEN p.isCorrect = 1 THEN 1 ELSE 0 END), 0)', 'correctAnswers')
      .addSelect('COALESCE(SUM(p.score), 0)', 'totalScore')
      .addSelect('COALESCE(SUM(p.timeSpent), 0)', 'totalTimeSpent')
      .where('p.userId = :userId', { userId })
      .getRawOne<{ totalPractices: number; correctAnswers: number; totalScore: number; totalTimeSpent: number }>();
    const { totalPractices, correctAnswers, totalScore, totalTimeSpent } = row!;

    return {
      totalPractices,
      correctAnswers,
      incorrectAnswers: totalPractices - correctAnswers,
      accuracy: totalPractices > 0 ? (correctAnswers / totalPractices) * 100 : 0,
      totalScore,
      totalTimeSpent,
      averageTimePerPractice: totalPractices > 0 ? totalTimeSpent / totalPractices : 0,
    };
  }
}
