import { Box3, InstancedMesh, Line3, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';
import { CROSSING, SHED } from '../page/scene/cars-rides';
import { CARS_WHIRLS, DANCERS } from '../page/scene/cars-whirls';
import { HORSE_ROWS } from '../page/scene/fantasyland-rides';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { createWhirls, type Whirl, type Whirls } from '../page/scene/whirl';
import { skySchoolWhirl } from '../page/scene/sky-school-cars';
import { WHIRLS as ON_THEIR_OWN } from '../page/scene/whirling-rides';
import { RESORT } from './map-fixture';
import { plantedOnPage } from './page-planting';
import { firstHit, sceneryOf } from './sweep';

const WHIRLS = [...ON_THEIR_OWN, skySchoolWhirl(RESORT)];

// Each edge of a shape once, as it stands before it moves.
function edgesOf({ geometry }: InstancedMesh): readonly Line3[] {
    const position = geometry.getAttribute('position');
    const corners = geometry.index?.array ?? [];
    const known = new Map<string, Line3>();
    for (let i = 0; i < corners.length; i++) {
        const next = i % 3 === 2 ? i - 2 : i + 1;
        const ends = [corners[i] ?? 0, corners[next] ?? 0].map((corner) =>
            new Vector3().fromBufferAttribute(position, corner),
        );
        const [a, b] = ends;
        const name = ends
            .map((end) =>
                end
                    .toArray()
                    .map((n) => n.toFixed(3))
                    .join(),
            )
            .sort()
            .join();
        if (a && b) known.set(name, new Line3(a, b));
    }
    return [...known.values()];
}

// Where the moving parts of a ride cut through any leaf during one whole ride.
function brushes(whirl: Whirl): readonly string[] {
    const [cx, cz] = whirl.at;
    const trees = plantedOnPage(
        RESORT,
        false,
        (x, z) => Math.hypot(x - cx, z - cz) < 1 + whirl.reach,
    );
    const boxes = trees.map((tree) => new Box3().setFromObject(tree));
    const leaves = sceneryOf(...trees);
    const rides = createWhirls([whirl], createUniforms());
    const parts: { part: InstancedMesh; edges: readonly Line3[] }[] = [];
    rides.object.traverse((part) => {
        if (part instanceof InstancedMesh) parts.push({ part, edges: edgesOf(part) });
    });
    const [place, box, line] = [new Matrix4(), new Box3(), new Line3()];
    const found = new Set<string>();
    const sweep = ({ part, edges }: (typeof parts)[number]) => {
        part.geometry.computeBoundingBox();
        for (let i = 0; i < part.count; i++) {
            part.getMatrixAt(i, place);
            place.setPosition(
                new Vector3().setFromMatrixPosition(place).add(new Vector3(cx, 0, cz)),
            );
            box.copy(part.geometry.boundingBox ?? box).applyMatrix4(place);
            if (!boxes.some((tree) => tree.intersectsBox(box))) continue;
            for (const edge of edges) {
                line.copy(edge).applyMatrix4(place);
                const met = firstHit(
                    leaves,
                    line.start,
                    line.delta(new Vector3()),
                    line.distance(),
                );
                if (met) found.add(`${met.x.toFixed(0)},${met.z.toFixed(0)}`);
            }
        }
    };
    const long = Math.min(whirl.cycle.run + whirl.cycle.rest, 150);
    for (let at = 0; at < long; at += 0.7) {
        rides.move(at);
        parts.forEach(sweep);
    }
    return [...found];
}

const watch = (whirl: Whirl) => {
    const rides = createWhirls([whirl], createUniforms());
    const parts: InstancedMesh[] = [];
    rides.object.traverse((part) => {
        if (part instanceof InstancedMesh) parts.push(part);
    });
    const matrix = new Matrix4();
    return (seconds: number): Vector3[] => {
        rides.move(seconds);
        return parts.flatMap((part) =>
            Array.from({ length: part.count }, (_, i) => {
                part.getMatrixAt(i, matrix);
                return new Vector3(0.3, 0, 0.1).applyMatrix4(matrix);
            }),
        );
    };
};
const moved = (a: readonly Vector3[], b: readonly Vector3[]) =>
    Math.max(...a.map((place, i) => place.distanceTo(b[i] ?? place)));

describe('the rides that spin', () => {
    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'names a real ride: %s',
        (name) => {
            expect(RIDES.some((ride) => ride.name === name)).toBe(true);
        },
    );

    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'is already moving when the page opens: %s',
        (_, whirl) => {
            const placesAt = watch(whirl);
            expect(moved(placesAt(0), placesAt(1))).toBeGreaterThan(0.04);
        },
    );

    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'never jumps from one frame to the next: %s',
        (_, whirl) => {
            // The bobsleds run all day, and go round about once a minute
            const long = Math.min(whirl.cycle.run + whirl.cycle.rest, 150);
            const placesAt = watch(whirl);
            let before = placesAt(0);
            for (let at = 0.1; at < long; at += 0.1) {
                const after = placesAt(at);
                const most = moved(before, after);
                if (most >= 0.35) throw new Error(`Jumped by ${most} at ${at.toFixed(1)}`);
                before = after;
            }
        },
    );

    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'stands still while it is closed: %s',
        (name, whirl) => {
            const rides = createWhirls([whirl], createUniforms());
            const id = RIDES.find((ride) => ride.name === name)?.id ?? '';
            rides.show([{ id, kind: 'closed' }]);
            const matrixOf = () => {
                const found: number[] = [];
                rides.object.traverse((part) => {
                    if (part instanceof InstancedMesh) found.push(...part.instanceMatrix.array);
                });
                return found;
            };
            const before = matrixOf();
            rides.move(5);
            expect(matrixOf()).toEqual(before);
        },
    );

    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'never brushes a tree: %s',
        (_, whirl) => {
            expect(brushes(whirl)).toEqual([]);
        },
    );
});

describe('King Arthur Carrousel', () => {
    it('has all 68 horses, none of them nose to tail', () => {
        expect(HORSE_ROWS.reduce((sum, { count }) => sum + count, 0)).toBe(68);
        for (const { count, out } of HORSE_ROWS)
            expect(2 * out * Math.sin(Math.PI / count)).toBeGreaterThan(0.247);
    });
});

describe('the vehicles in Cars Land', () => {
    const built = new Map<Whirl, Whirls>();
    const placesOf = (whirl: Whirl, part: string, seconds: number) => {
        const rides = built.get(whirl) ?? createWhirls([whirl], createUniforms());
        built.set(whirl, rides);
        rides.move(seconds);
        const mesh = rides.object.getObjectByName(part);
        if (!(mesh instanceof InstancedMesh)) throw new Error(`No ${part}`);
        const matrix = new Matrix4();
        return Array.from({ length: mesh.count }, (_, i) => {
            mesh.getMatrixAt(i, matrix);
            return matrix.clone();
        });
    };
    const middles = (...asked: Parameters<typeof placesOf>) =>
        placesOf(...asked).map((place) => new Vector3().setFromMatrixPosition(place));
    const closest = (places: readonly Vector3[]) =>
        Math.min(...places.flatMap((a, i) => places.slice(i + 1).map((b) => a.distanceTo(b))));

    it.each(CARS_WHIRLS.map((whirl, i) => [`${whirl.ride} ${i}`, whirl] as const))(
        'never drive through each other: %s',
        (_, whirl) => {
            const part = whirl.parts[0]?.name ?? '';
            for (let at = 0; at < 100; at += 0.5)
                expect(closest(middles(whirl, part, at)), `at ${at}`).toBeGreaterThan(0.17);
        },
    );

    it.each([0, 1])('keeps the trailers of track %i clear of the shed and the posts', (track) => {
        const whirl = CARS_WHIRLS[track];
        if (!whirl) throw new Error('No track');
        const corners = [-0.17, -0.1, -0.03].flatMap((x) =>
            [-0.0575, 0.0575].map((z) => new Vector3(x, 0, z)),
        );
        const shed = ring(SHED.flat());
        for (let at = 0; at < 90; at += 0.25) {
            for (const place of placesOf(whirl, 'trailers', at)) {
                for (const corner of corners) {
                    const { x, z } = corner.clone().applyMatrix4(place);
                    const [px, pz] = [x + whirl.at[0], z + whirl.at[1]];
                    expect(contains(shed, px, pz), `shed at ${at}`).toBe(false);
                    for (const [postX, postZ] of CROSSING)
                        expect(Math.hypot(px - postX, pz - postZ)).toBeGreaterThan(0.015);
                }
            }
        }
    });

    it.each([0, 1])('swings the trailers of track %i without a snap', (track) => {
        const whirl = CARS_WHIRLS[track];
        if (!whirl) throw new Error('No track');
        const ways = (at: number) =>
            placesOf(whirl, 'trailers', at).map((place) =>
                new Vector3(1, 0, 0).transformDirection(place),
            );
        let before = ways(20);
        for (let at = 20 + 1 / 60; at < 50; at += 1 / 60) {
            const after = ways(at);
            expect(Math.max(...after.map((way, i) => way.angleTo(before[i] ?? way)))).toBeLessThan(
                0.09,
            );
            before = after;
        }
    });

    it('fills Luigi’s floor with cars', () => {
        expect(DANCERS).toBe(20);
    });
});
