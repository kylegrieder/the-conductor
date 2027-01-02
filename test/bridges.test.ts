import { Box3, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBridges, railsOf, waysOf } from '../page/scene/bridges';
import { createEmbankment, onBank, RISE, trackHeight } from '../page/scene/embankment';
import { createMainStreet } from '../page/scene/main-street';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { SQUARE_TREES } from '../page/scene/town-square';
import { RESORT } from './map-fixture';

const over = (x: number, z: number) =>
    RESORT.bridges.find(({ outline }) => contains(ring(outline), x, z));

describe('bridges', () => {
    it.each([
        ['the castle’s stone bridge', 0.35, -39.2],
        ['the castle’s drawbridge', 0.4, -39.9],
        ['the curved boardwalk by the Incredicoaster', -14.5, 47.3],
        ['the bridge to San Fransokyo Square', -14, 35.8],
        ['the walkway across Paradise Bay', -27.5, 36.4],
        ['a small footbridge that is mapped only as a line', -15.9, 18.5],
    ])('include %s', (_, x, z) => {
        expect(over(x, z)).toBeDefined();
    });

    it('leave out the ones only trains use', () => {
        expect(over(3.4, -9)).toBeUndefined();
    });

    it('have rails at their sides but not across the way over', () => {
        const castle = over(0.35, -39.2);
        const rails = castle ? railsOf(castle, waysOf(RESORT)) : [];
        expect(rails.length).toBeGreaterThan(1);
        const across = rails.filter(([a, b]) => {
            const middle = a.clone().lerp(b, 0.5);
            return Math.abs(middle.x - 0.4) < 0.12;
        });
        expect(across).toEqual([]);
    });

    it('are quick to work out, because everyone waits for them', () => {
        // Other tests share the processor, so one slow try says nothing about the code
        const tries = Array.from({ length: 5 }, () => {
            const start = performance.now();
            const ways = waysOf(RESORT);
            RESORT.bridges.forEach((bridge) => railsOf(bridge, ways));
            return performance.now() - start;
        });
        expect(Math.min(...tries)).toBeLessThan(250);
    });

    it('lie just above the water', () => {
        const mesh = createBridges(RESORT, createUniforms());
        mesh.updateMatrixWorld(true);
        const ray = new Raycaster(new Vector3(0.4, 5, -39.9), new Vector3(0, -1, 0));
        const top = ray.intersectObject(mesh, true)[0]?.point.y ?? 0;
        expect(top).toBeGreaterThan(0.035);
        expect(top).toBeLessThan(0.12);
    });
});

describe('the bank under the train station', () => {
    it('lifts the station and its track, and lets the track down again', () => {
        const station = RESORT.props.find(({ kind }) => kind === 'station');
        expect((station?.base ?? 0) * 1.25).toBeCloseTo(RISE, 1);
        expect(trackHeight(0.4, -9)).toBeGreaterThan(RISE);
        expect(trackHeight(-21, -15.4)).toBeLessThan(0.1);
    });

    it('leaves a tunnel on each side for guests to walk in', () => {
        const bank = createEmbankment(createUniforms());
        bank.updateMatrixWorld(true);
        const walk = (x: number) => {
            const ray = new Raycaster(new Vector3(x, 0.12, -7), new Vector3(0, 0, -1), 0, 4);
            return ray.intersectObject(bank, true).length;
        };
        expect(walk(3.4)).toBe(0);
        expect(walk(-2.6)).toBe(0);
        expect(walk(0.4)).toBeGreaterThan(0);
        expect(new Box3().setFromObject(bank).max.y).toBeLessThan(RISE + 0.2);
    });
});

describe('backstage', () => {
    it('has no guest paths behind Main Street’s east shops', () => {
        const inside = RESORT.paths.filter((path) =>
            ring(path).some(({ x, y: z }) => x > 4.6 && x < 12 && z > -24 && z < -11),
        );
        expect(inside).toEqual([]);
    });

    it.each([
        ['beside the Opera House', [3.8, -15.9], [1, 0]],
        ['at the end of East Center Street', [3.85, -19.6], [0, 1]],
        ['behind the shops by the hub', [3.6, -25], [0, 1]],
        ['between the hub and Tomorrowland', [5, -25.25], [1, 0]],
    ] as const)('is gated %s', (_, [x, z], [east, south]) => {
        const street = createMainStreet(createUniforms());
        street.updateMatrixWorld(true);
        const ray = new Raycaster(new Vector3(x, 0.15, z), new Vector3(east, 0, south), 0, 1.4);
        expect(ray.intersectObject(street, true).length).toBeGreaterThan(0);
    });
});

describe('the flower bed at the entrance', () => {
    it('has no trees growing through it but the two that frame it', () => {
        const growing = plants(RESORT, createRandom(7)).filter(
            ({ x, z }) =>
                onBank(x, z) && !SQUARE_TREES.some((tree) => tree[0] === x && tree[1] === z),
        );
        expect(growing).toEqual([]);
    });
});
