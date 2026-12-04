import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Background } from '../../../entities/background.entity';
import { UserBackground } from '../../../entities/user-background.entity';
import { normalizePresetUrl } from '../../background/preset-backgrounds';
import { VocabularyDateBackground } from '../../../entities/vocabulary-date-background.entity';

@Injectable()
export class VocabularyDateBackgroundService {
  constructor(
    @InjectRepository(VocabularyDateBackground)
    private readonly settings: Repository<VocabularyDateBackground>,
  ) {}

  async attachToGroups<T extends { date: string }>(userId: string, groups: T[]) {
    if (!groups.length) return groups;
    const saved = await this.settings.findBy({ userId });
    const byDate = new Map(saved.map(({ date, backgroundUrl }) => [date, backgroundUrl]));
    return groups.map((group) => byDate.has(group.date)
      ? { ...group, backgroundUrl: byDate.get(group.date) }
      : group);
  }

  async save(userId: string, date: string, value: unknown, onlyIfMissing: unknown = false) {
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + 'T00:00:00Z') : null;
    if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new BadRequestException('Use a valid date in YYYY-MM-DD format');
    }
    if (typeof onlyIfMissing !== 'boolean' || (onlyIfMissing && value === null) ||
        (value !== null && (typeof value !== 'string' || !value.trim() || value.length > 2048))) {
      throw new BadRequestException('Invalid date group background');
    }

    const key = { userId, date };
    if (onlyIfMissing) {
      const existing = await this.settings.findOneBy(key);
      if (existing) return { date, backgroundUrl: existing.backgroundUrl };
    }

    const backgroundUrl = typeof value === 'string' ? normalizePresetUrl(value.trim()) : null;
    if (backgroundUrl) {
      const manager = this.settings.manager;
      const [preset, personal] = await Promise.all([
        manager.getRepository(Background).existsBy({ url: backgroundUrl, isActive: true }),
        manager.getRepository(UserBackground).existsBy({ url: backgroundUrl, userId }),
      ]);
      if (!preset && !personal) {
        throw new BadRequestException('Select a background from your library or the preset catalog');
      }
    }

    const row = { ...key, backgroundUrl };
    if (onlyIfMissing) {
      await this.settings.createQueryBuilder().insert().values(row).orIgnore().execute();
      const current = await this.settings.findOneByOrFail(key);
      return { date, backgroundUrl: current.backgroundUrl };
    }
    await this.settings.upsert(row, ['userId', 'date']);
    return { date, backgroundUrl };
  }
}
