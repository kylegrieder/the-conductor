import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Plugin } from 'vite';

import { pageOf, PLACES, titleOf } from '../page/moment';

const SITE = 'https://disneyland.kyleg.net/';

function filled(page: string, tags: Readonly<Record<string, string>>): string {
    return Object.entries(tags).reduce((html, [name, content]) => {
        const tag = new RegExp(`(<meta\\s+property="${name}"\\s+content=")[^"]*`);
        if (!tag.test(html)) throw new Error(`The page has no ${name} tag to fill in`);
        return html.replace(tag, (_, start: string) => `${start}${content}`);
    }, page);
}

// The same page at one address for each picture, because what reads the tags runs no code.
export const sharePages = (): Plugin => ({
    name: 'share-pages',
    apply: 'build',
    async writeBundle({ dir = 'dist' }) {
        const page = await readFile(join(dir, 'index.html'), 'utf8');
        for (const { name, slug } of PLACES) {
            for (const light of ['day', 'night'] as const) {
                const path = pageOf(slug, light);
                const html = filled(page, {
                    'og:title': titleOf(name, light),
                    'og:image': `${SITE}share/${slug}-${light}.jpg`,
                    'og:url': `${SITE}${path}`,
                });
                await mkdir(join(dir, path), { recursive: true });
                await writeFile(join(dir, path, 'index.html'), html);
            }
        }
    },
});
