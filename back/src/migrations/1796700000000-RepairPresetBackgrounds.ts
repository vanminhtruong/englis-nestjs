import { MigrationInterface, QueryRunner } from 'typeorm';
import { legacyPresetUrl, repairedPresets } from '../modules/background/preset-backgrounds';

export class RepairPresetBackgrounds1796700000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    if (!(await runner.hasTable('backgrounds'))) return;

    const savedTables: string[] = [];
    for (const table of ['vocabularies', 'vocabulary_date_backgrounds']) {
      if (await runner.hasColumn(table, 'backgroundUrl')) savedTables.push(table);
    }

    // Old catalog entries were keyed by URL. Some releases saved two rows with
    // the same name, and one Christmas URL was used for two different names.
    const savedUrls = new Map<string, string>();
    for (const preset of repairedPresets) {
      const previous = preset.photoIds.map(legacyPresetUrl);
      const urls = [preset.url, ...previous];
      const rows: { id: string; url: string; isActive: number }[] = await runner.query(
        `SELECT id, url, isActive FROM backgrounds WHERE name = ?
         AND url IN (${urls.map(() => '?').join(', ')})
         ORDER BY (url = ?) DESC, isActive DESC, sortOrder, id`,
        [preset.name, ...urls, preset.url],
      );
      if (!rows.length) continue;
      const [keeper, ...duplicates] = rows;
      await runner.query('UPDATE backgrounds SET url = ?, isActive = ? WHERE id = ?',
        [preset.url, rows.some(row => row.isActive) ? 1 : 0, keeper.id]);
      for (const row of duplicates) {
        await runner.query('UPDATE backgrounds SET isActive = 0 WHERE id = ?', [row.id]);
      }
      for (const oldUrl of previous) {
        if (!savedUrls.has(oldUrl)) savedUrls.set(oldUrl, preset.url);
      }
    }
    for (const table of savedTables) {
      for (const [oldUrl, url] of savedUrls) {
        await runner.query(`UPDATE "${table}" SET backgroundUrl = ? WHERE backgroundUrl = ?`, [url, oldUrl]);
      }
    }
  }

  async down(): Promise<void> {
    // Keep valid selections and retained catalog IDs on rollback.
  }
}
