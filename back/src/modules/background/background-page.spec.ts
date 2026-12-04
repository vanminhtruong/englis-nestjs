import { BadRequestException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Background } from '../../entities/background.entity';
import { UserBackground } from '../../entities/user-background.entity';
import { UploadService } from '../../common/services/upload.service';
import { parseBackgroundPage, presetPreviewUrl } from './background-page';
import { BackgroundRepository } from './repositories/background.repository';
import { UserBackgroundService } from './services/user-background.service';

describe('Background picker pages', () => {
  let database: DataSource;
  let catalog: BackgroundRepository;

  beforeAll(async () => {
    database = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [Background],
      synchronize: true,
    }).initialize();
    const repository = database.getRepository(Background);
    catalog = new BackgroundRepository(repository);
    await repository.save(Array.from({ length: 47 }, (_, i) => ({
      name: 'Photo ' + i,
      url: 'https://images.unsplash.com/photo-' + i + '?w=1920&q=80',
      sortOrder: i,
      category: i < 23 ? 'nature' : 'city',
      isActive: i !== 46,
    })));
  });

  afterAll(async () => {
    if (database?.isInitialized) await database.destroy();
  });

  it('returns at most seven rows of three, with no duplicate IDs between pages', async () => {
    const pages = await Promise.all([1, 2, 3].map((page) => catalog.findPage(page)));
    expect(pages.map(({ items }) => items.length)).toEqual([21, 21, 4]);
    expect(pages.every(({ pageCount }) => pageCount === 3)).toBe(true);
    expect(new Set(pages.flatMap(({ items }) => items.map(({ id }) => id))).size).toBe(46);
    expect(pages[1].items[0].name).toBe('Photo 21');
  });

  it('filters before paginating and separates preview from the saved original', async () => {
    const { items, pageCount } = await catalog.findPage(2, 'nature');
    expect(pageCount).toBe(2);
    expect(items.map(({ name }) => name)).toEqual(['Photo 21', 'Photo 22']);
    expect(items[0].url).toContain('w=1920');
    expect(items[0].previewUrl).toContain('w=360');
    expect(presetPreviewUrl('/preset-backgrounds/easter-garden.webp')).toBe('/preset-backgrounds/thumbs/easter-garden.webp');
    expect(presetPreviewUrl('https://example.test/image.jpg')).toBeUndefined();
  });

  it('enforces valid page parameters and protects the empty selection case', async () => {
    expect(parseBackgroundPage()).toBe(1);
    expect(parseBackgroundPage('3')).toBe(3);
    for (const invalid of ['0', '-1', '2.5', '1000000', '1e2', '']) {
      expect(() => parseBackgroundPage(invalid)).toThrow(BadRequestException);
    }
    await expect(catalog.findPage(1, 'missing')).resolves.toEqual({ items: [], page: 1, pageCount: 1 });
  });

  it('scopes personal pages to the same signed-in account before applying the page offset', async () => {
    const findAndCount = jest.fn().mockResolvedValue([[], 24]);
    const service = new UserBackgroundService({ findAndCount } as unknown as Repository<UserBackground>, {} as UploadService);
    await expect(service.findMinePage('account-a', 2)).resolves.toEqual({ items: [], page: 2, pageCount: 2 });
    expect(findAndCount).toHaveBeenCalledWith({
      where: { userId: 'account-a' },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: 21,
      take: 21,
    });
  });
});
