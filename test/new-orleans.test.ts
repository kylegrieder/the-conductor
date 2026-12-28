import {
    Box3,
    Raycaster,
    Vector3,
    type BufferGeometry,
    type Object3D,
    type Points,
    type ShaderMaterial,
} from 'three';
import { describe, expect, it } from 'vitest';

import { createAdventureland } from '../page/scene/adventureland';
import { createCrowd, createCrowdMaterial } from '../page/scene/crowd';
import { walkers, planCrowd } from '../page/scene/crowd-plan';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { createNewOrleans, HOUSES, PALACE } from '../page/scene/new-orleans';
import { contains, ring, segments } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createProps } from '../page/scene/props';
import { LEVELS } from '../page/scene/quality';
import { keepsToEnds, OVAL, ovalPoint, raisedAt, RAISED_AT } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { createWaterfront } from '../page/scene/waterfront-lands';
import { RESORT } from './map-fixture';
import { firstHit, insideAny, sceneryOf } from './sweep';

const uniforms = createUniforms();
const land = createNewOrleans(uniforms);
land.updateMatrixWorld(true);

const hits = (model: Object3D, at: Vector3, towards: Vector3, reach: number) =>
    new Raycaster(at, towards.normalize(), 0, reach).intersectObject(model, true);
const topAt = (x: number, z: number) =>
    hits(land, new Vector3(x, 9, z), new Vector3(0, -1, 0), 9)[0]?.point.y ?? 0;
const blocksAt = (x: number, z: number) =>
    RESORT.buildings.filter(({ outline }) => contains(ring(outline), x, z));

describe('New Orleans Square', () => {
    it('stands on the ground', () => {
        const { min, max } = new Box3().setFromObject(land);
        expect(min.y).toBeGreaterThan(-0.05);
        expect(max.y).toBeLessThan(2.6);
    });

    it('lines its streets with houses of many colours, most with an iron gallery', () => {
        const fronts = HOUSES.flatMap(({ fronts: row }) => row);
        expect(new Set(fronts.map(({ wall }) => wall)).size).toBeGreaterThan(7);
        const galleries = fronts.filter(({ gallery }) => gallery);
        expect(galleries.length).toBeGreaterThan(fronts.length * 0.7);
    });

    it('keeps the plain blocks behind the houses from showing through in front', () => {
        const buried = HOUSES.flatMap(({ from, to }) => {
            const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
            const long = Math.hypot(dx, dz);
            return [0.2, 0.5, 0.8].map(
                (t) =>
                    [
                        from[0] + dx * t - (dz / long) * 0.08,
                        from[1] + dz * t + (dx / long) * 0.08,
                    ] as const,
            );
        }).filter(([x, z]) => blocksAt(x, z).length > 0);
        expect(buried).toEqual([]);
    });

    it('raises Tiana’s two blue smokestacks in plain view above her roof', () => {
        const { x, z, turn } = PALACE;
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        for (const side of [-0.42, 0.42]) {
            const stack = new Vector3(x + side * cos - 0.3 * sin, 1.3, z - side * sin - 0.3 * cos);
            expect(topAt(stack.x, stack.z)).toBeGreaterThan(1.65);
            const ahead = new Vector3(sin, 0, cos);
            // From the square and from either side of it, over the parapet
            for (const swing of [-0.45, 0, 0.3]) {
                const towards = ahead.clone().applyAxisAngle(new Vector3(0, 1, 0), swing);
                towards.y = 0.35;
                const from = stack.clone().addScaledVector(towards.normalize(), 2);
                const [first] = hits(land, from, towards.clone().negate(), 3);
                expect(first?.distance).toBeGreaterThan(1.9);
            }
        }
    });

    it('leaves the railroad clear beside its station', () => {
        const line = segments(RESORT.railroad).flatMap(([from, to]) => {
            const count = Math.ceil(from.distanceTo(to) / 0.2);
            return Array.from({ length: count }, (_, i) => from.clone().lerp(to, i / count));
        });
        const near = line.filter(({ x, y }) => Math.hypot(x + 26.8, y + 23) < 3);
        expect(near.length).toBeGreaterThan(10);
        expect(near.filter(({ x, y }) => topAt(x, y) > 0.05)).toEqual([]);
        expect(near.filter(({ x, y }) => blocksAt(x, y).length > 0)).toEqual([]);
    });

    it('keeps the big ride buildings, painted plainly', () => {
        for (const [x, z, look] of [
            [-34, -27, 'backstage'],
            [-26, -16, 'sagehall'],
            [-22, -8, 'whitehall'],
        ] as const) {
            expect(blocksAt(x, z).map(({ style }) => style)).toContain(look);
        }
    });
});

describe('Pirates of the Caribbean', () => {
    it('faces north, across its court', () => {
        const wall = hits(land, new Vector3(-16.4, 0.9, -26.5), new Vector3(0, 0, 1), 4)[0];
        expect(wall?.point.z).toBeGreaterThan(-24.8);
        expect(wall?.point.z).toBeLessThan(-24);
        expect(topAt(-17, -24.1)).toBeGreaterThan(1.8);
    });

    it('has an oval walkway in front, raised around a court at ground level', () => {
        const middle = OVAL.z - (OVAL.outer[1] + OVAL.inner[1]) / 2;
        expect(topAt(OVAL.x + 0.1, middle)).toBeCloseTo(OVAL.rise + 0.02, 1);
        expect(topAt(OVAL.x + 0.7, OVAL.z - 0.15)).toBeLessThan(0.05);
        expect(raisedAt(OVAL.x + 0.7, OVAL.z - 0.15)).toBe(0);
    });

    it('lifts guests exactly as high as the deck they walk on', () => {
        for (const angle of [0.3, 0.8, 1.3, 1.9, 2.5]) {
            const [outer, inner] = [ovalPoint(angle, 'outer'), ovalPoint(angle, 'inner')];
            const x = (outer[0][0] + inner[0][0]) / 2;
            const z = (outer[0][1] + inner[0][1]) / 2;
            expect(Math.abs(raisedAt(x, z) + 0.02 - topAt(x, z))).toBeLessThan(0.03);
        }
    });

    it('carries guests on its deck from one edge to the other', () => {
        const adrift = Array.from({ length: 180 }, (_, i): [number, number] => {
            const angle = 0.15 + ((Math.floor(i / 5) + 0.43) / 36) * (Math.PI - 0.3);
            const share = 0.1 + (i % 5) * 0.17;
            const [[x0, z0], [x1, z1]] = [
                ovalPoint(angle, 'inner')[0],
                ovalPoint(angle, 'outer')[0],
            ];
            return [x0 + (x1 - x0) * share, z0 + (z1 - z0) * share];
        }).filter(([x, z]) => Math.abs(raisedAt(x, z) + 0.02 - topAt(x, z)) > 0.03);
        expect(adrift).toEqual([]);
    });

    it('lets the deck down to the ground at both ends', () => {
        for (const side of [-1.62, 1.62]) {
            expect(raisedAt(OVAL.x + side, OVAL.z - 0.02)).toBeLessThan(0.02);
        }
    });
});

// The shader's sums mean the same in JavaScript once its types and built-ins are given.
function shaderHeights(): (x: number, z: number) => number {
    const sums = RAISED_AT.replace('float raisedAt(vec2 at)', 'return function (at)')
        .replaceAll('float ', 'const ')
        .trim();
    const step = (edge: number, value: number) => (value < edge ? 0 : 1);
    const clamp = (value: number, low: number, high: number) =>
        Math.min(high, Math.max(low, value));
    const builtIns = [Math.abs, Math.min, Math.max, step, clamp];
    const run: unknown = new Function('abs', 'min', 'max', 'step', 'clamp', sums)(...builtIns);
    if (typeof run !== 'function') throw new Error('The shader did not translate');
    return (x, z) => Number(run({ x, y: z }));
}

describe('guests in the two lands', () => {
    // As many as the finest picture shows.
    const people = walkers(RESORT, createRandom(13), LEVELS.high.people);
    const strides = people.flatMap(({ from, to }) =>
        Array.from({ length: 41 }, (_, i) => {
            const t = i / 40;
            return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t] as const;
        }),
    );

    it('join and leave the raised ways only at their ends', () => {
        expect(people.filter(({ from, to, under }) => !under && !keepsToEnds(from, to))).toEqual(
            [],
        );
    });

    it('cannot step through a rail', () => {
        expect(keepsToEnds([-17.05, -26.4], [-17.05, -25.7])).toBe(false);
        expect(keepsToEnds([-17.05, -25.7], [-17.05, -25.2])).toBe(false);
        expect(keepsToEnds([-12.6, -22.2], [-13.2, -23])).toBe(false);
        expect(keepsToEnds([-18.7, -24.7], [-18.66, -25.1])).toBe(true);
    });

    it('use both raised ways', () => {
        expect(strides.filter(([x, z]) => x < -15 && raisedAt(x, z) > 0.2).length).toBeGreaterThan(
            20,
        );
        expect(strides.filter(([x, z]) => x > -15 && raisedAt(x, z) > 0.3).length).toBeGreaterThan(
            20,
        );
    });

    it('have their feet on whatever deck they cross', () => {
        const solid = sceneryOf(
            land,
            createAdventureland(uniforms),
            createWaterfront(RESORT, uniforms),
        );
        const gaps = strides
            .filter(([x, z]) => z > -30 && raisedAt(x, z) > 0.01)
            .map(([x, z]) => {
                const height = raisedAt(x, z);
                const from = new Vector3(x, height + 0.1, z);
                const deck = firstHit(solid, from, new Vector3(0, -1, 0), 1)?.y ?? 0;
                return Math.abs(deck - height);
            });
        expect(Math.max(...gaps)).toBeLessThan(0.08);
    });

    it('do not walk through the houses', () => {
        const indoors = insideAny(landFootprints(RESORT));
        const inside = strides.filter(([x, z]) => indoors(x, z));
        expect(inside).toEqual([]);
    });

    it('are lifted by the shader exactly as raisedAt says', () => {
        const { object } = createCrowd(createCrowdMaterial(uniforms), planCrowd(RESORT, 3, 10));
        const { material } = object as Points<BufferGeometry, ShaderMaterial>;
        expect(material.vertexShader).toContain(RAISED_AT);
        expect(material.vertexShader).toContain('raisedAt(at) + .12');
        const drawn = shaderHeights();
        const random = createRandom(5);
        const wrong = Array.from({ length: 200_000 }, () => [
            -33.5 + random() * 22.5,
            -46.8 + random() * 26,
        ]).filter(([x = 0, z = 0]) => Math.abs(drawn(x, z) - raisedAt(x, z)) > 0.002);
        expect(wrong).toEqual([]);
    });
});

describe('the Haunted Mansion', () => {
    const [prop] = RESORT.props.filter(({ kind }) => kind === 'mansion');
    if (!prop) throw new Error('No mansion');
    const house = createProps({ ...RESORT, props: [prop] }, uniforms);
    house.updateMatrixWorld(true);

    it('is as tall as life, up to its weathervane', () => {
        const { max } = new Box3().setFromObject(house);
        expect(max.y).toBeGreaterThan(2.3);
        expect(max.y).toBeLessThan(2.7);
    });

    it('shows its white columns to the river, with no tree in the way', () => {
        const ahead = new Vector3(Math.sin(prop.turn), 0, Math.cos(prop.turn));
        const river = new Vector3(prop.x, 0.6, prop.z).addScaledVector(ahead, 3);
        const [first] = hits(house, river, ahead.clone().negate(), 4);
        expect(first?.distance).toBeLessThan(2.4);
        const inFront = plants(RESORT, createRandom(7)).filter(({ x, z, size }) => {
            const [dx, dz] = [x - prop.x, z - prop.z];
            const along = dx * ahead.x + dz * ahead.z;
            const aside = Math.abs(dx * ahead.z - dz * ahead.x);
            return size > 0.25 && along > 0.9 && along < 2 && aside < 0.45;
        });
        expect(inFront).toEqual([]);
    });
});
