import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { addCadillacRange } from '../page/scene/cadillac-range';
import { createCarsLand } from '../page/scene/cars-land';
import { createUniforms } from '../page/scene/materials';
import { addOrnamentValley, ENTRANCE_ARCH, TUNNELS } from '../page/scene/ornament-valley';
import { createPieces } from '../page/scene/pieces';
import { createProps } from '../page/scene/props';
import { FALLS_BRIDGE, GATEWAY } from '../page/scene/racers-bridges';
import {
    CAR,
    CROSSING,
    QUEUE_SPAN,
    RACE,
    ROAD_CARS,
    roadPoint,
    roadPoints,
    SCENIC,
    TRUSS,
    type Road,
} from '../page/scene/racers-road';
import { createRandom } from '../page/scene/random';
import { roadCarBoxes } from '../page/scene/road-cars';
import { createTracks } from '../page/scene/tracks';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';
import { covers, firstHit, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const land = createCarsLand(uniforms);
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const models = sceneryOf(land);
const scenery = sceneryOf(
    land,
    mapped,
    createProps(RESORT, uniforms),
    createBridges(RESORT, uniforms),
);
const DOWN = new Vector3(0, -1, 0);
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
const ROADS = [
    ['the race road', RACE],
    ['the winding road', SCENIC],
] as const;
const lanesOf = (road: Road) => [
    ...new Set(ROAD_CARS.filter((car) => car.road === road).map(({ aside }) => aside)),
];
const size = new Vector3(CAR.width, CAR.height - 0.02, CAR.length);

describe("the racers' roads", () => {
    it.each(ROADS)('leave every car on %s room all the way', (_, road) => {
        const ends = CAR.length / 2 + 0.02;
        const struck = roadPoints(road, 0.08, ends, road.length - ends).flatMap(
            ({ at, side, along }) => {
                const ahead = road.curve.getTangentAt(along / road.length).setY(0);
                return lanesOf(road).flatMap((aside) => {
                    const middle = at.clone().addScaledVector(side, aside);
                    middle.y += CAR.height / 2 + 0.03;
                    return strikes(scenery, middle, ahead, size) ? [round(middle)] : [];
                });
            },
        );
        expect(struck).toEqual([]);
    });

    it.each(ROADS)('hold up the wheels of every car on %s', (_, road) => {
        const adrift = roadPoints(road, 0.1, 0.2, road.length - 0.2).flatMap(({ at, side }) =>
            lanesOf(road)
                .flatMap((aside) => [aside - CAR.width / 2, aside + CAR.width / 2])
                .map((aside) => at.clone().addScaledVector(side, aside))
                .filter((wheel) => {
                    const from = wheel.clone().setY(wheel.y + 0.05);
                    const surface = firstHit(models, from, DOWN, 1);
                    return Math.abs((surface?.y ?? 0) - wheel.y) > 0.02;
                })
                .map(round),
        );
        expect(adrift).toEqual([]);
    });

    it('keep the cars apart, side by side and one behind another', () => {
        const close = ROAD_CARS.flatMap((a, i) =>
            ROAD_CARS.slice(i + 1).filter((b) => {
                if (a.road !== b.road) return false;
                const gap = Math.abs(a.offset - b.offset) % a.road.length;
                const along = Math.min(gap, a.road.length - gap);
                return along < CAR.length + 0.1 && Math.abs(a.aside - b.aside) < CAR.width + 0.05;
            }),
        );
        expect(close).toEqual([]);
        expect(ROAD_CARS.length).toBeGreaterThan(10);
    });

    it('cross themselves and each other only with room for a car between', () => {
        const stops = [RACE, SCENIC].flatMap((road, which) =>
            roadPoints(road, 0.15).map((point) => ({ ...point, which })),
        );
        const near = stops.flatMap((a, i) =>
            stops.slice(i + 1).filter((b) => {
                if (a.which === b.which && Math.abs(a.along - b.along) < 1.6) return false;
                const flat = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z);
                return flat < a.half + b.half && Math.abs(a.at.y - b.at.y) < CAR.height + 0.15;
            }),
        );
        expect(near.map(({ at }) => round(at))).toEqual([]);
    });

    it('carry cars built within the room that is kept for them', () => {
        const wide = roadCarBoxes().filter(({ seat: [across, up, ahead], size: [w, h, l] }) => {
            const lane = Math.min(...ROAD_CARS.map(({ aside }) => Math.abs(across - aside)));
            return (
                lane + w / 2 > CAR.width / 2 + 0.001 ||
                up + h / 2 > CAR.height ||
                up - h / 2 < -0.001 ||
                Math.abs(ahead) + l / 2 > CAR.length / 2 + 0.001
            );
        });
        expect(wide).toEqual([]);
    });
});

const NAMED = [
    ['the steel truss', TRUSS],
    ['the span over the queue', QUEUE_SPAN],
    ['the road over itself', CROSSING],
] as const;

describe("the racers' cars, as drawn", () => {
    const tracks = createTracks(RESORT, uniforms);
    const count = roadCarBoxes().length;
    // The posts of the coasters are drawn from the same kind of mesh, before the trains
    const trains = tracks.object.children
        .filter((child): child is InstancedMesh => child instanceof InstancedMesh)
        .at(-1);
    // The boxes of the cars come after those of every other train
    const boxesAt = (seconds: number) => {
        tracks.move(seconds);
        return Array.from({ length: count }, (_, i) => {
            const matrix = new Matrix4();
            trains?.getMatrixAt(trains.count - count + i, matrix);
            return matrix;
        });
    };
    const TIMES = [0, 7.3, 19.9, 41, 88.8];

    it('keep to the road and sit level on it', () => {
        const stops = [RACE, SCENIC].flatMap((road) => roadPoints(road, 0.05));
        const astray = TIMES.flatMap(boxesAt).filter((matrix) => {
            const at = new Vector3().setFromMatrixPosition(matrix);
            const right = new Vector3().setFromMatrixColumn(matrix, 0).normalize();
            const on = stops.some(
                ({ at: stop, half }) =>
                    Math.hypot(stop.x - at.x, stop.z - at.z) < half - 0.02 &&
                    at.y > stop.y &&
                    at.y < stop.y + CAR.height,
            );
            return !on || Math.abs(right.y) > 0.001;
        });
        expect(count).toBeGreaterThan(50);
        expect(astray).toEqual([]);
    });

    it('move ahead', () => {
        const [before, after] = [boxesAt(10), boxesAt(10.2)];
        const still = before.filter((matrix, i) => {
            const next = after[i];
            if (!next) return true;
            const step = new Vector3()
                .setFromMatrixPosition(next)
                .sub(new Vector3().setFromMatrixPosition(matrix));
            const nose = new Vector3().setFromMatrixColumn(matrix, 2).normalize();
            return step.length() < 0.01 || (step.length() < 1 && step.normalize().dot(nose) < 0.9);
        });
        expect(still).toEqual([]);
    });
});

describe("the bridges of the racers' roads", () => {
    it.each(NAMED)('rest %s on the ground at both ends', (_, [from, to]) => {
        for (const along of [from - 0.1, to + 0.1]) {
            const { at, side, half } = roadPoint(RACE, along);
            const held = [-1, 1].map((way) => {
                const edge = at.clone().addScaledVector(side, way * (half + 0.02));
                return [0.12, at.y / 2, at.y - 0.12].every((y) =>
                    strikes(models, edge.clone().setY(y), side, new Vector3(0.3, 0.1, 0.7)),
                );
            });
            expect(held).toEqual([true, true]);
        }
    });

    it.each([
        ['the steel truss', TRUSS, 0.42],
        ['the span over the queue', QUEUE_SPAN, 0.36],
    ] as const)('leave guests room to walk under %s', (_, [from, to], tall) => {
        const guest = new Vector3(0.1, tall - 0.04, 0.1);
        const middle = roadPoint(RACE, (from + to) / 2);
        const steps = Array.from({ length: 25 }, (__, i) => i / 12 - 1).map((share) =>
            middle.at
                .clone()
                .addScaledVector(middle.side, share * (middle.half + 0.3))
                .setY(tall / 2 + 0.01),
        );
        expect(steps.some((at) => covers(models, at, 'up', 1))).toBe(true);
        const struck = steps.filter((at) => strikes(scenery, at, middle.side, guest));
        expect(struck.map(round)).toEqual([]);
    });

    it('open the ground below the spans over the queue', () => {
        for (const [from, to] of [TRUSS, QUEUE_SPAN]) {
            const { at } = roadPoint(RACE, (from + to) / 2);
            const under = firstHit(models, at.clone().setY(at.y - 0.12), DOWN, 2);
            expect(under?.y ?? 0).toBeLessThan(0.25);
        }
    });

    it('ends the bridge over the waterfall in rock on both sides', () => {
        const pieces = createPieces();
        addCadillacRange(pieces.group(0, 0));
        addOrnamentValley(pieces.group(0, 0));
        const rock = sceneryOf(pieces.build(uniforms));
        const { from, to, y } = FALLS_BRIDGE;
        const run = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
        // Its last few metres pass through the face of the rock
        const ends = [0, 1].map((end) =>
            [0, 0.06, 0.12, 0.18].some((step) => {
                const at = new Vector3(from[0], y - 0.03, from[1]);
                at.addScaledVector(run, Math.abs(end - step));
                return strikes(rock, at, run, new Vector3(0.1, 0.06, 0.12));
            }),
        );
        expect(ends).toEqual([true, true]);
    });
});

describe('the tunnels and arches of Ornament Valley', () => {
    it.each(Object.entries(TUNNELS))('closes rock over the road in the %s tunnel', (_, tunnel) => {
        const middle = tunnel.points[Math.floor(tunnel.points.length / 2)];
        if (!middle) throw new Error('An empty tunnel');
        const at = middle.at.clone().setY(middle.at.y + 0.2);
        expect(covers(models, at, 'up', 1.2)).toBe(true);
    });

    const guest = new Vector3(0.1, 0.26, 0.1);
    it.each([
        ['the arch into Cars Land', ENTRANCE_ARCH.points.map(({ at }) => at)],
        [
            "the gateway of the racers' queue",
            Array.from({ length: 13 }, (_, i) => i / 12 - 0.5).map(
                (step) =>
                    new Vector3(
                        GATEWAY.x + Math.sin(GATEWAY.turn) * step,
                        0,
                        GATEWAY.z + Math.cos(GATEWAY.turn) * step,
                    ),
            ),
        ],
    ] as const)('leaves room to walk under %s', (_, line) => {
        const steps = line.map((at) => at.clone().setY(0.17));
        expect(steps.some((at) => covers(models, at, 'up', 2))).toBe(true);
        const [first, last] = [steps[0], steps.at(-1)];
        if (!first || !last) throw new Error('No way through');
        const ahead = last.clone().sub(first);
        const side = new Vector3(-ahead.z, 0, ahead.x).normalize();
        const struck = steps.flatMap((at) =>
            [-0.2, 0, 0.2]
                .map((aside) => at.clone().addScaledVector(side, aside))
                .filter((spot) => strikes(scenery, spot, ahead, guest)),
        );
        expect(struck.map(round)).toEqual([]);
    });
});
