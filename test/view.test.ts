import { describe, expect, it } from 'vitest';

import { chooseView, DEFAULT_VIEW } from '../page/view';

describe('chooseView', () => {
    it('opens on the park', () => {
        expect(chooseView('', true)).toEqual({ view: 'park', note: '' });
    });

    it('follows the address', () => {
        expect(chooseView('?view=park', true).view).toBe('park');
        expect(chooseView('?view=list', true).view).toBe('list');
    });

    it('uses the default for anything else', () => {
        expect(chooseView('', true).view).toBe(DEFAULT_VIEW);
        expect(chooseView('?view=castle', true).view).toBe(DEFAULT_VIEW);
    });

    it('gives the list and says why when 3D is missing', () => {
        expect(chooseView('?view=park', false)).toEqual({
            view: 'list',
            note: "This browser can't show the 3D park, so here are the waits as a list.",
        });
    });

    it('says nothing when the list was asked for', () => {
        expect(chooseView('?view=list', false)).toEqual({ view: 'list', note: '' });
    });
});
