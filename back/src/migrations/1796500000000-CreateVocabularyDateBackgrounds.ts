import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateVocabularyDateBackgrounds1796500000000
  implements MigrationInterface {
  name = 'CreateVocabularyDateBackgrounds1796500000000';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query('CREATE TABLE IF NOT EXISTS "vocabulary_date_backgrounds" (' +
      '"userId" varchar NOT NULL, "date" varchar(10) NOT NULL, "backgroundUrl" text, ' +
      'PRIMARY KEY ("userId", "date"), FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE)');
  }

  async down(): Promise<void> {
    // Keep saved backgrounds available if application code is rolled back.
  }
}
