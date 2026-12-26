import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { clearWalks, standsAt, walkers, type Walker } from '../page/scene/crowd';
import { onHollywood } from '../page/scene/hollywood-ground';
import { createHollywood, hollywoodFootprints } from '../page/scene/hollywood-land';
import { HOLLYWOOD_WALKS } from '../page/scene/hollywood-walks';
import { keepsOffRails } from '../page/scene/keep-off-rails';
import { createUniforms } from '../page/scene/materials';
import { createMonorail } from '../page/scene/monorail';
import { createProps } from '../page/scene/props';
import { createRandom } from '../page/scene/random';
import { toGeometry } from '../page/scene/triangle-list';
import { TROLLEY_CURVE, TROLLEY_LENGTH, TROLLEY_WAITS } from '../page/scene/trolley-line';
import { RESORT } from './map-fixture';
import { insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const scenery = sceneryOf(
    createHollywood(uniforms),
    createProps(RESORT, uniforms),
    mapped,
    createBridges(RESORT, uniforms),
    createMonorail(RESORT, uniforms).object,
);
const solid = insideAny(hollywoodFootprints());
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
// The page's own crowd grows from the first of these
const SEEDS = [13, 1, 2, 3, 4, 17];

const crowds = new Map<number, readonly Walker[]>();
const crowdOf = (seed: number): readonly Walker[] => {
    const people = crowds.get(seed) ?? walkers(RESORT, createRandom(seed), 3500);
    crowds.set(seed, people);
    return people;
};

// Where a guest on their way would strike something drawn, or stand deep inside it.
function caughtOn({ from, to }: Pick<Walker, 'from' | 'to'>): string[] {
    const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
    if (ahead.length() < 0.01) return [];
    const count = Math.ceil(ahead.length() / 0.1);
    const steps = Array.from({ length: count + 1 }, (_, i) =>
        new Vector3(from[0], 0, from[1]).addScaledVector(ahead, i / count),
    ).filter(({ x, z }) => onHollywood(x, z));
    const [first, last] = [steps[0], steps.at(-1)];
    if (!first || !last) return [];
    const middle = first.clone().lerp(last, 0.5).setY(0.16);
    const room = new Vector3(0.03, 0.2, first.distanceTo(last) + 0.03);
    const buried = steps.some(({ x, z }) => solid(x, z));
    return buried || strikes(scenery, middle, ahead, room) ? [round(middle)] : [];
}

describe('guests in Hollywood Land and Avengers Campus', () => {
    it.each(SEEDS)('walk through nothing that is drawn, in crowd %i', (seed) => {
        const people = crowdOf(seed).filter(
            ({ from, to }) => onHollywood(...from) || onHollywood(...to),
        );
        expect(people.length).toBeGreaterThan(150);
        expect([...new Set(people.flatMap(caughtOn))]).toEqual([]);
    });

    it('all keep their feet on the ground', () => {
        const lifted = SEEDS.flatMap(crowdOf).filter((walker) =>
            [walker.from, walker.to].some(
                ([x, z]) => onHollywood(x, z) && standsAt(walker, x, z) !== 0,
            ),
        );
        expect(lifted).toEqual([]);
    });

    // Nine tenths of what the map's own paths had here before the models narrowed them
    it.each([
        ['the west of the boulevard', 5, 11, 15.3, 16.9, 31],
        ['the east of the boulevard', 11, 17, 15.3, 17, 57],
        ['the arch', 10.3, 12.3, 13.2, 15.2, 28],
        ['the backlot', 10.5, 17, 9.9, 13.2, 166],
        ['the lounge', 17, 20.5, 8.5, 13.4, 35],
        ['the street to the campus', 16.8, 18.6, 17.2, 22, 54],
        ['the trees beside the theatre', 18.6, 24, 18.6, 22, 95],
        ['the foot of the tower', 14.3, 21.3, 22, 26, 162],
        ['the plaza', 9.8, 12.4, 27.3, 30.3, 49],
        ['the front of the workshop', 4.5, 9.8, 26.2, 28.9, 75],
        ['the shade of the white canopies', 5.2, 6.9, 25.2, 27.5, 5],
        ['the shade of the lounge roof', 17.5, 19.3, 10.3, 10.8, 5],
        ['the stone court', 6, 10.2, 28.9, 32.3, 90],
        ['the way to Cars Land', 6.8, 11.2, 32.3, 34.6, 37],
    ] as const)('fill %s', (_, west, east, north, south, least) => {
        const people = SEEDS.flatMap(crowdOf).filter(({ from, to }) => {
            const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
            return x > west && x < east && z > north && z < south;
        });
        expect(people.length).toBeGreaterThanOrEqual(least);
    });

    it('can follow every walk that is laid out for them', () => {
        const clear = clearWalks(RESORT);
        const blocked = HOLLYWOOD_WALKS.flatMap(({ line }) =>
            line.slice(1).flatMap((to, i) => {
                const from = line[i] ?? to;
                const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.4);
                const at = (step: number) =>
                    [
                        from[0] + ((to[0] - from[0]) * step) / count,
                        from[1] + ((to[1] - from[1]) * step) / count,
                    ] as const;
                return Array.from({ length: count }, (_, step) => [at(step), at(step + 1)] as const)
                    .filter(([a, b]) => !clear(a, b))
                    .map(([a]) => a.map((n) => n.toFixed(2)).join());
            }),
        );
        expect(blocked).toEqual([]);
    });

    it('stay off the rails, and away from where a car waits', () => {
        const at = TROLLEY_CURVE.getPointAt((TROLLEY_WAITS.at(-1) ?? 0) / TROLLEY_LENGTH);
        expect(onHollywood(at.x, at.z)).toBe(true);
        expect(keepsOffRails([at.x - 0.4, at.z], [at.x + 0.4, at.z])).toBe(false);
        expect(keepsOffRails([13, 15.4], [13, 16.6])).toBe(true);
        expect(keepsOffRails([12, 15.9], [14, 15.9])).toBe(false);
        const strolling = SEEDS.flatMap(crowdOf).filter(({ from, to }) => !keepsOffRails(from, to));
        expect(strolling).toEqual([]);
    });
});
