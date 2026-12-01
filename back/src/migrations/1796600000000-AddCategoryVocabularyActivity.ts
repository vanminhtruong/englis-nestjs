import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCategoryVocabularyActivity1796600000000 implements MigrationInterface {
  name = 'AddCategoryVocabularyActivity1796600000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('categories', 'lastVocabularyActivityAt'))) {
      await queryRunner.query('ALTER TABLE "categories" ADD COLUMN "lastVocabularyActivityAt" integer');
    }
  }

  async down(): Promise<void> {
    // Keep activity history if application code is rolled back.
  }
}
