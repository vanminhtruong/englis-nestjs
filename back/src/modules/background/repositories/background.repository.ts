import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Background } from '../../../entities/background.entity';

import { BACKGROUND_PAGE_SIZE, backgroundPage, presetPreviewUrl } from '../background-page';

@Injectable()
export class BackgroundRepository {
    constructor(
        @InjectRepository(Background)
        private readonly repository: Repository<Background>,
    ) { }

    async findAll(): Promise<Background[]> {
        return this.repository.find({
            where: { isActive: true },
            order: { sortOrder: 'ASC', createdAt: 'DESC' },
        });
    }

    async findByCategory(category: string): Promise<Background[]> {
        return this.repository.find({
            where: { isActive: true, category },
            order: { sortOrder: 'ASC' },
        });
    }

    async findPage(page: number, category?: string) {
        const [rows, total] = await this.repository.findAndCount({
            where: { isActive: true, ...(category && category !== 'all' ? { category } : {}) },
            order: { sortOrder: 'ASC', createdAt: 'DESC', id: 'ASC' },
            skip: (page - 1) * BACKGROUND_PAGE_SIZE,
            take: BACKGROUND_PAGE_SIZE,
            select: { id: true, name: true, url: true, category: true, icon: true },
        });
        return backgroundPage(rows.map(({ id, name, url, category, icon }) => ({
            id, name, url, category, icon, previewUrl: presetPreviewUrl(url),
        })), total, page);
    }

    async create(data: Partial<Background>): Promise<Background> {
        const background = this.repository.create(data);
        return this.repository.save(background);
    }

    async upsertMany(backgrounds: Partial<Background>[]): Promise<void> {
        for (const bg of backgrounds) {
            const existing = await this.repository.findOne({ where: { url: bg.url } });
            if (existing) {
                await this.repository.update(existing.id, bg);
            } else {
                await this.create(bg);
            }
        }
    }
}
