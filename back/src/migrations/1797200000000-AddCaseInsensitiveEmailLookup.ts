import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCaseInsensitiveEmailLookup1797200000000 implements MigrationInterface {
  name = 'AddCaseInsensitiveEmailLookup1797200000000';

  async up(runner: QueryRunner): Promise<void> {
    // Non-unique and additive, so legacy mixed-case addresses are not modified.
    await runner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_users_email_lookup_ci" ON "users" (LOWER("email"))',
    );
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP INDEX IF EXISTS "IDX_users_email_lookup_ci"');
  }
}
