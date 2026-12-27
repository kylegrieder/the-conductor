import { DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addAlice, ALICE, ALICE_ROUTE, ALICE_STOPS, outOf } from '../page/scene/alice';
import { createBuildings } from '../page/scene/buildings';
import { createFantasyland } from '../page/scene/fantasyland';
import { createUniforms } from '../page/scene/materials';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();

const paint = new MeshBasicMaterial({ side: DoubleSide });
// Every piece of the ride on its own, so that a hit can be named by its colour.
const ride = new Group();
addAlice((geometry, colour, at, pose) => {
    const piece = new Mesh(geometry, paint);
    piece.name = String(colour);
    piece.position.set(...at);
    pose?.(piece);
    ride.add(piece);
});
ride.updateMatrixWorld(true);

const shown = ALICE_ROUTE.filter((place) => outOf(place) > 0.05);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) =>
    Math.hypot(a.x - b.x, a.z - b.z);

describe('the way that Alice’s caterpillars go', () => {
    it('comes out upstairs, runs down the deck and loads on the ground', () => {
        const heights = shown.map(({ y }) => y);
        expect(Math.max(...heights)).toBeGreaterThan(0.4);
        expect(Math.min(...heights)).toBeLessThan(0.05);
    });

    it('leaves room for a car and its riders wherever it passes over itself', () => {
        const low = shown.filter(({ y }) => y < 0.1);
        const high = shown.filter(({ y }) => y > 0.15);
        for (const under of low)
            for (const over of high)
                if (flat(under, over) < 0.1) expect(over.y - under.y).toBeGreaterThan(0.235);
    });

    it('never doubles back too sharply for the humps to follow', () => {
        ALICE_ROUTE.forEach((place, i) => {
            const [before, after] = [ALICE_ROUTE[i - 6], ALICE_ROUTE[i + 6]];
            if (!before || !after || [before, place, after].some((at) => outOf(at) < 0.05)) return;
            const [ax, az] = [place.x - before.x, place.z - before.z];
            const [bx, bz] = [after.x - place.x, after.z - place.z];
            const turn = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));
            expect(turn).toBeLessThan(1.4);
        });
    });

    it('meets nothing that would hide a car', () => {
        const ray = new Raycaster();
        const hits = new Set<string>();
        ALICE_ROUTE.forEach((from, i) => {
            const to = ALICE_ROUTE[(i + 2) % ALICE_ROUTE.length] ?? from;
            if (outOf(from) < 0.08 || outOf(to) < 0.08) return;
            const way = to.clone().sub(from);
            const side = new Vector3(-way.z, 0, way.x).normalize();
            for (const across of [-0.045, 0, 0.045]) {
                const start = from.clone().addScaledVector(side, across);
                start.y += 0.09;
                ray.set(start, way.clone().normalize());
                ray.far = way.length();
                for (const { object } of ray.intersectObject(ride)) {
                    // The dark of the tunnel is what they drive into
                    if (object.name !== '#1c1816') hits.add(object.name);
                }
            }
        });
        expect([...hits]).toEqual([]);
    });

    it('goes in and out by doors that can be seen from the front', () => {
        const land = new Group().add(
            createFantasyland(RESORT, uniforms),
            createBuildings(RESORT, uniforms, createRandom(1)),
        );
        land.updateMatrixWorld(true);
        const ray = new Raycaster();
        const doors = ALICE_ROUTE.filter((place, i) => {
            const next = ALICE_ROUTE[(i + 1) % ALICE_ROUTE.length] ?? place;
            return outOf(place) > 0 !== outOf(next) > 0;
        });
        expect(doors).toHaveLength(4);
        for (const door of doors) {
            const out = new Vector3(0.577, 0, -0.817);
            const from = new Vector3(ALICE[0], 0.08, ALICE[1]).add(door).addScaledVector(out, 0.19);
            ray.set(from, out.negate());
            const [first] = ray.intersectObject(land);
            if (!first?.face || !(first.object instanceof Mesh)) throw new Error('No door');
            const colours = first.object.geometry.getAttribute('color');
            // The way through is painted almost black
            expect(colours.getX(first.face.a)).toBeLessThan(0.05);
            expect(colours.getY(first.face.a)).toBeLessThan(0.05);
        }
    });

    it('always stops with a car where the riders get in', () => {
        const spacing = ALICE_STOPS.long / ALICE_STOPS.cars;
        const moved = ALICE_STOPS.eachRun / spacing;
        expect(Math.abs(moved - Math.round(moved))).toBeLessThan(1e-6);
    });
});
