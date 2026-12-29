import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { craggy, split } from '../page/scene/matterhorn-crags';
import { trackSpots } from '../page/scene/matterhorn-track';

const [a, b, c, d] = [
    new Vector3(0, 0, 0),
    new Vector3(1, 0.2, 0),
    new Vector3(0.1, 1.9, 0.3),
    new Vector3(1.1, 1.4, 0.2),
];
const along = (from: Vector3, to: Vector3) => (at: Vector3) =>
    Math.abs(from.distanceTo(at) + at.distanceTo(to) - from.distanceTo(to)) < 1e-6;
const keys = (points: readonly Vector3[]) =>
    [
        ...new Set(
            points.map((at) =>
                at
                    .toArray()
                    .map((n) => n.toFixed(5))
                    .join(),
            ),
        ),
    ].toSorted();

describe('the crags of the Matterhorn', () => {
    it('break a face into short pieces that cover all of it', () => {
        const area = ([p, q, r]: readonly [Vector3, Vector3, Vector3]) =>
            q.clone().sub(p).cross(r.clone().sub(p)).length() / 2;
        const pieces = split([a, b, c]);
        expect(pieces.reduce((sum, piece) => sum + area(piece), 0)).toBeCloseTo(area([a, b, c]));
        for (const [p, q, r] of pieces)
            expect(Math.max(p.distanceTo(q), q.distanceTo(r), r.distanceTo(p))).toBeLessThan(0.25);
    });

    it('split the side that two faces share in the same places', () => {
        const shared = [split([a, b, c]), split([d, c, b])].map((pieces) =>
            keys(pieces.flat().filter(along(b, c))),
        );
        expect(shared[0]?.length).toBeGreaterThan(4);
        expect(shared[0]).toEqual(shared[1]);
    });

    it('leave the rock beside a track where it is', () => {
        for (const { at } of trackSpots().flat()) expect(craggy(at, 9, []).distanceTo(at)).toBe(0);
    });
});
