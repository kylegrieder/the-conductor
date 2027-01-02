import { describe, expect, it } from 'vitest';

import { NOISES_2001 } from '../page/2001/noises';
import { noisesAt, type Ear } from '../page/listening';

const at = (x: number, z: number, distance = 20): Ear => ({ x, z, distance, turn: 0 });
const now = (crowd: number) => ({
    ...{ crowds: { dl: crowd, dca: crowd }, downtown: crowd, rides: [] },
    openShare: crowd > 0 ? 1 : 0,
});
const heard = (ear: Ear, crowd = 0.6) =>
    noisesAt(ear, now(crowd), [], NOISES_2001).map(({ recording }) => recording);

describe('the park noise of 2001', () => {
    it('has the coaster, the screams and the sea at Paradise Pier', () => {
        const pier = heard(at(-28, 47));
        for (const recording of ['coaster', 'screams', 'seaside', 'crowd'])
            expect(pier).toContain(recording);
    });

    it('has screams at Maliboomer, which no list of today has', () => {
        expect(heard(at(-38, 42))).toContain('screams');
    });

    it('has nobody screaming where the Tower of Terror was yet to be built', () => {
        expect(heard(at(16, 21))).not.toContain('screams');
    });

    it('falls silent once the parks have closed', () => {
        expect(heard(at(-28, 47), 0)).toEqual([]);
    });
});
