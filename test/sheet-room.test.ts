import { describe, expect, it } from 'vitest';

import { sheetRoom } from '../page/sheet-room';

describe('sheetRoom', () => {
    it('lifts the sheet clear of the on-screen keyboard', () => {
        expect(sheetRoom(800, { height: 450, offsetTop: 0 })).toEqual({
            covered: 350,
            room: 450,
        });
        // The browser may also scroll the visible part down to the focused input.
        expect(sheetRoom(800, { height: 450, offsetTop: 200 }).covered).toBe(150);
        expect(sheetRoom(800, { height: 800, offsetTop: 20 }).covered).toBe(0);
    });
});
