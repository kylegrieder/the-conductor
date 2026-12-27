import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

const ASSETS = 'dist/assets';
// The park itself takes about 537,000 of this, and Mickey's drawings the rest.
const LIMIT = 570_000;

// Needs a fresh build, which the ordinary test run does not make.
describe.skipIf(!process.env.CHECK_BUILD)('the built page', () => {
    const files = existsSync(ASSETS) ? readdirSync(ASSETS) : [];
    const code = files.filter((file) => /\.(js|css|json)$/.test(file));
    const read = (file: string) => readFileSync(`${ASSETS}/${file}`);

    it('keeps the park within its download budget', () => {
        // The host may send drawings as they are, without packing them.
        const drawings = files.filter((file) => file.endsWith('.bin'));
        const total =
            code.reduce((sum, file) => sum + gzipSync(read(file)).length, 0) +
            drawings.reduce((sum, file) => sum + read(file).length, 0);
        expect(drawings.length).toBe(1);
        expect(code.length).toBeGreaterThan(1);
        expect(total).toBeLessThan(LIMIT);
    });

    it('leaves no trace of the developer tools', () => {
        const all = [...files.map((file) => `${ASSETS}/${file}`), 'dist/index.html'];
        for (const path of all) {
            expect(path).not.toMatch(/dev-tools|dev-panel/i);
            expect(readFileSync(path, 'utf8')).not.toMatch(
                /conductor-dev|Developer tools|VITE_DEV/i,
            );
        }
    });

    it('leaves the 3D code out of the list view', () => {
        const page = readFileSync('dist/index.html', 'utf8');
        const first = code.filter((file) => page.includes(file) && file.endsWith('.js'));
        expect(first.length).toBeGreaterThan(0);
        for (const file of first) expect(read(file).toString()).not.toContain('WebGLRenderer');
    });
});
