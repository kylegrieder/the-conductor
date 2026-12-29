import { describe, expect, it } from 'vitest';

import { thunderCurve, thunderHides } from '../page/scene/big-thunder-track';
import { evenPace } from '../page/scene/even-pace';
import { trackSpots } from '../page/scene/matterhorn-track';
import { monorailCurve } from '../page/scene/monorail-line';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { railroadCurve } from '../page/scene/railroad-line';
import { RESORT } from './map-fixture';

describe('trees beside a track', () => {
    const crowns = plants(RESORT, createRandom(7)).filter(({ kind }) => kind === 'round');

    it.each([
        ['the railroad', railroadCurve(RESORT.railroad), () => false],
        ['the monorail', monorailCurve(RESORT), () => false],
        ['Big Thunder Mountain', thunderCurve(), thunderHides],
    ] as const)('leave room for the trains of %s', (_, line, isHidden) => {
        const curve = evenPace(line);
        const count = Math.ceil(curve.getLength() / 0.2);
        const track = Array.from({ length: count }, (__, i) => i / count)
            .filter((share) => !isHidden(share))
            .map((share) => curve.getPointAt(share));
        const hit = crowns.filter(({ x, z, size }) =>
            track.some((at) => Math.hypot(at.x - x, at.z - z) < 0.55 * size),
        );
        expect(hit).toEqual([]);
    });

    it('leave room for the bobsleds outside the Matterhorn', () => {
        const track = trackSpots().flatMap((spots) => spots.filter(({ outside }) => outside));
        const hit = crowns.filter(({ x, z, size }) =>
            track.some(({ at }) => Math.hypot(at.x - x, at.z - z) < 0.55 * size),
        );
        expect(hit).toEqual([]);
    });
});
