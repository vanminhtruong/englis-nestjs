import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { runSqliteWrite } from '../../../common/sqlite-writer';
import { History, HistoryAction } from '../../../entities/history.entity';
import { CreateHistoryDto } from '../dto/create-history.dto';
import {
  vocabularyAuditActions, vocabularyAuditDetails, vocabularyAuditSearchText,
} from '../vocabulary-audit';
import type { VocabularyAuditQuery } from '../vocabulary-audit';
import { listVocabularyAuditImagePreview, loadVocabularyAuditImage } from '../vocabulary-audit-images';
import type { AuditImageSide } from '../vocabulary-audit-images';

const auditSearchConnections = new WeakSet<object>();

@Injectable()
export class HistoryRepository {
  constructor(
    @InjectRepository(History)
    private readonly repository: Repository<History>,
  ) {}

  async create(createHistoryDto: CreateHistoryDto, manager?: EntityManager): Promise<History> {
    const repository = manager?.getRepository(History) ?? this.repository;
    // Transactional vocabulary history keeps millisecond precision instead of SQLite's seconds-only default.
    return repository.save(repository.create({
      ...createHistoryDto, ...(manager ? { createdAt: new Date() } : {}),
    }));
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

  async findVocabularyAudit(userId: string, filter: VocabularyAuditQuery) {
    const { page, limit, action, search, from, until } = filter;
    const qb = this.repository.createQueryBuilder('history')
      .select(['history.id', 'history.vocabularyId', 'history.action', 'history.createdAt', 'history.metadata'])
      .where('history.userId = :userId', { userId })
      .andWhere('history.action IN (:...auditActions)', { auditActions: action ? [action] : vocabularyAuditActions });
    if (from) qb.andWhere('history.createdAt >= :auditFrom', { auditFrom: from });
    if (until) qb.andWhere('history.createdAt < :auditUntil', { auditUntil: until });
    if (search) {
      const connection = this.repository.manager.connection;
      const sqlite = connection.options.type === 'better-sqlite3'
        ? (connection.driver as {
          databaseConnection?: { function?: (name: string, options: { deterministic: boolean },
            impl: typeof vocabularyAuditSearchText) => void };
        }).databaseConnection : undefined;
      if (sqlite?.function) {
        if (!auditSearchConnections.has(sqlite)) {
          sqlite.function('vocabmaster_audit_search', { deterministic: true }, vocabularyAuditSearchText);
          auditSearchConnections.add(sqlite);
        }
        qb.andWhere('instr(vocabmaster_audit_search(history.metadata), :auditSearch) > 0', { auditSearch: search });
      } else {
        qb.andWhere("instr(lower(coalesce(history.metadata, '')), :auditSearch) > 0", { auditSearch: search });
      }
    }
    const [rows, total] = await qb.orderBy('history.createdAt', 'DESC').addOrderBy('history.id', 'DESC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return {
      data: rows.map(row => {
        const { originalVocabularyId, changes, ...details } = vocabularyAuditDetails(row.metadata);
        return {
          id: row.id, vocabularyId: row.vocabularyId ?? originalVocabularyId,
          action: row.action, createdAt: row.createdAt.toISOString(), ...details,
          changes: changes.map(change => change.field === 'image' ? {
            ...change, imagePreview: {
              before: listVocabularyAuditImagePreview(row.metadata, row.id, 'before', change.before),
              after: listVocabularyAuditImagePreview(row.metadata, row.id, 'after', change.after),
            },
          } : change),
        };
      }),
      meta: { page, limit, total, pageCount: Math.ceil(total / limit) || 1 },
    };
  }

  async findVocabularyAuditImage(userId: string, id: string, side: AuditImageSide) {
    const row = await this.repository.findOne({
      where: { id, userId, action: In([...vocabularyAuditActions]) },
      select: { metadata: true },
    });
    return row ? loadVocabularyAuditImage(row.metadata, side) : undefined;
  }

  async deleteVocabularyAudit(userId: string, ids?: string[]): Promise<number> {
    // Only an omitted selection (the dedicated clear route) means all. An empty
    // selection is never interpreted as all, including from internal callers.
    const unique = ids === undefined ? undefined : [...new Set(ids.map(id => id.toLowerCase()))];
    if (unique?.length === 0) return 0;
    const source = this.repository.manager.connection;
    return runSqliteWrite(source, () => source.transaction(async manager => {
      const scoped = { userId, action: In([...vocabularyAuditActions]) };
      if (unique === undefined) {
        const result = await manager.delete(History, scoped);
        return result.affected ?? 0;
      }
      let count = 0;
      // Each query stays below SQLite parameter limits; the whole selection
      // succeeds or rolls back together under the shared write coordinator.
      for (let offset = 0; offset < unique.length; offset += 400) {
        const result = await manager.delete(History, {
          ...scoped, id: In(unique.slice(offset, offset + 400)),
        });
        count += result.affected ?? 0;
      }
      return count;
    }));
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
