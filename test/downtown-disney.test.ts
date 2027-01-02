import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addDowntownDisney, downtownDisneyFootprints } from '../page/scene/downtown-disney';
import { HUT, DRUM, TEMPLE } from '../page/scene/downtown-west';
import { RING_BAR } from '../page/scene/downtown-east';
import { buildingMesh } from '../page/scene/building-mesh';
import { inDowntown, walkers } from '../page/scene/crowd-plan';
import { landGeometry } from '../page/scene/ground';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { monorailCurve, monorailPosts, POST_TOP } from '../page/scene/monorail-line';
import { points, segments } from '../page/scene/outline';
import { lanesOf } from '../page/scene/cars';
import { streetLamps } from '../page/scene/street-furniture';
import { bridges } from '../page/scene/streets';
import { CUTTING, UNDERPASS } from '../page/scene/underpass';
import { createPieces } from '../page/scene/pieces';
import { createRandom } from '../page/scene/random';
import { isRedrawn } from '../page/scene/redrawn';
import { toGeometry } from '../page/scene/triangle-list';
import { usuallyIn } from './big-crowd';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { firstHit, insideAny, sceneryOf, strikes } from './sweep';

const pieces = createPieces({ windowed: true });
addDowntownDisney(pieces);
const street = pieces.build(createUniforms());
const scenery = sceneryOf(street);
const parts = partsOf(addDowntownDisney);
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();

describe('Downtown Disney', () => {
    it('has no part that hangs in mid-air', () => {
        const spots = floating(parts).map(
            ({ box, colour }) => `${colour} ${round(box.getCenter(new Vector3()))}`,
        );
        expect(spots).toEqual([]);
    });

    it('has no two colours in one plane', () => {
        expect(flickering(parts, 0.02)).toEqual([]);
    });

    it('stays within its share of the triangles', () => {
        const { index } = street.geometry;
        expect((index?.count ?? 0) / 3).toBeLessThan(38_000);
    });

    it('stands on ground that is solid on the map or in its own outlines', () => {
        const mapped = [...RESORT.buildings, ...RESORT.surroundings.buildings].map(
            ({ outline }) => outline,
        );
        const solid = insideAny([...mapped, ...downtownDisneyFootprints()]);
        for (const { x, z } of [HUT, DRUM, RING_BAR]) expect(solid(x, z)).toBe(true);
        expect(solid(TEMPLE.x[0] + 0.5, TEMPLE.z[0] + 0.5)).toBe(true);
    });

    it('replaces only the blocks that it draws again', () => {
        const gone = [...RESORT.buildings, ...RESORT.surroundings.buildings].filter(
            ({ outline }) =>
                // The parks' own redrawn blocks lie further north and south
                isRedrawn(outline) && (outline[0] ?? 0) < -26 && Math.abs(outline[1] ?? 0) < 20,
        );
        expect(gone.length).toBe(24);
        for (const { outline } of gone) {
            for (const { x, y } of points(outline)) {
                expect(x > -65 && x < -27 && y > -9 && y < 6.2).toBe(true);
            }
        }
    });

    it('leaves the posts of the monorail clear', () => {
        const met = monorailPosts(RESORT).flatMap(([x, z]) => {
            if (x > -26 || z < -9 || z > 9) return [];
            const middle = new Vector3(x, POST_TOP / 2, z);
            const size = new Vector3(0.05, POST_TOP - 0.1, 0.05);
            return strikes(scenery, middle, new Vector3(0, 0, 1), size) ? [round(middle)] : [];
        });
        expect(met).toEqual([]);
    });

    it('leaves the monorail room to pass', () => {
        const curve = monorailCurve(RESORT);
        const line = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.2));
        const met = line.slice(1).flatMap((to, i) => {
            const from = line[i];
            if (!from || to.x > -26 || to.z < -9) return [];
            const middle = from.clone().lerp(to, 0.5);
            middle.y += 0.2;
            const size = new Vector3(0.3, 0.36, from.distanceTo(to));
            const ahead = to.clone().sub(from).setY(0);
            return strikes(scenery, middle, ahead, size) ? [round(middle)] : [];
        });
        expect(met).toEqual([]);
    });
});

describe('guests in Downtown Disney', () => {
    const mapped = new Mesh(
        toGeometry(buildingMesh(RESORT, createRandom(3))),
        new MeshBasicMaterial({ side: DoubleSide }),
    );
    const all = sceneryOf(street, mapped);
    const solid = insideAny(landFootprints(RESORT));

    it.each([13, 1, 2])('walk through nothing that is drawn, in crowd %i', (seed) => {
        const people = walkers(RESORT, createRandom(seed), 3500).filter(({ from }) =>
            inDowntown(...from),
        );
        expect(people.length).toBeGreaterThan(200);
        const caught = people.flatMap(({ from, to }) => {
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const middle = new Vector3((from[0] + to[0]) / 2, 0.16, (from[1] + to[1]) / 2);
            const room = new Vector3(0.03, 0.2, ahead.length() + 0.03);
            const inside = solid(...from) || solid(...to);
            return inside || strikes(all, middle, ahead, room) ? [round(middle)] : [];
        });
        expect([...new Set(caught)]).toEqual([]);
    });

    it('find every mapped path open down its middle', () => {
        const blocked = RESORT.paths.flatMap((path) =>
            segments(path).flatMap(([a, b]) => {
                const steps = Math.max(1, Math.ceil(a.distanceTo(b) / 0.1));
                return Array.from({ length: steps + 1 }, (_, i) =>
                    a.clone().lerp(b, i / steps),
                ).filter(({ x, y }) => {
                    if (x < -54 || x > -14 || y < -7 || y > 5.6) return false;
                    const foot = new Vector3(x, 0.03, y);
                    return !!firstHit(scenery, foot, new Vector3(0, 1, 0), 0.24);
                });
            }),
        );
        expect([...new Set(blocked.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`))]).toEqual(
            [],
        );
    });

    it('still fill the street', () => {
        expect(usuallyIn(-46, -14, -2.5, 5.5)).toBeGreaterThan(400);
    });
});

describe('Disneyland Drive beneath the street', () => {
    const rise = bridges(RESORT);
    const lanes = RESORT.streets.flatMap((street) => lanesOf(street, rise));
    const across = lanes
        .flatMap(({ line }) => line.slice(1).map((to, i) => [line[i] ?? to, to] as const))
        .filter(([a, b]) => Math.min(a.y, b.y) < -3 && Math.max(a.y, b.y) > 3)
        .filter(([a, b]) => Math.max(a.x, b.x) < -45 && Math.min(a.x, b.x) > -48);

    const [north, south] = [UNDERPASS.north[0], UNDERPASS.south[1]];
    const steps = (from: number, to: number) =>
        Array.from({ length: Math.round((to - from) / 0.1) + 1 }, (_, i) => from + i * 0.1);
    const placesOn = (zs: readonly number[]) =>
        across.flatMap(([a, b]) =>
            zs.map((z) => {
                const x = a.x + ((b.x - a.x) * (z - a.y)) / (b.y - a.y);
                return new Vector3(x, rise(x, z), z);
            }),
        );
    const under = placesOn(steps(north + 0.05, south - 0.1));
    const ramps = placesOn([
        ...steps(CUTTING.north, north - 0.1),
        ...steps(south + 0.1, CUTTING.south),
    ]);
    const UP = new Vector3(0, 1, 0);
    const [ROAD_TOP, CAR_ROOF] = [0.07, 0.44];

    it('runs beneath a deck that clears the tallest car', () => {
        expect(across).toHaveLength(4);
        const roofs = under.map(({ x, y, z }) => {
            const road = new Vector3(x, y + ROAD_TOP, z);
            return { at: round(road), room: (firstHit(scenery, road, UP, 1)?.y ?? 9) - y };
        });
        const wrong = roofs.filter(({ room }) => room < CAR_ROOF || room > UNDERPASS.depth);
        expect(wrong).toEqual([]);
    });

    it('lies in the open on its ramps', () => {
        const covered = ramps.filter(({ x, y, z }) =>
            firstHit(scenery, new Vector3(x, y + ROAD_TOP, z), UP, 1),
        );
        expect(covered.map(round)).toEqual([]);
    });

    it('shows through the ground on its ramps, and nowhere else', () => {
        const land = new Mesh(landGeometry(), new MeshBasicMaterial({ side: DoubleSide }));
        const isOpen = ({ x, z }: Vector3) =>
            !new Raycaster(new Vector3(x, 1, z), UP.clone().negate()).intersectObject(land).length;
        expect(ramps.filter(({ y }) => y < -0.01).every(isOpen)).toBe(true);
        expect(under.filter(isOpen).map(round)).toEqual([]);
        const beyond = placesOn([CUTTING.north - 0.1, CUTTING.south + 0.1]);
        expect(beyond.filter(isOpen).map(round)).toEqual([]);
    });

    it('slopes no more than one in ten, and is level beyond its ramps', () => {
        for (const z of steps(CUTTING.north - 1, CUTTING.south + 1)) {
            expect(Math.abs(rise(-46, z + 0.1) - rise(-46, z))).toBeLessThan(0.0101);
        }
        expect(rise(-46, CUTTING.north)).toBeCloseTo(0);
        expect(rise(-47.2, CUTTING.south)).toBeCloseTo(0);
    });

    it('keeps its lamps on the ground above', () => {
        const beside = streetLamps(RESORT).filter(
            ({ x, z }) => x > -48 && x < -45 && z > CUTTING.north && z < CUTTING.south,
        );
        expect(beside.length).toBeGreaterThanOrEqual(5);
        expect(streetLamps(RESORT).every(({ base }) => base >= 0)).toBe(true);
    });
});
