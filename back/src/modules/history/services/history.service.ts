import { Injectable } from '@nestjs/common';
import { History, HistoryAction } from '../../../entities/history.entity';
import { EntityManager } from 'typeorm';
import { HistoryRepository } from '../repositories/history.repository';
import { CreateHistoryDto } from '../dto/create-history.dto';
import type { VocabularyAuditQuery } from '../vocabulary-audit';
import type { AuditImageSide } from '../vocabulary-audit-images';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';

@Injectable()
export class HistoryService {
  constructor(
    private readonly historyRepository: HistoryRepository,
    private readonly websocketGateway: VocabularyWebSocketGateway,
  ) { }

  async create(createHistoryDto: CreateHistoryDto) {
    const history = await this.historyRepository.create(createHistoryDto);

    this.notifyCreated(history);
    return history;
  }

  async recordInTransaction(manager: EntityManager, dto: CreateHistoryDto) {
    return this.historyRepository.create(dto, manager);
  }

  notifyCreated(history: History) {
    this.websocketGateway.emitHistoryCreated(history);
  }

  async findByUser(userId: string) {
    return this.historyRepository.findByUser(userId);
  }

  async findByUserPaginated(userId: string, page: number, limit: number, filter: { action?: HistoryAction; from?: Date } = {}) {
    return this.historyRepository.findByUserPaginated(userId, page, limit, filter);
  }

  findVocabularyAudit(userId: string, query: VocabularyAuditQuery) {
    return this.historyRepository.findVocabularyAudit(userId, query);
  }

  findVocabularyAuditImage(userId: string, id: string, side: AuditImageSide) {
    return this.historyRepository.findVocabularyAuditImage(userId, id, side);
  }

  async deleteVocabularyAuditSelection(userId: string, ids: string[]) {
    const count = await this.historyRepository.deleteVocabularyAudit(userId, ids);
    this.notifyVocabularyAuditDeletion(userId, count);
    return count;
  }

  async deleteAllVocabularyAudit(userId: string) {
    const count = await this.historyRepository.deleteVocabularyAudit(userId);
    this.notifyVocabularyAuditDeletion(userId, count);
    return count;
  }

  private notifyVocabularyAuditDeletion(userId: string, count: number) {
    if (count) this.websocketGateway.emitToUser(userId, 'history:deleted', {
      historyId: '', userId, count, bulk: true, scope: 'vocabulary-audit',
    });
  }

  async getStatistics(userId: string) {
    return this.historyRepository.getStatistics(userId);
  }

  async delete(id: string, userId: string) {
    await this.historyRepository.deleteById(id, userId);

    // Emit real-time event
    this.websocketGateway.emitHistoryDeleted(id, userId);
  }

  async findSelectionIds(userId: string, filter: { action?: HistoryAction; from?: Date }) {
    return this.historyRepository.findSelectionIds(userId, filter);
  }

  async deleteMany(ids: string[], userId: string) {
    const count = await this.historyRepository.deleteSelected(ids, userId);
    if (count) this.websocketGateway.emitToUser(userId, 'history:deleted', { historyId: '', userId, count, bulk: true });
    return count;
  }

  async deleteAll(userId: string) {
    const count = await this.historyRepository.deleteAllByUser(userId);
    if (count) this.websocketGateway.emitToUser(userId, 'history:deleted', { historyId: '', userId, count, bulk: true });
    return count;
  }
}
