import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { hasTimeMachine, IS_PUBLIC, withoutLink } from '../tools/time-machine';

const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');
const jobOf = (name: string) =>
    workflow.split(/\n(?= {4}\w[\w-]*:\n)/).find((job) => job.startsWith(`    ${name}:`)) ?? '';

describe('the switch for the park of 1955', () => {
    it('leaves it out of the live site until it is made public', () => {
        expect(jobOf('deploy')).toContain('firebase-tools');
        expect(jobOf('deploy')).not.toMatch(/VITE_DEV_TOOLS|1955/);
        expect(hasTimeMachine({}, 'production')).toBe(IS_PUBLIC);
    });

    it('always builds it into previews', () => {
        expect(jobOf('preview')).toContain("VITE_DEV_TOOLS: '1'");
        expect(hasTimeMachine({ VITE_DEV_TOOLS: '1' }, 'production')).toBe(true);
    });

    it('builds it to be measured', () => {
        expect(hasTimeMachine({}, 'with-1955')).toBe(true);
    });

    it('takes the link out of the menu, and nothing else', () => {
        const page = readFileSync('page/index.html', 'utf8');
        const without = withoutLink(page);
        expect(without).not.toContain('/1955/');
        expect(without).not.toContain('Time machine');
        expect(page.length - without.length).toBeLessThan(90);
    });

    it('says so when the link has moved, instead of leaving it in', () => {
        expect(() => withoutLink('<a href="/1955/" class="new">1955</a>')).toThrow('no link');
    });
});
