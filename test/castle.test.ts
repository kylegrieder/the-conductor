import { Box3, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createCastle } from '../page/scene/castle';
import { createFantasyland } from '../page/scene/fantasyland';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const castle = createCastle(createUniforms());
castle.updateMatrixWorld(true);
const village = createFantasyland(RESORT, createUniforms());
village.updateMatrixWorld(true);

const hits = (at: Vector3, towards: Vector3, reach: number, model = castle) =>
    new Raycaster(at, towards.normalize(), 0, reach).intersectObject(model, true);
const scenery = sceneryOf(castle);
const roofAt = (x: number, z: number) =>
    firstHit(scenery, new Vector3(x, 9, z), new Vector3(0, -1, 0), 9)?.y ?? 0;

describe('Sleeping Beauty Castle', () => {
    it('is only a little taller than life, not twice its height', () => {
        // The real one is 23.5 m high, and a map unit is 10 m.
        const { max } = new Box3().setFromObject(castle);
        expect(max.y).toBeGreaterThan(2.9);
        expect(max.y).toBeLessThan(4.2);
    });

    it('has its tallest tower to the right of the gate, as seen from the hub', () => {
        let highest = { x: 0, y: 0 };
        for (let x = -2; x < 3; x += 0.05) {
            for (let z = -42.5; z < -40; z += 0.05) {
                const y = roofAt(x, z);
                if (y > highest.y) highest = { x, y };
            }
        }
        expect(highest.x).toBeGreaterThan(0.5);
        expect(highest.x).toBeLessThan(1);
    });

    it('lets people walk from the drawbridge through the gate', () => {
        const ahead = new Vector3(0, 0, -1);
        expect(hits(new Vector3(0.4, 0.15, -39.6), ahead, 3)).toEqual([]);
        expect(hits(new Vector3(-0.3, 0.15, -39.6), ahead, 3)).not.toEqual([]);
    });
});

describe('Fantasyland’s village', () => {
    it.each([
        ['the boutique', [0, -43.1], -1],
        ['Pinocchio’s Daring Journey', [-0.9, -46.9], -1],
        ['Peter Pan’s Flight', [0.3, -43.7], 1],
        ['Mr. Toad’s Wild Ride', [1.2, -47], 1],
    ] as const)('has %s facing the courtyard', (_, [x, z], east) => {
        const [hit] = hits(new Vector3(x, 0.3, z), new Vector3(east, 0, 0), 1.6, village);
        expect(hit).toBeDefined();
        expect((hit?.face?.normal.x ?? 0) * east).toBeLessThan(0);
    });

    it.each([
        ['Dumbo the Flying Elephant', 0.85, -50.7],
        ['the Mad Tea Party', 6.7, -48.55],
    ])('has %s out in the open, not inside a building', (_, x, z) => {
        const blocks = RESORT.buildings.filter(({ outline }) => contains(ring(outline), x, z));
        expect(blocks).toEqual([]);
        expect(hits(new Vector3(x, 5, z), new Vector3(0, -1, 0), 5, village)).not.toEqual([]);
    });

    it('leaves no mapped block in the castle gate or the courtyard', () => {
        for (const [x, z] of [
            [0.4, -40.6],
            [0.4, -42],
            [-0.45, -42.8],
        ] as const) {
            const blocks = RESORT.buildings.filter(({ outline }) => contains(ring(outline), x, z));
            expect(blocks).toEqual([]);
        }
    });

    it('draws the ride buildings behind it as plain blocks', () => {
        const behind = RESORT.buildings.filter(({ outline }) =>
            [
                [-3, -45],
                [3.5, -44.5],
            ].some(([x = 0, z = 0]) => contains(ring(outline), x, z)),
        );
        expect(behind.map(({ style }) => style)).toEqual(behind.map(() => 'backlot'));
        expect(behind).toHaveLength(2);
    });
});
