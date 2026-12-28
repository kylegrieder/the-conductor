import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { buildingMesh } from '../page/scene/building-mesh';
import { walkers } from '../page/scene/crowd-plan';
import { createUniforms } from '../page/scene/materials';
import { createMonorail } from '../page/scene/monorail';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { points, segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { addResortWest } from '../page/scene/resort-west';
import { bridges, LANE } from '../page/scene/streets';
import { surroundingTrees } from '../page/scene/surrounding-spots';
import { createTramBridge } from '../page/scene/tram-bridge';
import { TRAM, TRAM_REACH, tramLine, tramParts } from '../page/scene/tram-line';
import { addTramStations, PLATFORMS } from '../page/scene/tram-stations';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { sceneryOf, strikes } from './sweep';

const line = tramLine(RESORT);
const uniforms = createUniforms();
const placeAt = (along: number) => {
    const at = line.curve.getPointAt(along / line.length);
    return { at, ahead: line.curve.getTangentAt(along / line.length) };
};
const every = (step: number) =>
    Array.from({ length: Math.floor(line.length / step) }, (_, i) => placeAt(i * step));
const TIMES = Array.from({ length: Math.ceil(line.period * 2) }, (_, i) => i / 2);

const fromLine = (x: number, z: number, outline: ReturnType<typeof segments>) =>
    Math.min(
        ...outline.map(([a, b]) => {
            const [dx, dz] = [b.x - a.x, b.y - a.y];
            const t = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
            const share = Math.min(Math.max(t, 0), 1);
            return Math.hypot(a.x + dx * share - x, a.y + dz * share - z);
        }),
    );

describe('the parking trams', () => {
    it('keep to the road on the map all the way round', () => {
        const { tramway } = RESORT.surroundings;
        const road = segments([...tramway, ...tramway.slice(0, 2)]);
        const strays = every(0.5)
            .map(({ at }) => fromLine(at.x, at.z, road))
            .filter((gap) => gap > 0.27);
        expect(strays).toEqual([]);
    });

    it('wait beside a platform at both ends, and slow down on their way in', () => {
        expect(line.stops).toHaveLength(3);
        for (const stop of line.stops) {
            const { at } = placeAt(stop - (TRAM_REACH.behind - TRAM_REACH.ahead) / 2);
            const gaps = PLATFORMS.map(({ from, to }) => {
                return fromLine(at.x, at.z, segments([...from, ...to]));
            });
            expect(Math.min(...gaps)).toBeLessThan(1.6);
        }
        const speeds = TIMES.map((t) => {
            const step = line.along(t + 0.5) - line.along(t);
            return ((step + line.length) % line.length) / 0.5;
        });
        const waiting = speeds.filter((speed) => speed < 0.001).length / 2;
        expect(waiting).toBeGreaterThan(20);
        expect(Math.max(...speeds)).toBeLessThan(1.2);
        const jolts = speeds.slice(1).map((speed, i) => Math.abs(speed - (speeds[i] ?? speed)));
        expect(Math.max(...jolts)).toBeLessThan(0.2);
    });

    it('never touch each other', () => {
        const touching = TIMES.filter((t) => {
            const spots = Array.from({ length: TRAM.fleet }, (_, tram) =>
                tramParts(line, tram, t).map((along) => placeAt(along).at),
            );
            return spots.some((one, i) =>
                spots
                    .slice(i + 1)
                    .some((two) => one.some((a) => two.some((b) => a.distanceTo(b) < 0.3))),
            );
        });
        expect(touching).toEqual([]);
    });

    it('drive through nothing that is drawn', () => {
        const pieces = createPieces();
        addResortWest(pieces);
        addTramStations(pieces);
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
            createTramBridge(RESORT, uniforms),
        );
        const room = new Vector3(TRAM.width + 0.04, TRAM.height, 0.7);
        const struck = every(0.25)
            .filter(({ at, ahead }) =>
                strikes(scenery, at.clone().setY(0.045 + TRAM.height / 2), ahead, room),
            )
            .map(({ at }) => `${at.x.toFixed(1)},${at.z.toFixed(1)}`);
        expect(struck).toEqual([]);
    });

    it('pass under every street that they cross, clear of its cars', () => {
        const rise = bridges(RESORT);
        const roads = RESORT.streets.flatMap(({ line: road, lanes }) =>
            segments(road).map((part) => ({ part, half: (lanes * LANE) / 2 })),
        );
        const under = every(0.1).filter(({ at }) =>
            roads.some(({ part, half }) => fromLine(at.x, at.z, [part]) < half + TRAM.width / 2),
        );
        expect(under.length).toBeGreaterThan(0);
        for (const { at } of under) expect(rise(at.x, at.z)).toBeGreaterThan(TRAM.height + 0.05);
    });

    it('have no tree in their way', () => {
        const trees = [
            ...surroundingTrees(RESORT),
            ...plants(RESORT, createRandom(7)).filter(({ kind }) => kind !== 'shrub'),
        ].filter(({ x }) => x < -10);
        const road = segments(every(0.5).flatMap(({ at }) => [at.x, at.z]));
        const hit = trees.filter(({ x, z }) => fromLine(x, z, road) < 0.2);
        expect(hit).toEqual([]);
    });

    const westerners = [13, 1, 2]
        .flatMap((seed) => walkers(RESORT, createRandom(seed), 3500))
        .filter(({ from }) => from[0] < -10);

    it('meet no guest', () => {
        const road = every(0.15).map(({ at }) => at);
        const room = (TRAM.width / 2 + 0.03) ** 2;
        const hit = westerners.filter(({ from, to }) =>
            [0, 0.25, 0.5, 0.75, 1].some((share) => {
                const x = from[0] + (to[0] - from[0]) * share;
                const z = from[1] + (to[1] - from[1]) * share;
                return road.some((at) => (at.x - x) ** 2 + (at.z - z) ** 2 < room);
            }),
        );
        expect(hit).toEqual([]);
    });

    it('have no guest walk through the walls of the bridge over them', () => {
        const rise = bridges(RESORT);
        const people = walkers(RESORT, createRandom(13), 3500).filter(({ from: [x, z] }) => {
            return Math.hypot(x + 47, z + 59) < 14;
        });
        const roads = RESORT.streets.map(({ line: road, lanes }) => {
            return { parts: segments(road), half: (lanes * LANE) / 2 };
        });
        const through = people.filter(({ from, to }) =>
            [0, 0.2, 0.4, 0.6, 0.8, 1].some((share) => {
                const x = from[0] + (to[0] - from[0]) * share;
                const z = from[1] + (to[1] - from[1]) * share;
                if (rise(x, z) < 0.1) return false;
                return roads.some(({ parts, half }) => fromLine(x, z, parts) < half);
            }),
        );
        expect(people.length).toBeGreaterThan(0);
        expect(through).toEqual([]);
    });

    it('stop at stations whose parts all hold together', () => {
        const parts = partsOf(addTramStations);
        expect(floating(parts)).toEqual([]);
        expect(flickering(parts, 0.02)).toEqual([]);
        expect(points(RESORT.surroundings.tramway).length).toBeGreaterThan(60);
    });
});
