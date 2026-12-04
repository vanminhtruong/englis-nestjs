import { Injectable } from '@nestjs/common';
import { BackgroundRepository } from '../repositories/background.repository';
import { BackgroundCategoryRepository } from '../repositories/background-category.repository';
import { Background } from '../../../entities/background.entity';
import { BackgroundCategory } from '../../../entities/background-category.entity';

@Injectable()
export class BackgroundService {
    constructor(
        private readonly backgroundRepository: BackgroundRepository,
        private readonly categoryRepository: BackgroundCategoryRepository,
    ) { }

    // Background methods
    async findAll(): Promise<Background[]> {
        return this.backgroundRepository.findAll();
    }

    async findByCategory(category: string): Promise<Background[]> {
        return this.backgroundRepository.findByCategory(category);
    }

    findPage(page: number, category?: string) {
        return this.backgroundRepository.findPage(page, category);
    }

    async upsertMany(backgrounds: Partial<Background>[]): Promise<void> {
        return this.backgroundRepository.upsertMany(backgrounds);
    }

    // Category methods
    async getCategories(): Promise<BackgroundCategory[]> {
        return this.categoryRepository.findAll();
    }

    async upsertCategories(categories: Partial<BackgroundCategory>[]): Promise<void> {
        return this.categoryRepository.upsertMany(categories);
    }
}
