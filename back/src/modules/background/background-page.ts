import { BadRequestException } from '@nestjs/common';

import { repairedPresets } from './preset-backgrounds';

const localPresetUrls = new Set(repairedPresets.map(({ url }) => url));

export const BACKGROUND_PAGE_SIZE = 21;

export function parseBackgroundPage(value?: string): number {
    if (value === undefined) return 1;
    if (typeof value !== 'string' || !/^[1-9]\d{0,5}$/.test(value)) {
        throw new BadRequestException('Invalid background page');
    }
    return Number(value);
}

export function backgroundPage<T>(items: T[], total: number, page: number) {
    return { items, page, pageCount: Math.max(1, Math.ceil(total / BACKGROUND_PAGE_SIZE)) };
}

// Only known Unsplash CDN URLs are resized; other origins and applied URLs stay intact.
export function presetPreviewUrl(value: string): string | undefined {
    if (localPresetUrls.has(value)) {
        return value.replace(/^\/preset-backgrounds\/([a-z0-9-]+)\.webp$/, '/preset-backgrounds/thumbs/$1.webp');
    }
    try {
        const url = new URL(value);
        if (url.origin !== 'https://images.unsplash.com' || url.username || url.password) return;
        url.searchParams.set('w', '360');
        url.searchParams.set('q', '78');
        url.searchParams.set('auto', 'format');
        return url.href;
    } catch {
        return;
    }
}
