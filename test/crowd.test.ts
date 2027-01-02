import { Vector2 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Flat } from '../page/map/types';
import { createCrowd, createCrowdMaterial } from '../page/scene/crowd';
import { inDowntown, islandOutline, openShare, walkers, planCrowd } from '../page/scene/crowd-plan';
import { createUniforms } from '../page/scene/materials';
import { contains, extent, ring, segments } from '../page/scene/outline';
import { hotelPaths, hotelPlazas, onHotelGrounds } from '../page/scene/resort-grounds';
import { EXTRA_WALKS, raisedAt, raisedFootprints } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { HOTEL_PATH, PATH_WIDTH } from '../page/scene/walkways';
import { ROPE_BRIDGES } from '../page/scene/waterfront-ways';
import { createZones } from '../page/scene/zones';
import { bigCrowd } from './big-crowd';
import { RESORT } from './map-fixture';

const people = walkers(RESORT, createRandom(3), 2000);
const plazas = [...RESORT.plazas, ...hotelPlazas(RESORT)].map(ring);
const paths = [
    ...RESORT.paths.map((path) => ({ path, width: PATH_WIDTH })),
    ...hotelPaths(RESORT).map((path) => ({ path, width: HOTEL_PATH })),
    ...EXTRA_WALKS.map(({ line, width = PATH_WIDTH }) => ({ path: line.flat(), width })),
].flatMap(({ path, width }) => segments(path).map((ends) => ({ ends, width })));

// How far a point is past the side of the nearest path
function offPath(x: number, z: number): number {
    const point = new Vector2(x, z);
    return Math.min(
        ...paths.map(({ ends: [from, to], width }) => {
            const along = to.clone().sub(from);
            const share = point.clone().sub(from).dot(along) / Math.max(along.lengthSq(), 1e-9);
            const nearest = from.clone().addScaledVector(along, Math.min(Math.max(share, 0), 1));
            return nearest.distanceTo(point) - width / 2;
        }),
    );
}
const walkable = (x: number, z: number) =>
    offPath(x, z) < 0.05 ||
    // People at the edge of a plaza may stand an arm's length past it
    [-0.2, 0, 0.2].some((step) =>
        plazas.some((plaza) => contains(plaza, x + step, z) || contains(plaza, x, z + step)),
    );

interface Shape {
    readonly outline: Flat;
    readonly holes?: readonly Flat[];
}
const outlines = (shapes: readonly Shape[]) =>
    shapes.map(({ outline, holes = [] }) => ({
        shore: ring(outline),
        islands: holes.map(ring),
        box: extent(ring(outline)),
    }));
const within = (shapes: ReturnType<typeof outlines>, x: number, z: number) =>
    shapes.some(
        ({ shore, islands, box: { x0, x1, z0, z1 } }) =>
            x >= x0 &&
            x <= x1 &&
            z >= z0 &&
            z <= z1 &&
            contains(shore, x, z) &&
            !islands.some((island) => contains(island, x, z)),
    );
const decks = raisedFootprints().map((outline) => ({ outline }));
const [water, bridges] = [outlines(RESORT.water), outlines([...RESORT.bridges, ...decks])];

describe('walkers', () => {
    it('cross water only on a bridge', () => {
        const swimming = people.filter(({ from, to }) =>
            Array.from({ length: 41 }, (_, i) => i / 40).some((t) => {
                const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
                return within(water, x, z) && !within(bridges, x, z) && raisedAt(x, z) === 0;
            }),
        );
        expect(swimming).toEqual([]);
    });

    it('keeps people on paths and plazas', () => {
        const lost = people.filter(({ from, to }) => !walkable(...from) || !walkable(...to));
        expect(lost).toEqual([]);
    });

    it('gathers park visitors near rides', () => {
        const zones = createZones(RESORT);
        const visitors = people.filter(({ place }) => place !== 'downtown');
        const near = visitors.filter(({ from }) => zones.nearest(...from).distance < 11);
        expect(near.length / visitors.length).toBeGreaterThan(0.8);
    });

    it('fills Main Street and Town Square, which have no rides', () => {
        const strolling = bigCrowd.filter(
            ({ from: [x, z] }) => Math.abs(x) < 4 && z > -28 && z < -8,
        );
        expect(strolling.length / bigCrowd.length).toBeGreaterThan(0.03);
    });

    it('sends guests round the hotels and the west of Downtown Disney', () => {
        const west = people.filter(({ from }) => onHotelGrounds(...from));
        const gardens = west.filter(({ from: [x] }) => x < -62);
        expect(west.length / people.length).toBeGreaterThan(0.06);
        expect(gardens.length / people.length).toBeGreaterThan(0.015);
    });

    it('sends some people to Downtown Disney, and only there', () => {
        const downtown = people.filter(({ place }) => place === 'downtown');
        expect(downtown.length / people.length).toBeGreaterThan(0.08);
        expect(downtown.length / people.length).toBeLessThan(0.35);
        expect(
            downtown.filter(({ from, to }) => !inDowntown(...from) && !inDowntown(...to)),
        ).toEqual([]);
    });
});

describe('createCrowd', () => {
    // About 80 of these are on the island, the emptiest place, and chance moves that by 9 or so
    const crowd = createCrowd(createCrowdMaterial(createUniforms()), planCrowd(RESORT, 3, 5000));
    const empty = { dl: 0, dca: 0, gates: 0, downtown: 0, island: 0, redwood: 0 };

    it('starts empty', () => {
        expect(crowd.showing()).toEqual(empty);
    });

    it('fills each place separately', () => {
        crowd.setAmount({ ...empty, dl: 0.5 });
        const half = crowd.showing();
        expect(half).toEqual({ ...empty, dl: half.dl });
        crowd.setAmount({ ...empty, dl: 1 });
        expect(half.dl).toBeGreaterThan(0);
        expect(crowd.showing().dl).toBeGreaterThan(half.dl * 1.6);
    });

    it('empties Tom Sawyer Island while it is closed, and fills it again', () => {
        const id = '07952343-3498-404b-8337-734de9a185c1';
        const shore = ring(islandOutline(RESORT));
        const there = people.filter(({ place }) => place === 'island');
        expect(there.length).toBeGreaterThan(10);
        const astray = people.filter(
            ({ from, to, place }) =>
                (contains(shore, ...from) && contains(shore, ...to)) !== (place === 'island'),
        );
        expect(astray.length).toBeLessThan(there.length * 0.1);
        crowd.setAmount({
            ...empty,
            dl: 1,
            island: openShare('island', [{ id, kind: 'closed' }], 1),
        });
        expect(crowd.showing().island).toBe(0);
        expect(crowd.showing().dl).toBeGreaterThan(0);
        crowd.setAmount({
            ...empty,
            dl: 1,
            island: openShare('island', [{ id, kind: 'open' }], 1),
        });
        expect(crowd.showing().island).toBeGreaterThan(5);
    });

    it('empties the Redwood Creek Challenge Trail while it is closed, and fills it again', () => {
        const id = 'c9803366-6f37-4406-82af-7692357e3ca9';
        const withTrail = (kind: 'open' | 'closed') =>
            crowd.setAmount({ ...empty, dca: 1, redwood: openShare('redwood', [{ id, kind }], 1) });
        withTrail('closed');
        expect(crowd.showing().redwood).toBe(0);
        expect(crowd.showing().dca).toBeGreaterThan(0);
        withTrail('open');
        expect(crowd.showing().redwood).toBeGreaterThan(5);
    });

    it('counts the rope bridges as the trail, and the way past it as the park', () => {
        const middles = planCrowd(RESORT, 3, 9000).stops.flatMap((trip) =>
            trip.slice(1).flatMap(({ spot: to }, i) => {
                const start = trip[i];
                if (!start) return [];
                const { spot: from, place } = start;
                return [{ x: (from[0] + to[0]) / 2, z: (from[1] + to[1]) / 2, place }];
            }),
        );
        const near = (x: number, z: number, reach: number) =>
            middles.filter((at) => Math.hypot(at.x - x, at.z - z) < reach);
        const onBridges = ROPE_BRIDGES.flatMap(({ line: [from, to] }) =>
            from && to ? near((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0.5) : [],
        );
        expect(onBridges.length).toBeGreaterThan(0);
        expect(onBridges.every(({ place }) => place === 'redwood')).toBe(true);
        const passing = [near(-21.65, 23, 0.6), near(-20.2, 25.6, 0.6)].flat();
        expect(passing.length).toBeGreaterThan(0);
        expect(passing.every(({ place }) => place === 'dca')).toBe(true);
    });

    it('gathers guests around the longer waits without emptying the park as a whole', () => {
        const waits = RESORT.rides.map(({ id }, i) => {
            return { id, kind: 'wait', minutes: 5 + ((i * 25) % 70) } as const;
        });
        crowd.setAmount({ ...empty, dl: 1, dca: 1 });
        const full = crowd.showing();
        crowd.setAmount({ ...empty, dl: 0.7, dca: 0.7 }, waits);
        const { dl, dca } = crowd.showing();
        expect((dl + dca) / (full.dl + full.dca)).toBeCloseTo(0.7, 1);
    });

    it('has people for every place', () => {
        crowd.setAmount({ dl: 1, dca: 1, gates: 1, downtown: 1, island: 1, redwood: 1 });
        const there = Object.values(crowd.showing());
        expect(there).toHaveLength(6);
        expect(Math.min(...there)).toBeGreaterThan(10);
        expect(there.reduce((sum, some) => sum + some, 0)).toBe(5000);
    });
});
