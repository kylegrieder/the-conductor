import { Box3, Raycaster, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { contains, extent, points, ring } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { createSpaceLights, PYLON } from '../page/scene/space-entrance';
import { addSpaceMountain, FINS } from '../page/scene/space-mountain';
import { RESORT } from './map-fixture';

const uniforms = createUniforms();
const [X, Z, RADIUS] = RESORT.landmarks.space;
// Where the tall mast stands, round from the east
const MAST = 0.15;
const pieces = createPieces();
// Where it really stands, because copies of a shape that move each other look right at the origin
addSpaceMountain(pieces.group(X, Z), RADIUS);
const cone = pieces.build(uniforms);

const topOf = (model: Mesh, x: number, z: number) =>
    new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0)).intersectObject(model)[0]?.point.y ??
    0;
const at = (angle: number, away: number) =>
    topOf(cone, X + Math.cos(angle) * away, Z + Math.sin(angle) * away);

describe('the roof of Space Mountain', () => {
    it('has deep fins from its eaves to its collar', () => {
        const step = (Math.PI * 2) / FINS;
        for (const away of [2, 2.6, 3.1]) {
            expect(at(step * 5, away) - at(step * 5.5, away)).toBeGreaterThan(0.08);
        }
    });

    it('has a crown that tilts up towards the tall mast on its eastern side', () => {
        expect(at(0.5, 0.95)).toBeGreaterThan(at(Math.PI - 0.5, 0.95) + 0.03);
        const { max } = new Box3().setFromObject(cone);
        expect(at(MAST, 0.85)).toBeGreaterThan(max.y - 0.3);
    });

    it('has a terrace on the side of the courtyard, and none over the service road', () => {
        expect(at(-Math.PI / 2, 3.8)).toBeGreaterThan(1);
        for (const angle of [0.6, Math.PI / 2, 2.4, Math.PI]) expect(at(angle, 3.8)).toBe(0);
    });

    it('keeps the PeopleMover’s old track indoors', () => {
        const wings = RESORT.buildings
            .filter(({ style }) => style === 'spaceport')
            .map(({ outline }) => ring(outline));
        const near = RESORT.peoplemover
            .flatMap((line) => points(line))
            .map(({ x, y }) => ({ x, z: y, away: Math.hypot(x - X, y - Z) }))
            .filter(({ z, away }) => z > Z && away < 4)
            .filter(({ x, z }) => !wings.some((wing) => contains(wing, x, z)));
        expect(near.length).toBeGreaterThan(3);
        const outdoors = near.filter(({ x, z, away }) => {
            const [ux, uz] = [(x - X) / away, (z - Z) / away];
            const from = new Vector3(X + ux * 6, 0.8, Z + uz * 6);
            const hit = new Raycaster(from, new Vector3(-ux, 0, -uz)).intersectObject(cone)[0];
            return !hit || 6 - hit.distance < away + 0.2;
        });
        expect(outdoors).toEqual([]);
    });

    it('covers the plain boxes that the map has inside it', () => {
        const inside = RESORT.buildings.filter(({ outline }) => {
            const { x0, x1, z0, z1 } = extent(points(outline));
            return x0 > X - 2 && x1 < X + 2 && z0 > Z - 2 && z1 < Z + 2;
        });
        expect(inside).toHaveLength(3);
        const showing = inside.flatMap(({ outline, height }) =>
            points(outline).filter(({ x, y }) => topOf(cone, x, y) < height + 0.02),
        );
        expect(showing).toEqual([]);
    });

    it('costs little to draw', () => {
        expect((cone.geometry.index?.count ?? 0) / 3).toBeLessThan(3500);
    });
});

describe('the way in to Space Mountain', () => {
    it('has its wait tower beside the sign, not on top of it', () => {
        const ride = RESORT.rides.find(({ id }) => id === '9167db1d-e5e7-46da-a07f-ae30a87bc4c4');
        expect(Math.hypot((ride?.x ?? 0) - PYLON.x, (ride?.z ?? 0) - PYLON.z)).toBeGreaterThan(0.6);
    });

    it('has its name in lights on the pylon', () => {
        const lights = createSpaceLights(uniforms);
        const position = lights.geometry.getAttribute('position');
        const letters = Array.from({ length: position.count }, (_, i) =>
            new Vector3().fromBufferAttribute(position, i),
        ).filter(({ x, y, z }) => y > 0.8 && y < 1.1 && Math.hypot(x - PYLON.x, z - PYLON.z) < 0.5);
        expect(letters.length).toBeGreaterThan(100);
        // Read from the north, where guests come from
        const facing = new Vector3(Math.sin(PYLON.turn), 0, Math.cos(PYLON.turn));
        const out = letters.map((letter) =>
            letter.sub(new Vector3(PYLON.x, 0, PYLON.z)).dot(facing),
        );
        expect(facing.z).toBeLessThan(-0.9);
        expect(Math.min(...out)).toBeGreaterThan(0.06);
    });
});
