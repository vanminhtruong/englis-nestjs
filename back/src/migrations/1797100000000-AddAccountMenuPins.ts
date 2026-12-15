import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAccountMenuPins1797100000000 implements MigrationInterface {
  name = 'AddAccountMenuPins1797100000000';

  async up(runner: QueryRunner): Promise<void> {
    if (await runner.hasTable('users') && !(await runner.hasColumn('users', 'accountMenuPins'))) {
      await runner.query('ALTER TABLE "users" ADD COLUMN "accountMenuPins" text');
    }
  }

  async down(): Promise<void> {
    // Preserve account preferences on application rollback.
  }
}
