import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { IS_PUBLIC, withoutLink, YEARS, yearsIn } from '../tools/time-machine';

const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');
const jobOf = (name: string) =>
    workflow.split(/\n(?= {4}\w[\w-]*:\n)/).find((job) => job.startsWith(`    ${name}:`)) ?? '';

describe('the switch for each year of the time machine', () => {
    it('leaves a year out of the live site until it is made public', () => {
        expect(jobOf('deploy')).toContain('firebase-tools');
        expect(jobOf('deploy')).not.toMatch(/VITE_DEV_TOOLS|every-year/);
        expect(yearsIn({}, 'production')).toEqual(YEARS.filter((year) => IS_PUBLIC[year]));
    });

    it('always builds every year into previews, and to be measured', () => {
        expect(jobOf('preview')).toContain("VITE_DEV_TOOLS: '1'");
        expect(yearsIn({ VITE_DEV_TOOLS: '1' }, 'production')).toEqual(YEARS);
        expect(yearsIn({}, 'every-year')).toEqual(YEARS);
    });

    it.each(YEARS)('takes the link to %s out of the menu, and nothing else', (year) => {
        const page = readFileSync('page/index.html', 'utf8');
        const without = withoutLink(page, year);
        expect(without).not.toContain(`/${year}/`);
        for (const other of YEARS) if (other !== year) expect(without).toContain(`/${other}/`);
        expect(page.length - without.length).toBeLessThan(90);
    });

    it('says so when the link has moved, instead of leaving it in', () => {
        expect(() => withoutLink('<a href="/1955/" class="new">1955</a>', '1955')).toThrow(
            'no link',
        );
    });
});
