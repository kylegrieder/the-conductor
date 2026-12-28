import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { LEVELS } from '../page/scene/quality';
import { buildingMesh } from '../page/scene/building-mesh';
import { BUS_SIZE, busLines, busPlace, busStreet, type BusLine } from '../page/scene/bus-line';
import { createBuses } from '../page/scene/buses';
import { createCars, lanesOf } from '../page/scene/cars';
import { walkers } from '../page/scene/crowd-plan';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { createMonorail } from '../page/scene/monorail';
import { segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { addResortWest } from '../page/scene/resort-west';
import { bridges } from '../page/scene/streets';
import { signalPosts, streetLamps } from '../page/scene/street-furniture';
import { surroundingTrees } from '../page/scene/surrounding-spots';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';
import { insideAny, sceneryOf, strikes } from './sweep';

const lines = busLines(RESORT);
const uniforms = createUniforms();
const ALL_ROUTES = 84 * 12;

// Circles along the middle of a bus that together cover it.
function covering(line: BusLine, bus: number, seconds: number) {
    const { length, width } = BUS_SIZE[line.route.kind];
    const place = busPlace(line, bus, seconds);
    const spots = [-0.5, -0.17, 0.17, 0.5].map((share) => {
        const out = share * (length - width);
        return place.at.clone().addScaledVector(place.ahead, out);
    });
    return { ...place, spots, room: width / 2 };
}
const seats = lines.flatMap((line) =>
    Array.from({ length: line.buses }, (_, bus) => ({ line, bus })),
);

// One bus of each route, all the way along.
const journeys = lines
    .flatMap((line) =>
        Array.from({ length: Math.ceil(line.buses * 84 * 4) }, (_, i) => covering(line, 0, i / 4)),
    )
    .filter(({ size }) => size === 1);

// Whether any bus on its way comes within reach of a place, asked of only those close by.
const filed = new Map<string, { x: number; z: number; room: number }[]>();
for (const { spots, room } of journeys) {
    for (const { x, z } of spots) {
        const key = `${Math.floor(x)},${Math.floor(z)}`;
        const list = filed.get(key) ?? [];
        list.push({ x, z, room });
        filed.set(key, list);
    }
}
const busWithin = (x: number, z: number, reach: number) =>
    [-1, 0, 1].some((dx) =>
        [-1, 0, 1].some((dz) =>
            filed
                .get(`${Math.floor(x) + dx},${Math.floor(z) + dz}`)
                ?.some((bus) => Math.hypot(bus.x - x, bus.z - z) < bus.room + reach),
        ),
    );

const toLine = ({ x, z }: Vector3, parts: ReturnType<typeof segments>) =>
    Math.min(
        ...parts.map(([a, b]) => {
            const [dx, dz] = [b.x - a.x, b.y - a.y];
            const t = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
            const share = Math.min(Math.max(t, 0), 1);
            return Math.hypot(a.x + dx * share - x, a.y + dz * share - z);
        }),
    );
const named = ({ x, z }: Vector3) => `${x.toFixed(1)},${z.toFixed(1)}`;

describe('the buses', () => {
    it('keep to the roads on the map', () => {
        // The drives meet the boulevard at two sets of signals, where the map has no road of its own.
        const junction = [
            [29.7, 23.4, 33, 23],
            [28, 26.3, 30.25, 25.1, 33, 24.6],
        ];
        const roads = [
            ...junction,
            ...RESORT.roads,
            ...RESORT.streets.map(({ line }) => line),
        ].flatMap(segments);
        // The bays are wide enough for two buses side by side on either side of the mapped line.
        const strays = journeys.filter(({ at }) => toLine(at, roads) > 1.3);
        expect(strays.map(({ at }) => named(at))).toEqual([]);
    });

    it('never touch each other', () => {
        const close = new Set<string>();
        for (let t = 0; t < ALL_ROUTES; t += 1) {
            const out = seats
                .map(({ line, bus }) => covering(line, bus, t))
                .filter(({ size }) => size > 0.02);
            out.forEach((one, i) =>
                out.slice(i + 1).forEach((two) => {
                    if (one.at.distanceTo(two.at) > 2) return;
                    const gap = Math.min(
                        ...one.spots.flatMap((a) => two.spots.map((b) => a.distanceTo(b))),
                    );
                    if (gap - one.room - two.room < 0.3) close.add(named(one.at));
                }),
            );
        }
        expect([...close]).toEqual([]);
    });

    it('slow down for their stops, wait at the kerb there and drive on', () => {
        const plazas = RESORT.plazas.flatMap((plaza) => segments([...plaza, ...plaza.slice(0, 2)]));
        for (const { route, wait, leaves, arrives, path } of lines) {
            const waits = leaves.flatMap((left, i) => (left - (arrives[i] ?? 0) > 1 ? [i] : []));
            expect(waits).toHaveLength(route.stops.length);
            expect(wait).toBeGreaterThan(8);
            for (const i of waits) {
                const at = path[i] ?? new Vector3();
                const shelter = Math.min(
                    toLine(at, plazas),
                    // Beside the row of shelters there is only a planted strip on the map.
                    Math.abs(at.x - 29.65),
                );
                expect(shelter).toBeLessThan(0.9);
            }
        }
    });

    it('go round without a jump in view', () => {
        for (const line of lines) {
            let before = busPlace(line, 0, 0);
            let speed = NaN;
            for (let t = 0.25; t < line.buses * 84 * 1.1; t += 0.25) {
                const now = busPlace(line, 0, t);
                const pace = now.at.distanceTo(before.at) / 0.25;
                if (now.size > 0.05 && before.size > 0.05) {
                    expect(pace).toBeLessThan(1.6);
                    if (!Number.isNaN(speed)) expect(Math.abs(pace - speed)).toBeLessThan(0.2);
                    expect(now.ahead.angleTo(before.ahead)).toBeLessThan(0.35);
                    expect(Math.abs(now.size - before.size)).toBeLessThan(0.1);
                    speed = pace;
                } else speed = NaN;
                before = now;
            }
        }
    });

    it('share the boulevard with no car', () => {
        const street = busStreet(RESORT);
        if (!street) throw new Error('No street for the buses');
        const cars = createCars(RESORT, uniforms, createRandom(23));
        cars.setLimit(LEVELS.high.cars);
        cars.setTraffic({ level: 1, pace: 1 });
        const matrix = new Matrix4();
        const kerb =
            lanesOf(street)
                .at(-1)
                ?.line.flatMap(({ x, y }) => [x, y]) ?? [];
        const parts = segments(kerb);
        const spots = Array.from({ length: cars.object.count }, (_, i) => {
            cars.object.getMatrixAt(i, matrix);
            return new Vector3().setFromMatrixPosition(matrix);
        });
        // Cars on the freeway below pass under the boulevard's bridge.
        const above = ({ x, y, z }: Vector3) => y > bridges(RESORT)(x, z);
        const along = spots
            .filter((at) => above(at))
            .filter(({ x, z }) => x > 31 && x < 34 && z > -97 && z < 61);
        expect(along.length).toBeGreaterThan(5);
        const taken = along.filter((at) => toLine(at, parts) < 0.13 + BUS_SIZE.coach.width / 2);
        expect(taken.map(named)).toEqual([]);
        // Nor do the big roads that cross at either end reach them.
        const crossing = RESORT.streets
            .filter((one) => one !== street && one.kind === 'avenue' && one.lanes === 3)
            .filter(({ line }) => Math.abs((line.at(-1) ?? 0) - (line[1] ?? 0)) < 2)
            .flatMap((one) =>
                lanesOf(one).flatMap(({ line }) => segments(line.flatMap(({ x, y }) => [x, y]))),
            );
        const met = journeys.filter(({ spots: [first, , , last] }) =>
            [first, last].some(
                (at) => at && (at.z < -90 || at.z > 50) && toLine(at, crossing) < 0.3,
            ),
        );
        expect(met.map(({ at }) => named(at))).toEqual([]);
    });

    it('drive through nothing that is drawn', () => {
        const pieces = createPieces();
        addResortWest(pieces);
        const mapped = (buildings: typeof RESORT.buildings) =>
            new Mesh(
                toGeometry(
                    buildingMesh({ ...RESORT, buildings, rocks: [], mesas: [] }, createRandom(3)),
                ),
                new MeshBasicMaterial({ side: DoubleSide }),
            );
        const scenery = sceneryOf(
            pieces.build(uniforms),
            mapped(RESORT.buildings),
            mapped(RESORT.surroundings.buildings),
            createMonorail(RESORT, uniforms).object,
        );
        const solid = insideAny(landFootprints(RESORT));
        const struck = journeys.filter(({ at, ahead, spots, room }) => {
            const box = new Vector3(room * 2 + 0.02, 0.26, spots.length * 0.18);
            return (
                strikes(scenery, at.clone().setY(at.y + 0.18), ahead, box) ||
                spots.some(({ x, z }) => solid(x, z))
            );
        });
        expect([...new Set(struck.map(({ at }) => named(at)))]).toEqual([]);
    });

    it('have no plant, lamp or signal in their way', () => {
        const spread = { round: 0.6, shrub: 0.6, conifer: 0.32, palm: 0 };
        const trunks = [
            ...surroundingTrees(RESORT).map((tree) => ({ ...tree, reach: 0.04 })),
            ...plants(RESORT, createRandom(7)).map(({ kind, x, z, size }) => {
                return { x, z, reach: Math.max(spread[kind] * size, 0.04) };
            }),
            ...[...signalPosts(RESORT), ...streetLamps(RESORT)].map(({ x, z }) => {
                return { x, z, reach: 0.03 };
            }),
        ].filter(({ x }) => x > 10 && x < 34);
        const hit = trunks.filter(({ x, z, reach }) => busWithin(x, z, reach));
        expect(hit.map(({ x, z }) => `${x.toFixed(2)},${z.toFixed(2)}`)).toEqual([]);
    });

    const near = [13, 1, 2]
        .flatMap((seed) => walkers(RESORT, createRandom(seed), 3500))
        .filter(({ from: [x] }) => x > 9);

    it('meet no guest', () => {
        const hit = near.filter(({ from, to }) =>
            [0, 0.2, 0.4, 0.6, 0.8, 1].some((share) => {
                const x = from[0] + (to[0] - from[0]) * share;
                const z = from[1] + (to[1] - from[1]) * share;
                return busWithin(x, z, 0.03);
            }),
        );
        expect(near.length).toBeGreaterThan(50);
        expect(hit.map(({ from, to }) => `${from} to ${to}`)).toEqual([]);
    });

    it('are drawn in two calls, with few triangles', () => {
        const meshes = createBuses(RESORT, uniforms).object.children.filter(
            (child) => child instanceof InstancedMesh,
        );
        expect(meshes).toHaveLength(2);
        const triangles = meshes.reduce(
            (sum, { geometry, count }) => sum + ((geometry.index?.count ?? 0) / 3) * count,
            0,
        );
        expect(triangles).toBeGreaterThan(1000);
        expect(triangles).toBeLessThan(8000);
    });

    it('leave out what a map without their street cannot show', () => {
        expect(busLines({ ...RESORT, streets: [] })).toEqual([]);
    });
});
