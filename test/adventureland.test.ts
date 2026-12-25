import { Box3, Raycaster, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { createAdventureland, adventurelandFootprints } from '../page/scene/adventureland';
import { FALLS, LAUNCHES } from '../page/scene/jungle-cruise';
import { createUniforms } from '../page/scene/materials';
import { newOrleansFootprints } from '../page/scene/new-orleans';
import { contains, points, ring } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createProps } from '../page/scene/props';
import { LONGEST_QUEUE, queueRing, queueSlots } from '../page/scene/queue-spots';
import { queueSpots, standingRoom } from '../page/scene/queue-spots';
import { QUEUE_BRIDGE, raisedAt } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();
const land = createAdventureland(uniforms);
land.updateMatrixWorld(true);

const topAt = (model: Object3D, x: number, z: number) =>
    new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0)).intersectObject(model, true)[0]
        ?.point.y ?? 0;
const over = (x: number, z: number) =>
    RESORT.bridges.find(({ outline }) => contains(ring(outline), x, z));
const wet = (x: number, z: number) =>
    RESORT.water.some(({ outline }) => contains(ring(outline), x, z));

describe('Adventureland', () => {
    it('stands on the ground, with the rocks of its waterfall sunk in the bank', () => {
        const { min, max } = new Box3().setFromObject(land);
        expect(min.y).toBeGreaterThan(-0.15);
        expect(max.y).toBeLessThan(2);
    });

    it('arches over the way in from the hub, high enough to walk under', () => {
        const under = new Raycaster(new Vector3(-3.8, 0.35, -30.14), new Vector3(-1, 0, 0), 0, 1.2);
        expect(under.intersectObject(land, true)).toEqual([]);
        expect(topAt(land, -4.4, -30.14)).toBeGreaterThan(0.8);
        // The thatched prow stands on the north side.
        expect(topAt(land, -4.4, -30.7)).toBeGreaterThan(1);
    });

    it('floats its launches on the Jungle Cruise’s river', () => {
        for (const [x, z, turn] of LAUNCHES) {
            for (const along of [-0.35, 0, 0.45]) {
                const at = [x + Math.sin(turn) * along, z + Math.cos(turn) * along] as const;
                expect([at, wet(...at)]).toEqual([at, true]);
            }
        }
    });

    it('pours Schweitzer Falls into the water', () => {
        const at = [FALLS.x + Math.sin(FALLS.turn) * 0.2, FALLS.z + Math.cos(FALLS.turn) * 0.2];
        expect(wet(at[0] ?? 0, at[1] ?? 0)).toBe(true);
    });

    it('leaves no mapped block where its models stand', () => {
        for (const [x, z] of [
            [-5.4, -28.4],
            [-9.7, -25.6],
            [-14.1, -21.2],
            [-14.2, -24.2],
        ] as const) {
            const blocks = RESORT.buildings.filter(({ outline }) => contains(ring(outline), x, z));
            expect(blocks).toEqual([]);
        }
    });

    it('grows the Treehouse as tall as life around an open middle', () => {
        const props = RESORT.props.filter(({ kind }) => kind === 'greattree');
        expect(props).toHaveLength(1);
        const { min, max } = new Box3().setFromObject(createProps({ ...RESORT, props }, uniforms));
        expect(max.y).toBeGreaterThan(2.1);
        expect(max.y).toBeLessThan(2.8);
        expect(max.x - min.x).toBeLessThan(2.6);
    });
});

describe('bridges in the two lands', () => {
    it.each([
        ['the Skipper’s Walk', -6.75, -26.6],
        ['its neighbour by the Tiki Room', -6.8, -27.2],
    ])('make %s of planks', (_, x, z) => {
        expect(over(x, z)?.kind).toBe('wood');
    });

    it('lift Indiana Jones’ queue on timber, drawn once', () => {
        const { from, to, rise } = QUEUE_BRIDGE;
        const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        expect(topAt(land, x, z)).toBeCloseTo(rise, 1);
        expect(raisedAt(x, z)).toBeCloseTo(rise, 2);
        expect(raisedAt(x + 0.3, z + 0.3)).toBe(0);
        expect(over(x, z)).toBeUndefined();
        expect(over(-17, -25.7)).toBeUndefined();
    });

    it('cross the moat at the way in, level with the path', () => {
        expect(topAt(land, -4.85, -30.12)).toBeGreaterThan(0.03);
        expect(topAt(land, -4.85, -30.12)).toBeLessThan(0.08);
    });
});

describe('what stands around the new models', () => {
    const solids = [...newOrleansFootprints(), ...adventurelandFootprints()].map(points);

    it('is no tree inside them', () => {
        const growing = plants(RESORT, createRandom(7)).filter(({ x, z }) =>
            solids.some((solid) => contains(solid, x, z)),
        );
        expect(growing).toEqual([]);
    });

    it('is no queue inside them, though every line has room', () => {
        const room = standingRoom(RESORT);
        const near = [...queueSpots(RESORT)].filter(
            ([, [x, z]]) => x > -32 && x < -2 && z > -34 && z < -18,
        );
        expect(near.length).toBeGreaterThan(5);
        for (const [, spot] of near) {
            const line = queueSlots(room(spot), spot).map((slot) => queueRing(slot));
            expect(line).toHaveLength(LONGEST_QUEUE);
            const inside = line.filter(([dx, dz]) =>
                solids.some((solid) => contains(solid, spot[0] + dx, spot[1] + dz)),
            );
            expect(inside).toEqual([]);
        }
    });
});
