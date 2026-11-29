import { MigrationInterface, QueryRunner } from 'typeorm';

export class RegisterGoogleBrowserVoices1796300000000 implements MigrationInterface {
  name = 'RegisterGoogleBrowserVoices1796300000000';

  async up(runner: QueryRunner): Promise<void> {
    // These are Chrome Web Speech voice identifiers, NOT Cloud TTS voice IDs.
    // Persist their identity, but do not advertise server synthesis support.
    for (const [id, key, lang, gender, sort] of [
      ['a7488db7-b385-4a8a-b96f-653a6bcde001', 'Google US English', 'en-US', 'neutral', 101],
      ['a7488db7-b385-4a8a-b96f-653a6bcde002', 'Google UK English Male', 'en-GB', 'male', 102],
    ]) {
      await runner.query(
        'INSERT OR IGNORE INTO "voices" ("id", "key", "name", "languageCode", "gender", "provider", "isDefault", "isPreferred", "isActive", "sortOrder") VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?)',
        [id, key, key, lang, gender, 'browser', sort],
      );
    }
  }

  async down(): Promise<void> {
    // Preserve recorded voice identities referenced by existing user preferences.
  }
}
