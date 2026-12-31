import { InstancedMesh, Line3, Matrix4, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Street } from '../page/map/types';
import { CAR_LENGTH, createCars, fleetOf, lanesOf, sizeAt } from '../page/scene/cars';
import { createUniforms } from '../page/scene/materials';
import { points, segments } from '../page/scene/outline';
import { LEVELS } from '../page/scene/quality';
import { createRandom } from '../page/scene/random';
import { bridges, createStreets, LANE } from '../page/scene/streets';
import { buildStreets } from '../tools/build-streets';
import type { OsmElement } from '../tools/build-map';
import { RESORT } from './map-fixture';

const at = (x: number, z: number) => ({ lon: x / 9249 - 117.919, lat: 33.8091 - z / 11095 });
const way = (id: number, line: readonly [number, number][], tags: Record<string, string>) =>
    ({ type: 'way', id, tags, geometry: line.map(([x, z]) => at(x, z)) }) satisfies OsmElement;
const harbor = { highway: 'primary', name: 'Harbor', oneway: 'yes', lanes: '3' };

describe('buildStreets', () => {
    it('joins a street mapped in pieces, keeping the way it runs', () => {
        const [street, ...others] = buildStreets([
            way(2, [[0, 0], [0, -20]], harbor), // prettier-ignore
            way(1, [[0, 20], [0, 0]], harbor), // prettier-ignore
        ]);
        expect(others).toEqual([]);
        expect(street).toEqual({ kind: 'avenue', lanes: 3, oneWay: true, line: [0, 20, 0, -20] });
    });

    it('never joins the two sides of a divided road', () => {
        const sides = buildStreets([
            way(1, [[0, 20], [0, 0]], harbor), // prettier-ignore
            way(2, [[1, 20], [0, 0]], harbor), // prettier-ignore
        ]);
        expect(sides).toHaveLength(2);
    });

    it('joins a street whose name gains a compass point on the way', () => {
        const streets = buildStreets([
            way(1, [[0, 20], [0, 0]], harbor), // prettier-ignore
            way(2, [[0, 0], [0, -20]], { ...harbor, name: 'South Harbor' }), // prettier-ignore
        ]);
        expect(streets).toHaveLength(1);
    });

    it('never turns traffic back at the end of a divided road', () => {
        const streets = buildStreets([
            way(1, [[0, 20], [0, 0]], harbor), // prettier-ignore
            way(2, [[0, 0], [1, 20]], harbor), // prettier-ignore
        ]);
        expect(streets).toHaveLength(2);
    });

    it('leaves the painted centre line of a two-way street clear', () => {
        const [street] = buildStreets([
            way(1, [[0, 20], [0, 0]], { highway: 'tertiary', lanes: '5' }), // prettier-ignore
        ]);
        expect(street?.lanes).toBe(4);
    });

    it('cuts streets off at the edge of the scene, and leaves out back streets', () => {
        const streets = buildStreets([
            way(1, [[-300, 0], [300, 0]], harbor), // prettier-ignore
            way(2, [[0, 0], [9, 0]], { highway: 'residential' }), // prettier-ignore
            way(3, [[0, 0], [9, 0]], { highway: 'tertiary', name: 'South Clementine Street' }), // prettier-ignore
        ]);
        expect(streets).toHaveLength(1);
        const xs = points(streets[0]?.line ?? []).map(({ x }) => x);
        expect(Math.min(...xs)).toBeGreaterThan(-110);
        expect(Math.max(...xs)).toBeLessThan(90);
    });
});

describe('the mapped streets', () => {
    it('run past both sides of the resort', () => {
        const near = (x: number, z: number) => {
            const spot = new Vector3(x, 0, z);
            return RESORT.streets
                .flatMap(({ line }) => segments(line))
                .map(([a, b]) => new Line3(new Vector3(a.x, 0, a.y), new Vector3(b.x, 0, b.y)))
                .some((part) => {
                    return part.closestPointToPoint(spot, true, new Vector3()).distanceTo(spot) < 5;
                });
        };
        expect(near(34, -20)).toBe(true);
        expect(near(-46, 0)).toBe(true);
        expect(near(0, 68)).toBe(true);
    });

    it('are drawn as one shape', () => {
        const mesh = createStreets(RESORT, createUniforms());
        expect(mesh).toBeInstanceOf(Mesh);
        expect(mesh.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true);
    });

    it('face the sky, so the sun lights them', () => {
        const { geometry } = createStreets(RESORT, createUniforms());
        const at = geometry.getAttribute('position');
        const index = geometry.getIndex();
        const corner = (i: number) => new Vector3().fromBufferAttribute(at, index?.getX(i) ?? 0);
        const down = Array.from({ length: (index?.count ?? 0) / 3 }, (_, i) => {
            const [a, b, c] = [corner(i * 3), corner(i * 3 + 1), corner(i * 3 + 2)];
            return b.sub(a).cross(c.sub(a)).y;
        }).filter((up) => up <= 0);
        expect(index?.count).toBeGreaterThan(0);
        expect(down).toEqual([]);
    });

    it('cross the freeway on bridges', () => {
        const rise = bridges(RESORT);
        // Where Harbor Boulevard and Disneyland Drive cross the I-5.
        expect(rise(34, -66)).toBeGreaterThan(0.4);
        expect(rise(34, 0)).toBe(0);
    });

    it('have no trees standing in them', () => {
        const parts = RESORT.streets.flatMap(({ line, lanes }) =>
            segments(line).map(([a, b]) => ({
                part: new Line3(new Vector3(a.x, 0, a.y), new Vector3(b.x, 0, b.y)),
                half: (lanes * LANE) / 2,
            })),
        );
        const inRoad = points(RESORT.trees).filter(({ x, y }) => {
            const tree = new Vector3(x, 0, y);
            return parts.some(
                ({ part, half }) =>
                    part.closestPointToPoint(tree, true, new Vector3()).distanceTo(tree) < half,
            );
        });
        expect(inRoad).toEqual([]);
    });
});

const road = (over: Partial<Street>): Street => ({
    kind: 'avenue',
    lanes: 2,
    oneWay: false,
    line: [0, 0, 0, -40],
    ...over,
});

describe('lanes', () => {
    it('keep to the right on a two-way street', () => {
        const lanes = lanesOf(road({}));
        // North is towards negative z, so the right-hand side is towards positive x.
        const north = lanes.find(({ line }) => (line.at(-1)?.y ?? 0) < -1);
        const south = lanes.find((lane) => lane !== north);
        expect(north?.line[0]?.x).toBeCloseTo(LANE / 2);
        expect(south?.line[0]?.x).toBeCloseTo(-LANE / 2);
        expect(south?.line[0]?.y).toBeCloseTo(-40);
    });

    it('all run the same way on a one-way street, side by side', () => {
        const lanes = lanesOf(road({ oneWay: true, lanes: 3 }));
        const starts = lanes.map(({ line }) => line[0]?.x ?? NaN).toSorted((a, b) => a - b);
        expect(starts).toHaveLength(3);
        [-LANE, 0, LANE].forEach((x, i) => expect(starts[i]).toBeCloseTo(x));
        expect(lanes.every(({ line }) => line[0]?.y === 0)).toBe(true);
    });
});

describe('cars', () => {
    const cars = createCars(RESORT, createUniforms(), createRandom(5));
    const mesh = cars.object;
    const place = (i: number) => {
        const matrix = new Matrix4();
        mesh.getMatrixAt(i, matrix);
        return new Vector3().setFromMatrixPosition(matrix);
    };

    it('number no more than the traffic and the detail level allow', () => {
        expect(mesh).toBeInstanceOf(InstancedMesh);
        cars.setLimit(400);
        cars.setTraffic({ level: 1, pace: 1 });
        expect(mesh.count).toBe(400);
        cars.setTraffic({ level: 0.25, pace: 1 });
        expect(mesh.count).toBe(100);
        cars.setLimit(100_000);
        cars.setTraffic({ level: 1, pace: 1 });
        expect(mesh.count).toBeGreaterThan(400);
    });

    it('come and go at the ends of a street without popping', () => {
        const [lane] = lanesOf(road({ oneWay: true, lanes: 1 }));
        if (!lane) throw new Error('No lane');
        expect(sizeAt(lane, 0)).toBe(0);
        expect(sizeAt(lane, lane.length)).toBe(0);
        expect(sizeAt(lane, lane.length / 2)).toBe(1);
    });

    it('keep to the most that any detail level shows', () => {
        expect(mesh.instanceMatrix.count).toBeLessThanOrEqual(LEVELS.high.cars);
    });

    it('drive forwards, and slower in heavy traffic', () => {
        const travelled = (pace: number) => {
            cars.setTraffic({ level: 1, pace });
            cars.move(0);
            const before = Array.from({ length: 200 }, (_, i) => place(i));
            cars.move(0.5);
            const steps = before
                .map((from, i) => from.distanceTo(place(i)))
                .toSorted((a, b) => a - b);
            return steps[100] ?? 0;
        };
        const quick = travelled(1);
        expect(quick).toBeGreaterThan(0.2);
        expect(travelled(0.5)).toBeCloseTo(quick / 2, 1);
    });

    it('are back where they were once traffic has gone just as far', () => {
        cars.place(1000);
        const before = Array.from({ length: 50 }, (_, i) => place(i));
        cars.setTraffic({ level: 1, pace: 0.3 });
        cars.place(5000);
        expect(place(0)).not.toEqual(before[0]);
        cars.place(1000);
        expect(Array.from({ length: 50 }, (_, i) => place(i))).toEqual(before);
    });

    it('never drive through one another in a lane', () => {
        const [long] = lanesOf(road({ oneWay: true, lanes: 1, line: [0, 0, 0, -400] }));
        if (!long) throw new Error('No lane');
        const spots = fleetOf([long], createRandom(2))
            .map(({ offset }) => offset)
            .toSorted((a, b) => a - b);
        expect(spots.length).toBeGreaterThan(50);
        const gaps = spots.map((spot, i) => (spots[i + 1] ?? (spots[0] ?? 0) + long.length) - spot);
        expect(Math.min(...gaps)).toBeGreaterThan(CAR_LENGTH * 1.3);
    });
});
