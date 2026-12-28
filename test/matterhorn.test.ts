import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { evenPace } from '../page/scene/even-pace';
import { createUniforms } from '../page/scene/materials';
import { matterhornGeometry } from '../page/scene/matterhorn';
import { FOOT, rockAt } from '../page/scene/matterhorn-rock';
import { MATTERHORN_SLEDS, SLED } from '../page/scene/matterhorn-sleds';
import {
    MATTERHORN_SIDES,
    isOutside,
    matterhornCurve,
    metresUp,
} from '../page/scene/matterhorn-track';
import { createTracks } from '../page/scene/tracks';
import { createWhirls } from '../page/scene/whirl';
import { WHIRLS } from '../page/scene/whirling-rides';
import { RESORT } from './map-fixture';

const curves = MATTERHORN_SIDES.map((side) => ({ side, curve: evenPace(matterhornCurve(side)) }));
const spots = (side: (typeof MATTERHORN_SIDES)[number], gap = 0.1) => {
    const curve = evenPace(matterhornCurve(side));
    const long = curve.getLength();
    const count = Math.ceil(long / gap);
    return Array.from({ length: count }, (_, i) => ({
        along: (i / count) * long,
        at: curve.getPointAt(i / count),
        ahead: curve.getTangentAt(i / count),
    }));
};
const height = metresUp;

describe.each(curves)('the $side track of the Matterhorn', ({ side, curve }) => {
    const track = spots(side);

    it('is one closed circuit as long as the real one', () => {
        expect(curve.closed).toBe(true);
        // The real two are 2,134 and 2,037 feet, which is 65 and 62 units.
        expect(curve.getLength()).toBeGreaterThan(60);
        expect(curve.getLength()).toBeLessThan(70);
    });

    it('never turns back or kinks', () => {
        track.forEach(({ ahead, along }, i) => {
            const next = track[(i + 1) % track.length]?.ahead ?? ahead;
            expect(ahead.angleTo(next), `at ${along}`).toBeLessThan(0.62);
        });
    });

    it('climbs once, by its lift, and runs down to the water and the station', () => {
        const heights = track.map(({ at }) => height(at.y));
        const top = heights.indexOf(Math.max(...heights));
        expect(heights[top]).toBeGreaterThan(15);
        expect(heights[top]).toBeLessThan(21);
        expect(track[top]?.along).toBeLessThan(curve.getLength() * 0.3);
        // Coasting, it never rises by more than its speed can carry it
        let lowest = Infinity;
        heights.slice(top).forEach((up) => {
            lowest = Math.min(lowest, up);
            expect(up - lowest).toBeLessThan(2.2);
        });
        expect(Math.max(...heights.slice(-8), ...heights.slice(0, 30))).toBeLessThan(0.7);
    });

    it('has no slope steeper than a bobsled run', () => {
        for (const { ahead, along } of track)
            expect(Math.abs(ahead.y), `at ${along}`).toBeLessThan(0.62);
    });
});

describe('the two tracks of the Matterhorn', () => {
    it('cross with room for a sled between them', () => {
        const all = curves.flatMap(({ side, curve }) =>
            spots(side).map((spot) => ({ ...spot, side, long: curve.getLength() })),
        );
        all.forEach((a, i) => {
            for (const b of all.slice(i + 1)) {
                const apart = Math.abs(a.along - b.along);
                if (a.side === b.side && Math.min(apart, a.long - apart) < 0.9) continue;
                const [flat, up] = [
                    Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z),
                    Math.abs(a.at.y - b.at.y),
                ];
                if (flat < 0.1)
                    expect(up, `${a.side} ${a.along} and ${b.side} ${b.along}`).toBeGreaterThan(
                        SLED.high,
                    );
            }
        });
    });

    it('leave no odd pieces to the other coasters', () => {
        const near = RESORT.coasters.filter((line) =>
            line.some(
                (x, i) =>
                    i % 2 === 0 &&
                    Math.hypot(x - 10.7, (line[i + 1] ?? 0) + 44.1) < 4 &&
                    (line[i + 1] ?? 0) > -50,
            ),
        );
        expect(near).toEqual([]);
        expect(createTracks(RESORT, createUniforms()).object.children.length).toBeGreaterThan(5);
    });
});

describe('the rock of the Matterhorn', () => {
    const position = matterhornGeometry().getAttribute('position');
    const corner = (i: number) =>
        new Vector3().fromBufferAttribute(position, i).add(new Vector3(FOOT[0], 0, FOOT[1]));
    const faces = Array.from({ length: position.count / 3 }, (_, i) =>
        [0, 1, 2].map((k) => corner(i * 3 + k)),
    );

    it.each(MATTERHORN_SIDES)('has an opening wherever the %s track goes in or out', (side) => {
        for (const { at, along } of spots(side, 0.05)) {
            const seat = at.clone().setY(at.y + SLED.high / 2);
            const hit = faces.some((face) => {
                const middle = face
                    .reduce((sum, each) => sum.add(each), new Vector3())
                    .divideScalar(3);
                return middle.distanceTo(seat) < 0.045;
            });
            expect(hit, `at ${along}`).toBe(false);
        }
    });

    it.each(MATTERHORN_SIDES)('covers the %s track where it is out of sight', (side) => {
        for (const { at, along } of spots(side)) {
            const above = rockAt(at.x, at.z) - at.y;
            if (isOutside(side, along)) expect(above, `open at ${along}`).toBeLessThan(0.02);
        }
        const covered = spots(side).filter(({ along }) => !isOutside(side, along));
        const under = covered.filter(({ at }) => rockAt(at.x, at.z) > at.y + SLED.high);
        expect(under.length / covered.length).toBeGreaterThan(0.93);
    });
});

describe('the bobsleds', () => {
    const rides = createWhirls([MATTERHORN_SLEDS], createUniforms());
    const part = (name: string) => {
        const mesh = rides.object.getObjectByName(name);
        if (!(mesh instanceof InstancedMesh)) throw new Error(`No ${name}`);
        return mesh;
    };
    const { long, trains, apart } = SLED;
    const placesAt = (seconds: number) => {
        rides.move(seconds);
        const hulls = part('bobsleds');
        return Array.from({ length: hulls.count }, (_, i) => {
            const matrix = new Matrix4();
            hulls.getMatrixAt(i, matrix);
            return matrix;
        });
    };
    const middle = (matrix: Matrix4) => new Vector3().setFromMatrixPosition(matrix);

    it('run on both tracks, in pairs of the same colour, with several colours about', () => {
        expect(WHIRLS).toContain(MATTERHORN_SLEDS);
        expect(part('bobsleds').count).toBe(MATTERHORN_SIDES.length * trains * 2);
        const { colours = [] } = MATTERHORN_SLEDS.parts[0] ?? {};
        colours.forEach((colour, i) => expect(colour).toBe(colours[i - (i % 2)]));
        expect(new Set(colours).size).toBe(3);
        expect(colours[0]).not.toBe(colours[2]);
    });

    it('keep a safe way behind each other and beside the other track', () => {
        for (let at = 0; at < 80; at += 0.4) {
            const places = placesAt(at).map(middle);
            places.forEach((here, i) => {
                places.slice(i + 1).forEach((there, j) => {
                    const coupled = i % 2 === 0 && j === 0;
                    const gap = here.distanceTo(there);
                    if (coupled) {
                        expect(gap).toBeGreaterThan(long * 0.9);
                        expect(gap).toBeLessThan(apart * 1.04);
                    } else expect(gap, `${i} and ${i + j + 1} at ${at}`).toBeGreaterThan(0.12);
                });
            });
            for (let i = 2; i < places.length; i += 2) {
                if (i === trains * 2) continue;
                const [front, behind] = [places[i - 2], places[i]];
                if (front && behind && Math.abs(front.y - behind.y) < 0.1)
                    expect(front.distanceTo(behind)).toBeGreaterThan(long * 1.2);
            }
        }
    });

    it('go nose first, without a jump', () => {
        let before = placesAt(30);
        for (let at = 30 + 1 / 30; at < 95; at += 1 / 30) {
            const after = placesAt(at);
            after.forEach((matrix, i) => {
                const from = before[i];
                if (!from) return;
                const step = middle(matrix).sub(middle(from));
                expect(step.length()).toBeLessThan(0.12);
                expect(step.length()).toBeGreaterThan(0.005);
                const nose = new Vector3(1, 0, 0).transformDirection(matrix);
                expect(step.normalize().dot(nose)).toBeGreaterThan(0.85);
            });
            before = after;
        }
    });
});
