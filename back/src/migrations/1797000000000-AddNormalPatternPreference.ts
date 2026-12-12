import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNormalPatternPreference1797000000000 implements MigrationInterface {
  name = 'AddNormalPatternPreference1797000000000';

  async up(runner: QueryRunner): Promise<void> {
    if (await runner.hasTable('users') && !(await runner.hasColumn('users', 'normalPatternEnabled'))) {
      await runner.query('ALTER TABLE "users" ADD COLUMN "normalPatternEnabled" boolean NOT NULL DEFAULT (1)');
    }
  }

  async down(): Promise<void> {
    // Keep the account preference on application rollback.
  }
}
