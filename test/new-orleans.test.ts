import { Box3, Raycaster, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { createCrowd, walkers } from '../page/scene/crowd';
import { createUniforms } from '../page/scene/materials';
import { createNewOrleans, HOUSES, newOrleansFootprints } from '../page/scene/new-orleans';
import { contains, points, ring, segments } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createProps } from '../page/scene/props';
import { keepsLevel, OVAL, ovalPoint, raisedAt } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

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

    it('raises Tiana’s two smokestacks above every other roof but Pirates’ flagpole', () => {
        expect(topAt(-24.13 + 0.35, -23.58 + 0.02)).toBeGreaterThan(0.9);
        const { max } = new Box3().setFromObject(land);
        expect(max.z).toBeLessThan(-19);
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
        for (const [x, z] of [
            [-34, -27],
            [-26, -16],
            [-22, -8],
        ] as const) {
            expect(blocksAt(x, z).map(({ style }) => style)).toContain('backstage');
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

    it('lets the deck down to the ground at both ends', () => {
        for (const side of [-1.62, 1.62]) {
            expect(raisedAt(OVAL.x + side, OVAL.z - 0.02)).toBeLessThan(0.02);
        }
    });
});

describe('guests in the two lands', () => {
    const people = walkers(RESORT, createRandom(3), 4000);

    it('neither jump on to a raised way from its side nor off it', () => {
        expect(people.filter(({ from, to }) => !keepsLevel(from, to))).toEqual([]);
        expect(people.some(({ from }) => raisedAt(...from) > 0.1)).toBe(true);
    });

    it('do not walk through the houses', () => {
        const houses = newOrleansFootprints().map(points);
        const inside = people.filter(
            ({ from: [x, z] }) =>
                raisedAt(x, z) === 0 && houses.some((house) => contains(house, x, z)),
        );
        expect(inside).toEqual([]);
    });

    it('are drawn at the height of the walkway', () => {
        const { object } = createCrowd(RESORT, uniforms, createRandom(3), 10);
        expect(JSON.stringify(object.toJSON())).toContain('raisedAt');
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
