import { Vector2 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Flat } from '../page/map/types';
import { createCrowd, inDowntown, walkers } from '../page/scene/crowd';
import { createUniforms } from '../page/scene/materials';
import { contains, ring, segments } from '../page/scene/outline';
import { createRandom } from '../page/scene/random';
import { createZones } from '../page/scene/zones';
import { RESORT } from './map-fixture';

const people = walkers(RESORT, createRandom(3), 2000);
const plazas = RESORT.plazas.map(ring);
const paths = RESORT.paths.flatMap(segments);

function offPath(x: number, z: number): number {
    const point = new Vector2(x, z);
    return Math.min(
        ...paths.map(([from, to]) => {
            const along = to.clone().sub(from);
            const share = point.clone().sub(from).dot(along) / Math.max(along.lengthSq(), 1e-9);
            const nearest = from.clone().addScaledVector(along, Math.min(Math.max(share, 0), 1));
            return nearest.distanceTo(point);
        }),
    );
}
const walkable = (x: number, z: number) =>
    offPath(x, z) < 0.4 || plazas.some((plaza) => contains(plaza, x, z));

const inside = (shapes: readonly { readonly outline: Flat }[], x: number, z: number) =>
    shapes.some(({ outline }) => contains(ring(outline), x, z));
const wet = (x: number, z: number) =>
    RESORT.water.some(
        ({ outline, holes }) =>
            contains(ring(outline), x, z) && !holes.some((hole) => contains(ring(hole), x, z)),
    );

describe('walkers', () => {
    it('cross water only on a bridge', () => {
        const swimming = people.filter(({ from, to }) =>
            [0, 0.25, 0.5, 0.75, 1].some((t) => {
                const [x, z] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
                return wet(x, z) && !inside(RESORT.bridges, x, z);
            }),
        );
        expect(swimming).toEqual([]);
    });

    it('keeps people on paths and plazas', () => {
        const lost = people
            .slice(0, 500)
            .filter(({ from, to }) => !walkable(...from) || !walkable(...to));
        expect(lost).toEqual([]);
    });

    it('gathers park visitors near rides', () => {
        const zones = createZones(RESORT);
        const visitors = people.filter(({ place }) => place !== 'downtown');
        const near = visitors.filter(({ from }) => zones.nearest(...from).distance < 11);
        expect(near.length / visitors.length).toBeGreaterThan(0.8);
    });

    it('fills Main Street and Town Square, which have no rides', () => {
        const strolling = people.filter(({ from: [x, z] }) => Math.abs(x) < 4 && z > -28 && z < -8);
        expect(strolling.length / people.length).toBeGreaterThan(0.03);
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
    const crowd = createCrowd(RESORT, createUniforms(), createRandom(3), 2000);
    const empty = { dl: 0, dca: 0, gates: 0, downtown: 0 };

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

    it('has people for every place', () => {
        crowd.setAmount({ dl: 1, dca: 1, gates: 1, downtown: 1 });
        const { dl, dca, gates, downtown } = crowd.showing();
        expect(Math.min(dl, dca, gates, downtown)).toBeGreaterThan(30);
        expect(dl + dca + gates + downtown).toBe(2000);
    });
});
