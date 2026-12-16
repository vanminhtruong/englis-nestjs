import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, SelectQueryBuilder, EntityManager } from 'typeorm';
import { Vocabulary, PartOfSpeech } from '../../../entities/vocabulary.entity';
import { Category } from '../../../entities/category.entity';
import { CategoryDateTopic } from '../../../entities/category-date-topic.entity';

import {
  assertVocabularyIdentity,
  checkVocabularyIdentity,
  normalizeIdentity,
} from './vocabulary-identity';
import { normalizeSynonyms } from '../../../common/vocabulary-synonyms';
import { cleanupUnusedUploads } from '../../../common/services/unused-upload';
import { runSqliteWrite } from '../../../common/sqlite-writer';
import { CheckDuplicateDto } from '../dto/check-duplicate.dto';
import { PracticeType } from '../../../entities/practice-history.entity';

type VocabularyWriteEffect = (
  manager: EntityManager,
  vocabulary: Vocabulary,
  previous?: Pick<Vocabulary, 'word' | 'meaning'>,
) => Promise<void>;

@Injectable()
export class VocabularyRepository {
  constructor(
    @InjectRepository(Vocabulary)
    private readonly repository: Repository<Vocabulary>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(CategoryDateTopic)
    private readonly topicRepository: Repository<CategoryDateTopic>,
  ) {}

  private serializeMutation<T>(operation: () => Promise<T>): Promise<T> {
    return runSqliteWrite(this.repository.manager.connection, operation);
  }

  private async markCategoryVocabularyActivity(manager: EntityManager, userId: string, categoryIds: string[]) {
    const ids = [...new Set(categoryIds)];
    if (!ids.length) return;
    await manager.createQueryBuilder().update(Category)
      .set({
        // Preserve the ordering even if two actions finish in the same millisecond.
        lastVocabularyActivityAt: () => 'MAX(:activityNow, COALESCE((SELECT MAX("lastVocabularyActivityAt") FROM "categories" WHERE "userId" = :activityOwner), 0) + 1)',
        updatedAt: () => '"updatedAt"',
      })
      .where('"userId" = :activityOwner AND "id" IN (:...activityCategoryIds)', {
        activityOwner: userId, activityCategoryIds: ids, activityNow: Date.now(),
      })
      .execute();
  }

  async checkDuplicate(userId: string, input: CheckDuplicateDto) {
    const result = await checkVocabularyIdentity(
      this.repository,
      userId,
      input,
      input.excludeId,
    );
    const previous = input.excludeId
      ? await this.findById(input.excludeId, userId)
      : null;
    // Existing records with unchanged identity may still be edited.
    const unchanged =
      previous &&
      normalizeIdentity(previous.word) === normalizeIdentity(input.word) &&
      normalizeIdentity(previous.meaning) ===
        normalizeIdentity(input.meaning) &&
      previous.partOfSpeech ===
        (input.partOfSpeech ?? PartOfSpeech.UNSPECIFIED);
    return { ...result, duplicate: unchanged ? false : result.duplicate };
  }

  async findAll(userId: string): Promise<Vocabulary[]> {
    return this.repository.find({
      where: { userId },
      relations: ['categories'],
      order: { isPinned: 'DESC', pinnedAt: 'DESC', createdAt: 'DESC' },
    });
  }

  async findAllPaginated(
    userId: string,
    page: number,
    limit: number,
    search?: string,
    difficulty?: 'easy' | 'medium' | 'hard',
    tabId?: string,
    categoryIds?: string[],
    tags?: string[],
    partOfSpeech?: PartOfSpeech,
  ): Promise<{ items: Vocabulary[]; total: number }> {
    const qb = this.repository
      .createQueryBuilder('vocabulary')
      .leftJoinAndSelect('vocabulary.categories', 'categories')
      .where('vocabulary.userId = :userId', { userId })
      .orderBy('vocabulary.isPinned', 'DESC')
      .addOrderBy('vocabulary.pinnedAt', 'DESC')
      .addOrderBy('vocabulary.createdAt', 'DESC');

    if (tabId) {
      qb.innerJoin('vocabulary.tabs', 'tab', 'tab.id = :tabId', { tabId });
    }

    if (search && search.trim()) {
      const s = `%${search.toLowerCase()}%`;
      qb.andWhere(
        "(LOWER(vocabulary.word) LIKE :s OR LOWER(vocabulary.meaning) LIKE :s OR EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(vocabulary.synonyms) THEN vocabulary.synonyms ELSE '[]' END) AS synonym WHERE (LOWER(json_extract(synonym.value, '$.word')) LIKE :s OR LOWER(json_extract(synonym.value, '$.meaning')) LIKE :s)))",
        { s },
      );
    }

    if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
      qb.andWhere('vocabulary.difficulty = :difficulty', { difficulty });
    }

    if (partOfSpeech && Object.values(PartOfSpeech).includes(partOfSpeech)) {
      qb.andWhere('vocabulary.partOfSpeech = :partOfSpeech', { partOfSpeech });
    }

    // Filter by category IDs (vocabulary must be in at least one of the selected categories)
    if (categoryIds && categoryIds.length > 0) {
      qb.innerJoin(
        'vocabulary.categories',
        'filterCategory',
        'filterCategory.id IN (:...categoryIds)',
        { categoryIds },
      );
    }

    // Filter by tags (vocabulary must have at least one of the selected tags)
    if (tags && tags.length > 0) {
      const tagConditions = tags.map(
        (tag, index) => `vocabulary.tags LIKE :filterTag${index}`,
      );
      const tagParams = tags.reduce(
        (acc, tag, index) => {
          acc[`filterTag${index}`] = `%${tag}%`;
          return acc;
        },
        {} as Record<string, string>,
      );
      qb.andWhere(`(${tagConditions.join(' OR ')})`, tagParams);
    }

    const [items, total] = await qb
      .skip((Math.max(page, 1) - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total };
  }

  async findById(id: string, userId: string): Promise<Vocabulary | null> {
    return this.repository.findOne({
      where: { id, userId },
      relations: ['categories'],
    });
  }

  async create(
    vocabularyData: Partial<Vocabulary> & { categoryIds?: string[] },
    afterSave?: VocabularyWriteEffect,
  ): Promise<Vocabulary> {
    return this.serializeMutation(async () => {
      const { categoryIds, ...data } = vocabularyData;
      data.partOfSpeech = data.partOfSpeech ?? PartOfSpeech.UNSPECIFIED;
      data.synonyms = normalizeSynonyms(data.synonyms, data.word ?? '');
      await assertVocabularyIdentity(this.repository, vocabularyData.userId!, {
        word: data.word ?? '',
        meaning: data.meaning,
        partOfSpeech: data.partOfSpeech,
      });

      // Get existing settings to apply to the new record
      const settings = await this.getSettings(vocabularyData.userId!);
      const vocabulary = this.repository.create({
        ...data,
        isAllTabHidden: settings.isAllTabHidden,
        activeTabId: settings.activeTabId,
      });

      if (categoryIds && categoryIds.length > 0) {
        const categories = await this.categoryRepository.find({
          where: { id: In(categoryIds), userId: vocabularyData.userId },
        });
        vocabulary.categories = categories;
      }

      if (!vocabulary.categories?.length && !afterSave) return this.repository.save(vocabulary);
      return this.repository.manager.transaction(async manager => {
        const saved = await manager.save(vocabulary);
        await this.markCategoryVocabularyActivity(manager, vocabularyData.userId!, (vocabulary.categories ?? []).map(category => category.id));
        await afterSave?.(manager, saved);
        return saved;
      });
    });
  }

  async selectSynonym(id: string, userId: string, selection: string | null) {
    return this.serializeMutation(async () => {
      const vocabulary = await this.repository.findOneBy({ id, userId });
      if (!vocabulary) throw new NotFoundException('Vocabulary not found');
      const selected = selection === null ? null : (vocabulary.synonyms ?? []).find(item => item.word === selection)?.word;
      if (selected === undefined) throw new BadRequestException('Selected synonym does not exist');
      if (selected !== vocabulary.selectedSynonym) {
        const result = await this.repository.createQueryBuilder().update(Vocabulary)
          .set({ selectedSynonym: selected, updatedAt: () => '"updatedAt"' })
          .where('id = :id AND userId = :userId', { id, userId }).execute();
        if (!result.affected) throw new NotFoundException('Vocabulary not found');
      }
      return { id, selectedSynonym: selected };
    });
  }

  async update(
    id: string,
    userId: string,
    vocabularyData: Partial<Vocabulary> & { categoryIds?: string[] },
    afterSave?: VocabularyWriteEffect,
  ): Promise<Vocabulary | null> {
    return this.serializeMutation(async () => {
      const { categoryIds, ...patch } = vocabularyData;
      // Transformed DTOs have own properties initialized to undefined, even
      // when those fields were not sent in the request. Keep only actual
      // changes so a note/background update retains the original identity.
      const data = Object.fromEntries(
        Object.entries(patch).filter(([, value]) => value !== undefined),
      ) as Partial<Vocabulary>;
      if (data.partOfSpeech == null) delete data.partOfSpeech;

      const vocabulary = await this.repository.findOne({
        where: { id, userId },
        relations: ['categories'],
      });

      if (!vocabulary) return null;

      if (data.synonyms !== undefined || data.word !== undefined) {
        data.synonyms = normalizeSynonyms(data.synonyms === undefined ? vocabulary.synonyms : data.synonyms, data.word ?? vocabulary.word);
        if (vocabulary.selectedSynonym) data.selectedSynonym = data.synonyms.find(item => normalizeIdentity(item.word) === normalizeIdentity(vocabulary.selectedSynonym))?.word ?? null;
      }
      await assertVocabularyIdentity(
        this.repository,
        userId,
        { ...vocabulary, ...data },
        vocabulary,
      );
      const previousMedia = (['image', 'video', 'audio', 'backgroundUrl', 'animatedBackground'] as const)
        .filter(field => data[field] !== undefined && data[field] !== vocabulary[field])
        .map(field => vocabulary[field]);
      const contentChanged = Object.entries(data).some(([field, value]) =>
        JSON.stringify(vocabulary[field as keyof Vocabulary]) !== JSON.stringify(value),
      );
      const previous = { word: vocabulary.word, meaning: vocabulary.meaning };
      const beforeIds = (vocabulary.categories ?? []).map(category => category.id);
      Object.assign(vocabulary, data);

      if (categoryIds !== undefined) {
        if (categoryIds.length > 0) {
          const categories = await this.categoryRepository.find({
            where: { id: In(categoryIds), userId },
          });
          vocabulary.categories = categories;
        } else {
          vocabulary.categories = [];
        }
      }

      const afterIds = (vocabulary.categories ?? []).map(category => category.id);
      const affected = contentChanged
        ? [...beforeIds, ...afterIds]
        : [...beforeIds.filter(id => !afterIds.includes(id)), ...afterIds.filter(id => !beforeIds.includes(id))];
      const saved = affected.length || afterSave
        ? await this.repository.manager.transaction(async manager => {
          const updated = await manager.save(vocabulary);
          await this.markCategoryVocabularyActivity(manager, userId, affected);
          await afterSave?.(manager, updated, previous);
          return updated;
        })
        : await this.repository.save(vocabulary);
      await cleanupUnusedUploads(this.repository.manager, previousMedia);
      return saved;
    });
  }

  async delete(id: string, userId: string, afterDelete?: VocabularyWriteEffect): Promise<void> {
    // The existing SQLite vocabulary-tab junction has a NO ACTION foreign key
    // for vocabulariesId. A plain repository.delete fails whenever a word
    // belongs to a tab. Remove only this user's word memberships first, in the
    // same transaction, then let SQLite cascade SRS and practice references.
    const previousMedia = await this.serializeMutation(() => this.repository.manager.transaction(async manager => {
      const word = await manager.findOne(Vocabulary, {
        where: { id, userId },
        relations: ['categories'],
      });
      if (!word) return;

      await manager.query(
        'DELETE FROM "vocabulary_tab_vocabularies_vocabularies" WHERE "vocabulariesId" = ? ' +
          'AND EXISTS (SELECT 1 FROM "vocabularies" WHERE "id" = ? AND "userId" = ?)',
        [id, id, userId],
      );
      await manager.delete(Vocabulary, { id, userId });
      await this.markCategoryVocabularyActivity(manager, userId, word.categories.map(category => category.id));
      await afterDelete?.(manager, word);
      return [word.image, word.video, word.audio, word.backgroundUrl, word.animatedBackground];
    }));
    await cleanupUnusedUploads(this.repository.manager, previousMedia ?? []);
  }

  async findByTags(userId: string, tags: string[]): Promise<Vocabulary[]> {
    const query = this.repository
      .createQueryBuilder('vocabulary')
      .where('vocabulary.userId = :userId', { userId });

    if (tags && tags.length > 0) {
      tags.forEach((tag, index) => {
        query.orWhere(`vocabulary.tags LIKE :tag${index}`, {
          [`tag${index}`]: `%${tag}%`,
        });
      });
    }

    return query.getMany();
  }

  private filterPracticeImages(
    query: SelectQueryBuilder<Vocabulary>,
    practiceType?: PracticeType,
  ): void {
    if (practiceType !== PracticeType.IMAGE_GUESS) return;

    // Match String.trim() so blank image values cannot become practice questions.
    query.andWhere("TRIM(vocabulary.image, :imageWhitespace) <> ''", {
      imageWhitespace:
        '\u0009\u000a\u000b\u000c\u000d\u0020\u00a0\u1680' +
        '\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a' +
        '\u2028\u2029\u202f\u205f\u3000\ufeff',
    });
  }

  private practiceQuery(userId: string, tabId?: string, practiceType?: PracticeType, date?: string) {
    const query = this.repository
      .createQueryBuilder('vocabulary')
      .where('vocabulary.userId = :userId', { userId });

    if (tabId) {
      query.innerJoin(
        'vocabulary.tabs',
        'practiceTab',
        'practiceTab.id = :tabId AND practiceTab.userId = :userId',
        { tabId, userId },
      );
    }

    this.filterPracticeImages(query, practiceType);

    if (date !== undefined) {
      const parsedDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? new Date(date + 'T00:00:00.000Z')
        : null;
      if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        throw new BadRequestException('Practice date must be a valid calendar date in YYYY-MM-DD format');
      }
      // Use the same UTC date key as findByLearningDate, before sampling questions.
      query.andWhere('DATE(vocabulary.createdAt) = :practiceDate', { practiceDate: date });
    }
    return query;
  }

  async countForPractice(userId: string, tabId?: string, practiceType?: PracticeType, date?: string): Promise<number> {
    return this.practiceQuery(userId, tabId, practiceType, date).getCount();
  }

  async findForPractice(
    userId: string,
    limit: number | 'all' = 10,
    tabId?: string,
    practiceType?: PracticeType,
    date?: string,
    previousFirstId?: string,
  ): Promise<Vocabulary[]> {
    if (limit !== 'all' && (!Number.isSafeInteger(limit) || limit < 1)) {
      throw new BadRequestException('Practice limit must be a positive integer or all');
    }
    const query = this.practiceQuery(userId, tabId, practiceType, date);
    if (date !== undefined) {
      query.orderBy('RANDOM()');
    } else {
      query
        .orderBy('vocabulary.nextReviewAt', 'ASC')
        .addOrderBy('vocabulary.createdAt', 'ASC')
        .addOrderBy('vocabulary.id', 'ASC');
    }

    const count = limit;
    // All practice modes randomize presentation while retaining the scoped sample.

    // A scoped practice tab joins at most one row per word. Limit the SQL
    // sample first (keeping the usual review priority), then shuffle it.
    const sampleSize = count === 1 && typeof previousFirstId === 'string' ? 2 : count;
    const questions = await (sampleSize === 'all' ? query : query.limit(sampleSize)).getMany();
    for (let i = questions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [questions[i], questions[j]] = [questions[j], questions[i]];
    }
    if (questions.length > 1 && questions[0].id === previousFirstId) {
      const j = 1 + Math.floor(Math.random() * (questions.length - 1));
      [questions[0], questions[j]] = [questions[j], questions[0]];
    }
    return count === 'all' ? questions : questions.slice(0, count);
  }

  async updateMastery(
    id: string,
    userId: string,
    isCorrect: boolean,
  ): Promise<void> {
    const vocabulary = await this.findById(id, userId);
    if (!vocabulary) return;

    if (isCorrect) {
      vocabulary.correctCount += 1;
    } else {
      vocabulary.incorrectCount += 1;
    }

    vocabulary.lastReviewedAt = new Date();
    // Simple spaced repetition: next review in 1, 3, 7, 14 days based on correct count
    const daysToAdd = Math.min(Math.pow(2, vocabulary.correctCount), 30);
    vocabulary.nextReviewAt = new Date(
      Date.now() + daysToAdd * 24 * 60 * 60 * 1000,
    );

    await this.repository.save(vocabulary);
  }

  async toggleFavorite(id: string, userId: string): Promise<Vocabulary | null> {
    const vocabulary = await this.findById(id, userId);
    if (!vocabulary) return null;

    vocabulary.isFavorite = !vocabulary.isFavorite;
    return this.repository.save(vocabulary);
  }

  async togglePin(id: string, userId: string): Promise<Vocabulary | null> {
    const vocabulary = await this.findById(id, userId);
    if (!vocabulary) return null;

    vocabulary.isPinned = !vocabulary.isPinned;
    vocabulary.pinnedAt = vocabulary.isPinned ? new Date() : null;
    return this.repository.save(vocabulary);
  }

  async getFavorites(userId: string): Promise<Vocabulary[]> {
    return this.repository.find({
      where: { userId, isFavorite: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getFavoritesPaginated(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: Vocabulary[]; total: number }> {
    const qb = this.repository
      .createQueryBuilder('vocabulary')
      .where('vocabulary.userId = :userId', { userId })
      .andWhere('vocabulary.isFavorite = true')
      .orderBy('vocabulary.createdAt', 'DESC');

    const [items, total] = await qb
      .skip((Math.max(page, 1) - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Load categories for returned items to keep parity with non-paginated result
    const ids = items.map((i) => i.id);
    if (ids.length > 0) {
      const withRelations = await this.repository.find({
        where: { id: In(ids) },
        relations: ['categories'],
      });
      // Preserve ordering
      const map = new Map(withRelations.map((v) => [v.id, v] as const));
      const ordered = items.map((i) => map.get(i.id) || i);
      return { items: ordered, total };
    }

    return { items, total };
  }

  async findByLearningDate(
    userId: string,
    tabId?: string,
    practiceType?: PracticeType,
  ): Promise<any> {
    const query = this.repository
      .createQueryBuilder('vocabulary')
      .leftJoinAndSelect('vocabulary.categories', 'categories')
      .where('vocabulary.userId = :userId', { userId });
    if (tabId) {
      query.innerJoin(
        'vocabulary.tabs',
        'practiceTab',
        'practiceTab.id = :tabId AND practiceTab.userId = :userId',
        { tabId, userId },
      );
    }
    this.filterPracticeImages(query, practiceType);

    const vocabularies = await query
      .orderBy('vocabulary.createdAt', 'DESC')
      .getMany();

    // Group by date (YYYY-MM-DD format)
    const groupedByDate = vocabularies.reduce(
      (acc, vocab) => {
        const dateKey = vocab.createdAt.toISOString().split('T')[0];
        if (!acc[dateKey]) {
          acc[dateKey] = [];
        }
        acc[dateKey].push(vocab);
        return acc;
      },
      {} as Record<string, Vocabulary[]>,
    );

    // Convert to array format with date and vocabularies
    const result = Object.entries(groupedByDate)
      .map(([date, vocabs]) => ({
        date,
        count: vocabs.length,
        vocabularies: vocabs,
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const topics = await this.topicRepository.find({ where: { userId } });
    const topicMap = new Map(topics.map((t) => [t.date, t]));

    return result.map((group) => {
      const topicData = topicMap.get(group.date);
      return {
        ...group,
        topic: topicData?.topic || '',
        icon: topicData?.icon || '',
        color: topicData?.color || '',
      };
    });
  }

  async updateTopic(
    userId: string,
    date: string,
    topic: string,
    icon?: string,
    color?: string,
  ): Promise<CategoryDateTopic> {
    let dateTopic = await this.topicRepository.findOne({
      where: { userId, date },
    });
    const previousIcon = dateTopic?.icon;
    if (dateTopic) {
      dateTopic.topic = topic;
      if (icon !== undefined) dateTopic.icon = icon;
      if (color !== undefined) dateTopic.color = color;
    } else {
      dateTopic = this.topicRepository.create({
        userId,
        date,
        topic,
        icon,
        color,
      });
    }
    const saved = await this.topicRepository.save(dateTopic);
    if (previousIcon !== saved.icon) await cleanupUnusedUploads(this.topicRepository.manager, [previousIcon]);
    return saved;
  }

  async moveByLearningDate(
    userId: string,
    fromDate: string,
    toDate: string,
    categoryId: string,
  ): Promise<void> {
    const vocabularies = await this.repository.find({
      where: { userId },
      relations: ['categories'],
      order: { createdAt: 'DESC' },
    });

    const fromKey = fromDate;
    const toCreatedAt = new Date(`${toDate}T00:00:00.000Z`);

    const toMove = vocabularies.filter((vocab) => {
      const vocabDateKey = vocab.createdAt.toISOString().split('T')[0];
      const hasCategory = vocab.categories?.some(
        (cat) => cat.id === categoryId,
      );
      return vocabDateKey === fromKey && hasCategory;
    });

    if (toMove.length === 0) {
      return;
    }

    toMove.forEach((vocab) => {
      vocab.createdAt = toCreatedAt;
    });

    if (fromDate === toDate) return;
    await this.repository.manager.transaction(async manager => {
      await manager.save(toMove);
      await this.markCategoryVocabularyActivity(manager, userId,
        toMove.flatMap(word => word.categories.map(category => category.id)),
      );
    });
  }

  async updateFilterState(userId: string, isExpanded: boolean): Promise<void> {
    await this.repository.update({ userId }, { isFilterExpanded: isExpanded });
  }

  async updateAllTabHiddenState(
    userId: string,
    isHidden: boolean,
  ): Promise<void> {
    await this.repository.update({ userId }, { isAllTabHidden: isHidden });
  }

  async updateActiveTabState(
    userId: string,
    tabId: string | null,
  ): Promise<void> {
    await this.repository.update({ userId }, { activeTabId: tabId });
  }

  async getSettings(
    userId: string,
  ): Promise<{ isAllTabHidden: boolean; activeTabId: string | null }> {
    const vocabulary = await this.repository.findOne({
      where: { userId },
      select: ['isAllTabHidden', 'activeTabId'],
    });

    return {
      isAllTabHidden: vocabulary?.isAllTabHidden ?? false,
      activeTabId: vocabulary?.activeTabId ?? null,
    };
  }
}
