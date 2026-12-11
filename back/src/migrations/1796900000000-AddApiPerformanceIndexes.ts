import { MigrationInterface, QueryRunner } from 'typeorm';

// Additive, non-unique indexes: no row contents or constraints are changed.
const indexes: ReadonlyArray<{ table: string; name: string; columns: string[] }> = [
  { table: 'vocabularies', name: 'IDX_vocabulary_owner_pin_date', columns: ['userId', 'isPinned', 'pinnedAt', 'createdAt'] },
  { table: 'vocabularies', name: 'IDX_vocabulary_owner_date', columns: ['userId', 'createdAt'] },
  { table: 'vocabularies', name: 'IDX_vocabulary_owner_favorite_date', columns: ['userId', 'isFavorite', 'createdAt'] },
  { table: 'vocabularies', name: 'IDX_vocabulary_owner_review', columns: ['userId', 'nextReviewAt', 'createdAt', 'id'] },
  { table: 'histories', name: 'IDX_history_owner_date', columns: ['userId', 'createdAt', 'id'] },
  { table: 'histories', name: 'IDX_history_owner_action_word', columns: ['userId', 'action', 'vocabularyId'] },
  { table: 'histories', name: 'IDX_history_owner_action_date', columns: ['userId', 'action', 'createdAt', 'id'] },
  { table: 'histories', name: 'IDX_history_word', columns: ['vocabularyId'] },
  { table: 'practice_histories', name: 'IDX_practice_owner_word_type', columns: ['userId', 'vocabularyId', 'practiceType'] },
  { table: 'practice_histories', name: 'IDX_practice_owner_date', columns: ['userId', 'createdAt'] },
  { table: 'practice_histories', name: 'IDX_practice_word', columns: ['vocabularyId'] },
  { table: 'srs_reviews', name: 'IDX_srs_reviews_owner_word_rating', columns: ['userId', 'vocabularyId', 'rating', 'isPracticeOnly'] },
  { table: 'srs_reviews', name: 'IDX_srs_reviews_word', columns: ['vocabularyId'] },
  { table: 'srs_progress', name: 'IDX_srs_progress_word', columns: ['vocabularyId'] },
  { table: 'categories', name: 'IDX_category_owner_pin_date', columns: ['userId', 'isPinned', 'pinnedAt', 'createdAt'] },
  { table: 'categories', name: 'IDX_category_owner_activity', columns: ['userId', 'lastVocabularyActivityAt'] },
  { table: 'tags', name: 'IDX_tag_owner_date', columns: ['userId', 'createdAt'] },
  { table: 'category_date_topics', name: 'IDX_category_topic_owner_date', columns: ['userId', 'date'] },
  { table: 'backgrounds', name: 'IDX_background_active_order', columns: ['isActive', 'sortOrder', 'createdAt', 'id'] },
  { table: 'backgrounds', name: 'IDX_background_active_category_order', columns: ['isActive', 'category', 'sortOrder', 'createdAt', 'id'] },
  { table: 'background_categories', name: 'IDX_background_category_active_order', columns: ['isActive', 'sortOrder'] },
  { table: 'voices', name: 'IDX_voice_active_order', columns: ['isActive', 'sortOrder', 'name'] },
];

export class AddApiPerformanceIndexes1796900000000 implements MigrationInterface {
  name = 'AddApiPerformanceIndexes1796900000000';

  async up(runner: QueryRunner): Promise<void> {
    for (const { table, name, columns } of indexes) {
      await runner.query('CREATE INDEX IF NOT EXISTS "' + name + '" ON "' + table + '" (' + columns.map(column => '"' + column + '"').join(', ') + ')');
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    for (const { name } of [...indexes].reverse()) {
      await runner.query('DROP INDEX IF EXISTS "' + name + '"');
    }
  }
}
