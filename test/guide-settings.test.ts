import { describe, expect, it } from 'vitest';

import { readSettings, statusOf } from '../functions/src/guide/settings';

const claude = { rule: 'fdrl_a', organization: 'org-a', workspace: 'wrkspc_a' };
const stored = { open: true, siteKey: 'site-key', claude };

describe('the guide’s settings', () => {
    it('tells visitors only that it is open, and the public site key', () => {
        expect(statusOf(readSettings(stored))).toEqual({ open: true, siteKey: 'site-key' });
    });

    it.each([
        ['nothing is stored', undefined],
        ['it is switched off', { ...stored, open: false }],
        ['the site key is missing', { open: true, claude }],
        ['the Claude sign-in is missing', { open: true, siteKey: 'site-key' }],
        ['the workspace is missing', { ...stored, claude: { ...claude, workspace: '' } }],
    ])('stays closed when %s', (_name, data) => {
        expect(statusOf(readSettings(data))).toEqual({ open: false });
    });
});
