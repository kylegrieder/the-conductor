import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addDowntownDisney, downtownDisneyFootprints } from '../page/scene/downtown-disney';
import { HUT, DRUM, TEMPLE } from '../page/scene/downtown-west';
import { RING_BAR } from '../page/scene/downtown-east';
import { buildingMesh } from '../page/scene/building-mesh';
import { inDowntown, walkers } from '../page/scene/crowd';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { monorailCurve, monorailPosts, POST_TOP } from '../page/scene/monorail-line';
import { points, segments } from '../page/scene/outline';
import { CAR_LENGTH, lanesOf } from '../page/scene/cars';
import { streetLamps } from '../page/scene/street-furniture';
import { bridges } from '../page/scene/streets';
import { UNDERPASS } from '../page/scene/underpass';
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
            ({ outline }) => isRedrawn(outline) && (outline[0] ?? 0) < -26,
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

    it('takes every lane below the ground wherever guests cross', () => {
        expect(across).toHaveLength(4);
        for (const [a, b] of across) {
            for (let z = UNDERPASS.north[1]; z <= UNDERPASS.south[0]; z += 0.05) {
                const x = a.x + ((b.x - a.x) * (z - a.y)) / (b.y - a.y);
                // A car's roof is 0.29 above its road, and its nose or tail 0.31 from its middle.
                expect(rise(x, z)).toBeLessThan(-0.3);
            }
        }
    });

    it('hides each car between the walls while it sinks', () => {
        const [outer, inner] = UNDERPASS.north;
        for (let z = outer - 1; z < 0; z += 0.01) {
            const depth = -rise(-46, z);
            if (depth > 0) expect(z - CAR_LENGTH / 2).toBeGreaterThanOrEqual(outer);
            if (depth < 0.29) expect(z + CAR_LENGTH / 2).toBeLessThanOrEqual(inner + 0.01);
        }
    });

    it('stays level outside its walls', () => {
        expect(rise(-46, UNDERPASS.north[0] - 0.1)).toBe(0);
        expect(rise(-47.2, UNDERPASS.south[1] + 0.1)).toBe(0);
        expect(streetLamps(RESORT).every(({ base }) => base >= 0)).toBe(true);
    });
});
