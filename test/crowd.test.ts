import { Vector2 } from 'three';
import { describe, expect, it } from 'vitest';

import { createCrowd, inDowntown, walkers, type Walker } from '../page/scene/crowd';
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

describe('walkers', () => {
    it('keeps people on paths and plazas', () => {
        const lost = people
            .slice(0, 500)
            .filter(({ from, to }) => !walkable(...from) || !walkable(...to));
        expect(lost).toEqual([]);
    });

    it('gathers park visitors near rides', () => {
        const zones = createZones(RESORT);
        const visitors = people.filter(({ downtown }) => !downtown);
        const near = visitors.filter(({ from }) => zones.nearest(...from).distance < 11);
        expect(near.length / visitors.length).toBeGreaterThan(0.8);
    });

    it('fills Main Street and Town Square, which have no rides', () => {
        const strolling = people.filter(({ from: [x, z] }) => Math.abs(x) < 4 && z > -28 && z < -8);
        expect(strolling.length / people.length).toBeGreaterThan(0.03);
    });

    it('sends some people to Downtown Disney, and only there', () => {
        const downtown = people.filter((walker: Walker) => walker.downtown);
        expect(downtown.length / people.length).toBeGreaterThan(0.08);
        expect(downtown.length / people.length).toBeLessThan(0.35);
        expect(
            downtown.filter(({ from, to }) => !inDowntown(...from) && !inDowntown(...to)),
        ).toEqual([]);
    });
});

describe('createCrowd', () => {
    it('fills the parks and Downtown Disney separately', () => {
        const crowd = createCrowd(RESORT, createUniforms(), createRandom(3), 2000);
        expect(crowd.showing()).toEqual({ parks: 0, downtown: 0 });
        crowd.setAmount(0, 0.5);
        expect(crowd.showing().parks).toBe(0);
        const half = crowd.showing().downtown;
        crowd.setAmount(0, 1);
        expect(half).toBeGreaterThan(0);
        expect(crowd.showing().downtown).toBeGreaterThan(half * 1.6);
    });
});
