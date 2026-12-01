import { MigrationInterface, QueryRunner } from 'typeorm';
import { MULTILINGUAL_VOICES } from '../modules/voice/services/multilingual-voices';
import { randomUUID } from 'node:crypto';

export class AddMultilingualVoices1796400000000 implements MigrationInterface {
  name = 'AddMultilingualVoices1796400000000';
  async up(runner: QueryRunner): Promise<void> {
    if (await runner.hasTable('users') && !(await runner.hasColumn('users','preferredVoicesByLanguage'))) {
      await runner.query('ALTER TABLE "users" ADD COLUMN "preferredVoicesByLanguage" TEXT');
    }
    if (await runner.hasTable('voices')) {
      for (const [i,v] of MULTILINGUAL_VOICES.entries()) {
        await runner.query('INSERT OR IGNORE INTO "voices" ("id","key","name","languageCode","gender","provider","isDefault","isPreferred","isActive","sortOrder") VALUES (?,?,?,?,?,?,0,0,1,?)',[randomUUID(),v.key,v.name,v.languageCode,v.gender,v.provider,200+i]);
      }
    }
  }
  async down(): Promise<void> { /* Preserve saved user choices. */ }
}
