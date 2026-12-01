import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Background } from '../../../entities/background.entity';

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
