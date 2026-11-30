import { BadRequestException } from '@nestjs/common';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { Background } from '../../../entities/background.entity';
import { User } from '../../../entities/user.entity';
import { UserBackground } from '../../../entities/user-background.entity';
import { VocabularyDateBackground } from '../../../entities/vocabulary-date-background.entity';
import { CreateVocabularyDateBackgrounds1796500000000 } from '../../../migrations/1796500000000-CreateVocabularyDateBackgrounds';
import { VocabularyDateBackgroundService } from './vocabulary-date-background.service';

describe('Vocabulary date backgrounds', () => {
  const date = '2026-11-30';
  const preset = '/uploads/preset.webp';
  const personal = '/uploads/user-backgrounds/owner.webp';
  let db: DataSource;
  let service: VocabularyDateBackgroundService;
  let first: User;
  let second: User;

  beforeAll(async () => {
    db = await new DataSource({
      type: 'better-sqlite3', database: ':memory:', synchronize: true,
      entities: [join(__dirname, '../../../entities/*.entity.ts')],
    }).initialize();
    const runner = db.createQueryRunner();
    await runner.query('DROP TABLE vocabulary_date_backgrounds');
    const migration = new CreateVocabularyDateBackgrounds1796500000000();
    await migration.up(runner);
    await migration.up(runner);
    await runner.release();
    const users = db.getRepository(User);
    first = await users.save(users.create({ fullName: 'First user' }));
    second = await users.save(users.create({ fullName: 'Second user' }));
    await db.getRepository(Background).save({ name: 'Preset', url: preset });
    await db.getRepository(UserBackground).save({ userId: first.id, name: 'Personal', url: personal });
    service = new VocabularyDateBackgroundService(db.getRepository(VocabularyDateBackground));
  });

  beforeEach(async () => { await db.getRepository(VocabularyDateBackground).clear(); });
  afterAll(async () => { if (db?.isInitialized) await db.destroy(); });

  it('persists and returns backgrounds only for the matching account and date', async () => {
    await service.save(first.id, date, personal);
    await service.save(second.id, date, preset);
    const groups = [{ date, count: 2 }, { date: '2026-11-29', count: 3 }];
    expect(await service.attachToGroups(first.id, groups)).toEqual([
      { ...groups[0], backgroundUrl: personal }, groups[1],
    ]);
    expect(await service.attachToGroups(second.id, groups)).toEqual([
      { ...groups[0], backgroundUrl: preset }, groups[1],
    ]);
  });

  it('imports a legacy background only when no saved choice or clear exists', async () => {
    await expect(service.save(first.id, date, preset, true)).resolves.toEqual({ date, backgroundUrl: preset });
    await service.save(first.id, date, personal);
    await expect(service.save(first.id, date, preset, true)).resolves.toEqual({ date, backgroundUrl: personal });
    await service.save(first.id, date, null);
    await expect(service.save(first.id, date, preset, true)).resolves.toEqual({ date, backgroundUrl: null });
    expect(await service.attachToGroups(first.id, [{ date }])).toEqual([{ date, backgroundUrl: null }]);
  });

  it('rejects invalid dates, unowned or unknown backgrounds, and invalid inputs', async () => {
    await expect(service.save(first.id, '2026-02-30', preset)).rejects.toThrow(BadRequestException);
    await expect(service.save(second.id, date, personal)).rejects.toThrow(BadRequestException);
    await expect(service.save(first.id, date, '/not-a-picker-item')).rejects.toThrow(BadRequestException);
    await expect(service.save(first.id, date, undefined)).rejects.toThrow(BadRequestException);
    await expect(service.save(first.id, date, null, 'true')).rejects.toThrow(BadRequestException);
  });
});
