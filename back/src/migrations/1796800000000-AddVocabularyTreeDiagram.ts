import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVocabularyTreeDiagram1796800000000 implements MigrationInterface {
  name = 'AddVocabularyTreeDiagram1796800000000';

  async up(runner: QueryRunner): Promise<void> {
    if (await runner.hasTable('users') && !(await runner.hasColumn('users', 'vocabularyTreeDiagram'))) {
      await runner.query('ALTER TABLE "users" ADD COLUMN "vocabularyTreeDiagram" boolean NOT NULL DEFAULT (0)');
    }
  }

  async down(): Promise<void> {
    // Retain the account preference if the application rolls back.
  }
}
