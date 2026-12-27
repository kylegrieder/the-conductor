import { Raycaster, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { WALL } from '../page/scene/architecture';
import { HEADQUARTERS } from '../page/scene/campus-headquarters';
import { PLAZA } from '../page/scene/hollywood-paving';
import { createCarsLand } from '../page/scene/cars-land';
import { createHollywood } from '../page/scene/hollywood-land';
import { lightLevel, planLamplight } from '../page/scene/lamplight';
import { createUniforms } from '../page/scene/materials';
import { besideStreet, ROUTE_WIDTH } from '../page/scene/route-66';
import { CROSSING, MOTEL_SIGN } from '../page/scene/route-66-signs';
import { createZones } from '../page/scene/zones';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();
const [street, campus] = [createCarsLand(uniforms), createHollywood(uniforms)];
[street, campus].forEach((mesh) => mesh.updateMatrixWorld(true));

interface Tube {
    readonly at: Vector3;
    readonly red: number;
    readonly green: number;
    readonly blue: number;
}
// Every corner of a mesh that glows in its own colour at night.
function tubesOf({ geometry }: Mesh): readonly Tube[] {
    const [position, colour, wall] = ['position', 'color', 'wall'].map((name) =>
        geometry.getAttribute(name),
    );
    if (!position || !colour || !wall) throw new Error('The mesh has no walls');
    return Array.from({ length: position.count }, (_, i) => i)
        .filter((i) => Math.round(wall.getY(i)) === WALL.neon)
        .map((i) => ({
            at: new Vector3().fromBufferAttribute(position, i),
            red: colour.getX(i),
            green: colour.getY(i),
            blue: colour.getZ(i),
        }));
}
const [neon, campusNeon] = [tubesOf(street), tubesOf(campus)];
const near = (tubes: readonly Tube[], x: number, z: number, reach: number) =>
    tubes.filter(({ at }) => Math.hypot(at.x - x, at.z - z) < reach);
const topAt = (mesh: Mesh, x: number, z: number): number =>
    new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]?.point.y ??
    0;

describe('the neon of Route 66', () => {
    it.each([
        ["Flo's canopies in turquoise", 0.6, 38.5, ({ red, blue }: Tube) => blue > red * 4],
        ["Ramone's in green", 2.7, 41.2, ({ red, green }: Tube) => green > red * 4],
        ['the motel sign in orange', 0.92, 35.32, ({ red, blue }: Tube) => red > blue * 4],
    ])('lights %s', (_, x, z, right) => {
        const tubes = near(neon, x, z, 1);
        expect(tubes.filter(right).length).toBeGreaterThan(tubes.length / 4);
        expect(tubes.length).toBeGreaterThan(50);
    });

    it('glows from every side of a tube, top and bottom included', () => {
        const [normal, wall] = ['normal', 'wall'].map((name) => street.geometry.getAttribute(name));
        const upward = Array.from({ length: wall?.count ?? 0 }, (_, i) => i).filter(
            (i) => Math.round(wall?.getY(i) ?? 0) === WALL.neon && (normal?.getY(i) ?? 0) > 0.9,
        );
        expect(upward.length).toBeGreaterThan(50);
    });

    it('stays off the asphalt, but for the one traffic light over its middle', () => {
        const [from, to] = [besideStreet(1, 0), besideStreet(14, 0)];
        const over = neon.filter(({ at }) => {
            const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
            const long = Math.hypot(dx, dz);
            const along = ((at.x - from[0]) * dx + (at.z - from[1]) * dz) / long;
            const out = ((at.x - from[0]) * dz - (at.z - from[1]) * dx) / long;
            return along > 0 && along < long && Math.abs(out) < ROUTE_WIDTH / 2;
        });
        const [x, z] = besideStreet(CROSSING, 0);
        expect(over.length).toBeGreaterThan(0);
        expect(over.every(({ at }) => Math.hypot(at.x - x, at.z - z) < 0.1)).toBe(true);
        // Guests and the garlands' wreaths pass below and beside it
        expect(Math.min(...over.map(({ at }) => at.y))).toBeGreaterThan(0.5);
    });

    it('raises the motel sign over its cones', () => {
        const tops = [-0.04, 0, 0.04, 0.08].map((dx) =>
            topAt(street, MOTEL_SIGN.x + dx, MOTEL_SIGN.z),
        );
        expect(Math.max(...tops)).toBeGreaterThan(1.3);
    });
});

describe('Avengers Campus after dark', () => {
    it('shines amber through both honeycombs of the test kitchen', () => {
        for (const x of [10.8, 13.3]) {
            const panel = near(campusNeon, x, 26.3, 0.8);
            expect(panel.length).toBeGreaterThan(3);
            expect(panel.every(({ red, blue }) => red > blue * 4)).toBe(true);
        }
    });

    it('hangs its ring over the front of headquarters, facing the round floor', () => {
        const ring = campusNeon.filter(
            ({ at, red, blue }) =>
                Math.hypot(at.x - HEADQUARTERS.x, at.z - HEADQUARTERS.z) < 1 &&
                at.y > 0.75 &&
                red > 0.6 &&
                blue > 0.6,
        );
        expect(ring.length).toBeGreaterThan(50);
        const { x, z, turn } = HEADQUARTERS;
        const towards = ({ x: px, z: pz }: { readonly x: number; readonly z: number }) =>
            (px - x) * Math.sin(turn) + (pz - z) * Math.cos(turn);
        expect(towards(PLAZA)).toBeGreaterThan(0.5);
        expect(Math.min(...ring.map(({ at }) => towards(at)))).toBeGreaterThan(0.1);
    });

    it('lifts the lattice mast above the rest of the workshop', () => {
        expect(topAt(campus, 4.91, 27.68)).toBeGreaterThan(1.9);
    });

    it('lights the fronts that stood dark', () => {
        const level = lightLevel(planLamplight(RESORT, createZones(RESORT)));
        for (const [x, z] of [
            [12.6, 28.7],
            [0.1, 38.9],
            [2.6, 40.9],
            [4.7, 39.2],
        ] as const)
            expect(level(x, z)).toBeGreaterThan(0.2);
    });
});
