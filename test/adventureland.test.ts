import { Box3, Raycaster, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { createAdventureland, adventurelandFootprints, SHOPS } from '../page/scene/adventureland';
import { HEIGHT_SCALE, roofUnits } from '../page/scene/building-mesh';
import { FALLS } from '../page/scene/jungle-cruise';
import { createUniforms } from '../page/scene/materials';
import { coveredGround } from '../page/scene/land-footprints';
import { MALL_BEDS } from '../page/scene/mall-gardens';
import { contains, extent, points, ring, segments } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createProps } from '../page/scene/props';
import { queueLines } from '../page/scene/queue-lines';
import { LONGEST_QUEUE, queueSpots } from '../page/scene/queue-spots';
import { QUEUE_BRIDGE, raisedAt } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { HALL_SPOTS } from '../page/scene/ride-hall-roofs';
import { SQUARE_BEDS } from '../page/scene/town-square';
import { RESORT } from './map-fixture';
import { insideAny } from './sweep';

const uniforms = createUniforms();
// Four fifths of the leaves that grew here before the land was modelled.
const CANOPY = 46;
const land = createAdventureland(uniforms);
land.updateMatrixWorld(true);

const topAt = (model: Object3D, x: number, z: number) =>
    new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0)).intersectObject(model, true)[0]
        ?.point.y ?? 0;
const over = (x: number, z: number) =>
    RESORT.bridges.find(({ outline }) => contains(ring(outline), x, z));
const wet = (x: number, z: number) =>
    RESORT.water.some(
        ({ outline, holes }) =>
            contains(ring(outline), x, z) && !holes.some((island) => contains(ring(island), x, z)),
    );

describe('Adventureland', () => {
    it('stands on the ground, with the rocks of its waterfall sunk in the bank', () => {
        const { min, max } = new Box3().setFromObject(land);
        expect(min.y).toBeGreaterThan(-0.15);
        // The hoods on the great hall of Indiana Jones Adventure are its highest part
        expect(max.y).toBeLessThan(3.4);
    });

    it('arches over the way in from the hub, high enough to walk under', () => {
        const under = new Raycaster(new Vector3(-3.8, 0.35, -30.14), new Vector3(-1, 0, 0), 0, 1.2);
        expect(under.intersectObject(land, true)).toEqual([]);
        expect(topAt(land, -4.4, -30.14)).toBeGreaterThan(0.8);
        // The thatched prow stands on the north side.
        expect(topAt(land, -4.4, -30.7)).toBeGreaterThan(1);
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

describe('the smaller models of Adventureland', () => {
    // The rows of shops stand against mapped blocks on purpose.
    const alone = adventurelandFootprints().slice(SHOPS.length).map(points);

    it('are kept out of the buildings beside them', () => {
        const built = insideAny(RESORT.buildings.map(({ outline }) => outline));
        for (const outline of alone) {
            const { x0, x1, z0, z1 } = extent(outline);
            const spots = Array.from({ length: 400 }, (_, i) => [
                x0 + ((x1 - x0) * ((i % 20) + 0.5)) / 20,
                z0 + ((z1 - z0) * (Math.floor(i / 20) + 0.5)) / 20,
            ]).filter(([x = 0, z = 0]) => contains(outline, x, z));
            const buried = spots.filter(([x = 0, z = 0]) => built(x, z));
            expect([x0, z0, buried.length / spots.length < 0.06]).toEqual([x0, z0, true]);
        }
    });

    it('stand clear of the middle of paths, but for a path’s last steps to a door', () => {
        const middles = RESORT.paths.flatMap(segments).flatMap(([from, to]) => {
            const count = Math.ceil(from.distanceTo(to) / 0.05);
            return Array.from({ length: count + 1 }, (_, i) => from.clone().lerp(to, i / count));
        });
        const blocked = alone
            .filter((outline) => !contains(outline, -14.2, -24.2))
            .filter((outline) => middles.filter(({ x, y }) => contains(outline, x, y)).length > 10)
            .map((outline) => extent(outline));
        expect(blocked).toEqual([]);
    });

    it.each([
        ['a hut by the Tiki Room', -3.85, -27.25],
        ['the hut by the Tropical Hideaway', -4.3, -26.42],
        ['the juice bar', -5.4, -30.25],
        ['the powerhouse', -11.8, -23.08],
        ['the truck', -11.02, -23.4],
    ])('include %s among what guests walk around', (_, x, z) => {
        expect(topAt(land, x, z)).toBeGreaterThan(0.2);
        expect(alone.some((outline) => contains(outline, x, z))).toBe(true);
    });

    it('leave the Treehouse’s waterwheel in plain view', () => {
        const rocks = RESORT.rocks.map(ring);
        const wheel = [-0.3, 0, 0.3].map((side) => [-13.78, -25.0 + side] as const);
        expect(wheel.filter(([x, z]) => rocks.some((rock) => contains(rock, x, z)))).toEqual([]);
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
    const solids = coveredGround(RESORT).map(points);

    it('is no tree inside them', () => {
        // The planters of the mall and of Town Square are there for trees
        const inside = insideAny(
            coveredGround(RESORT).filter(
                (bed) => !MALL_BEDS.includes(bed) && !SQUARE_BEDS.includes(bed),
            ),
        );
        const growing = plants(RESORT, createRandom(7)).filter(({ x, z }) => inside(x, z));
        expect(growing).toEqual([]);
    });

    it('is a dense jungle with palms, along the river and the paths', () => {
        const jungle = plants(RESORT, createRandom(7)).filter(
            ({ x, z, kind }) => kind !== 'shrub' && x > -13.1 && x < -3.9 && z > -31 && z < -17,
        );
        expect(jungle.filter(({ kind }) => kind === 'palm').length).toBeGreaterThanOrEqual(5);
        const canopy = jungle.reduce((sum, { size }) => sum + size ** 2, 0);
        expect(canopy).toBeGreaterThan(CANOPY);
    });

    it('is no plant in the Haunted Mansion’s galleries or on the station’s platform', () => {
        const under = (x: number, z: number) => solids.some((solid) => contains(solid, x, z));
        const [mansion] = RESORT.props.filter(({ kind }) => kind === 'mansion');
        if (!mansion) throw new Error('No mansion');
        const [sin, cos] = [Math.sin(mansion.turn), Math.cos(mansion.turn)];
        // Corners of its galleries and its north wing, across and out from its middle
        for (const [across, out] of [
            [-1, -0.9],
            [-1, 0.9],
            [1, 0.9],
            [1.5, -0.5],
        ] as const) {
            const x = mansion.x + across * cos + out * sin;
            expect(under(x, mansion.z - across * sin + out * cos)).toBe(true);
        }
        expect(under(-26.35, -23.3)).toBe(true);
    });

    it('is no queue inside them, though every line has room', () => {
        const queues = queueLines(RESORT);
        const near = [...queueSpots(RESORT)].filter(
            ([, [x, z]]) => x > -32 && x < -2 && z > -34 && z < -18,
        );
        expect(near.length).toBeGreaterThan(5);
        for (const [name] of near) {
            const line = queues.get(name) ?? [];
            expect(line).toHaveLength(LONGEST_QUEUE);
            const inside = line.filter(([x, z]) => solids.some((solid) => contains(solid, x, z)));
            expect(inside).toEqual([]);
        }
    });
});

describe('the halls behind the two lands', () => {
    const halls = RESORT.buildings.filter(({ style }) => /^(sage|white)hall$/.test(style ?? ''));

    it('carry their drains and machines on their own roofs', () => {
        const astray = HALL_SPOTS.filter(
            ([high, x, z]) =>
                !halls.some(
                    ({ outline, height }) =>
                        contains(ring(outline), x, z) &&
                        Math.abs(height * HEIGHT_SCALE - high) < 0.005,
                ),
        );
        expect(halls).toHaveLength(2);
        expect(astray).toEqual([]);
    });

    it('have no machines scattered at random', () => {
        const units = roofUnits({ ...RESORT, buildings: halls }, createRandom(7));
        expect(units).toEqual([]);
    });
});
