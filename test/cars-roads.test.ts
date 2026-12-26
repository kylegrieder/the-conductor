import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { addCadillacRange, addRangeRock, BACK_WALL, crest } from '../page/scene/cadillac-range';
import { createCarsLand } from '../page/scene/cars-land';
import { createUniforms } from '../page/scene/materials';
import { addWaterfall, ENTRANCE_ARCH, TUNNELS } from '../page/scene/ornament-valley';
import { contains, extent, points, ring } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { createProps } from '../page/scene/props';
import { addRacersBridges, FALLS_BRIDGE, GATEWAY } from '../page/scene/racers-bridges';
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
import { addTunnel, CURTAIN, type Tunnel } from '../page/scene/rock-tunnel';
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
const racing = roadCarBoxes().map(({ road }) => road === RACE || road === SCENIC);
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
        const ends = CURTAIN + CAR.length / 2 + 0.02;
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
        const wide = roadCarBoxes()
            .filter((_, i) => racing[i])
            .filter(({ seat: [across, up, ahead], size: [w, h, l] }) => {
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
        }).filter((_, i) => racing[i]);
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
    it.each([
        ['the steel truss', TRUSS],
        ['the span over the queue', QUEUE_SPAN],
    ] as const)('stand %s on blocks of its own as high as its deck', (_, [from, to]) => {
        const pieces = createPieces();
        addRacersBridges(pieces);
        const blocks = sceneryOf(pieces.build(uniforms));
        for (const along of [from - 0.06, to + 0.06]) {
            const { at, side, half } = roadPoint(RACE, along);
            const tops = [-1, 0, 1].map((way) => {
                const spot = at.clone().addScaledVector(side, way * (half + 0.05));
                return firstHit(blocks, spot.setY(at.y - 0.03), DOWN, at.y)?.y ?? 0;
            });
            expect(Math.min(...tops)).toBeGreaterThan(at.y - 0.12);
        }
    });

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

    it('ends the bridge over the waterfall inside the rock on both sides', () => {
        const pieces = createPieces();
        addCadillacRange(pieces.group(0, 0));
        const rock = sceneryOf(pieces.build(uniforms));
        const { from, to, y, half } = FALLS_BRIDGE;
        const run = new Vector3(to[0] - from[0], 0, to[1] - from[1]).normalize();
        const side = new Vector3(-run.z, 0, run.x);
        const bare = [from, to].flatMap(([x, z], end) =>
            // The top of the parapet, the deck and the foot of the arch
            [y + 0.08, y, y - 0.05, y - FALLS_BRIDGE.drop].flatMap((up) =>
                [-half, half]
                    .map((out) => new Vector3(x, up, z).addScaledVector(side, out))
                    .filter((at) => {
                        const back = run.clone().multiplyScalar(end ? -1 : 1);
                        return !covers(rock, at, 'up', 3) || !firstHit(rock, at, back, 0.6);
                    }),
            ),
        );
        expect(bare.map(round)).toEqual([]);
    });

    it('shows neither end of the bridge over the waterfall to anybody in the gorge', () => {
        const pieces = createPieces();
        addCadillacRange(pieces.group(0, 0));
        const rock = sceneryOf(pieces.build(uniforms));
        const { from, to, y, half } = FALLS_BRIDGE;
        const run = new Vector3(to[0] - from[0], 0, to[1] - from[1]).normalize();
        const side = new Vector3(-run.z, 0, run.x);
        const eyes = [-7.1, -6.6, -6, -5.2].flatMap((x) =>
            [48.6, 49.3, 50, 50.5].flatMap((z) =>
                [0.4, 1, 1.6, 2.2].map((up) => new Vector3(x, up, z)),
            ),
        );
        const seen = [from, to].flatMap(([x, z]) =>
            [y + 0.08, y - 0.05, y - FALLS_BRIDGE.drop].flatMap((up) =>
                [-half, half].flatMap((out) => {
                    const at = new Vector3(x, up, z).addScaledVector(side, out);
                    const open = eyes.filter((eye) => {
                        const ahead = at.clone().sub(eye);
                        return !firstHit(rock, eye, ahead, ahead.length() - 0.01);
                    });
                    return open.map((eye) => `${round(at)} from ${round(eye)}`);
                }),
            ),
        );
        expect(seen).toEqual([]);
    });

    it('lets the waterfall drop below its bridge without touching it', () => {
        const { from, to, y, half } = FALLS_BRIDGE;
        const [a, b] = [new Vector3(from[0], 0, from[1]), new Vector3(to[0], 0, to[1])];
        const run = b.clone().sub(a);
        const falls = createPieces();
        addWaterfall(falls.group(0, 0));
        const water = sceneryOf(falls.build(uniforms));
        const wet = Array.from({ length: 41 }, (_, i) => i / 40).filter((share) => {
            const at = a.clone().addScaledVector(run, share);
            const arch = FALLS_BRIDGE.drop - 0.1;
            const low = y - 0.16 - arch * (2 * share - 1) ** 2;
            const [middle, tall] = [(low + y + 0.4) / 2, y + 0.4 - low];
            return strikes(water, at.setY(middle), run, new Vector3(half * 2, tall, 0.03));
        });
        expect(wet).toEqual([]);
        // It still falls most of the way from the deck to the pool
        const tops = [0, 0.1, 0.2, 0.3].map(
            (out) => firstHit(water, new Vector3(-7.62 + out, 3, 50.02), DOWN, 3)?.y ?? 0,
        );
        expect(Math.max(...tops)).toBeGreaterThan(y * 0.6);
    });
});

describe('the tunnels and arches of Ornament Valley', () => {
    it.each(Object.entries(TUNNELS))('closes rock over the road in the %s tunnel', (_, tunnel) => {
        const middle = tunnel.points[Math.floor(tunnel.points.length / 2)];
        if (!middle) throw new Error('An empty tunnel');
        const at = middle.at.clone().setY(middle.at.y + 0.2);
        expect(covers(models, at, 'up', 1.2)).toBe(true);
    });

    const CLOSED = Object.entries(TUNNELS as Readonly<Record<string, Tunnel>>).filter(
        ([, { closed }]) => closed,
    );
    it.each(CLOSED)('hides the cars that come and go at the end of the %s tunnel', (name) => {
        const road = name === 'cave' || name === 'exit' ? SCENIC : RACE;
        const start = name === 'cave' || name === 'out';
        const { at, side } = roadPoint(road, start ? 0 : road.length);
        const back = road.curve.getTangentAt(start ? 0 : 1).setY(0);
        back.normalize().multiplyScalar(start ? -1 : 1);
        const ways = [back, back.clone().negate(), side, side.clone().negate()];
        const seen = lanesOf(road).flatMap((aside) =>
            [-1, 1].flatMap((across) =>
                [-1, 0, 1].flatMap((ahead) =>
                    [0.03, 0.08, CAR.height].flatMap((up) => {
                        const spot = at
                            .clone()
                            .addScaledVector(side, aside + (across * CAR.width) / 2)
                            .addScaledVector(back, (ahead * CAR.length) / 2);
                        spot.y += up;
                        // Straight out, and towards somebody who looks down from above
                        const open = [...ways, ...ways.map((way) => way.clone().setY(0.6))]
                            .concat(new Vector3(0, 1, 0))
                            .filter((way) => !firstHit(models, spot, way, 1.6));
                        return open.map((way) => `${round(spot)} to ${round(way)}`);
                    }),
                ),
            ),
        );
        expect(seen).toEqual([]);
    });

    it.each(CLOSED)('lets nobody see out of the closed end of the %s tunnel', (_, tunnel) => {
        const points = tunnel.closed === 'first' ? tunnel.points : tunnel.points.toReversed();
        const [end, inside] = [points[0], points[2]];
        if (!end || !inside) throw new Error('A short tunnel');
        const back = end.at.clone().sub(inside.at).setY(0);
        const through = [-0.95, -0.7, -0.4, 0, 0.4, 0.7, 0.95].flatMap((aside) =>
            [0.02, 0.1, 0.2, 0.3].flatMap((up) => {
                const from = inside.at.clone().addScaledVector(inside.side, aside * inside.half);
                from.y += up;
                const stopped = firstHit(models, from, back, back.length() + 0.12);
                return stopped ? [] : [round(from)];
            }),
        );
        expect(through).toEqual([]);
    });

    it('is a thin arch of red rock over the way into Cars Land', () => {
        const [first, last] = [ENTRANCE_ARCH.points[0], ENTRANCE_ARCH.points.at(-1)];
        if (!first || !last) throw new Error('No arch');
        expect(first.at.distanceTo(last.at)).toBeLessThan(0.5);
        const pieces = createPieces();
        addTunnel(pieces.group(0, 0), ENTRANCE_ARCH);
        const colours = pieces.build(uniforms).geometry.getAttribute('color');
        const reds = Array.from({ length: colours.count }, (_, i) => colours.getX(i));
        const blues = Array.from({ length: colours.count }, (_, i) => colours.getZ(i));
        expect(Math.min(...reds)).toBeGreaterThan(0.15);
        expect(reds.every((red, i) => red > (blues[i] ?? 1) * 1.3)).toBe(true);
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

describe('the Cadillac Range, seen from the street', () => {
    it('sets every fin into the wall below it', () => {
        const pieces = createPieces();
        addRangeRock(pieces.group(0, 0));
        const rock = sceneryOf(pieces.build(uniforms));
        const hanging = crest(BACK_WALL, 0.07).flatMap(({ at, front }) => {
            const face = (y: number) => {
                const from = at.clone().addScaledVector(front, -1.2).setY(y);
                return firstHit(rock, from, front, 2)?.distanceTo(from) ?? 2;
            };
            const wall = face(0.8);
            return [1.25, 1.5, 1.8, at.y * 0.8]
                .filter((y) => face(y) < wall - 0.02)
                .map((y) => round(at.clone().setY(y)));
        });
        expect(hanging).toEqual([]);
    });
});

describe('the pool below the waterfall', () => {
    it('lies on one side of the winding road', () => {
        const pool = RESORT.water.find(({ outline }) => contains(ring(outline), -7.2, 50));
        if (!pool) throw new Error('No pool');
        const { x0, x1, z0, z1 } = extent(points(pool.outline));
        const strays = Array.from({ length: 900 }, (_, i) => {
            const x = x0 + ((x1 - x0) * ((i % 30) + 0.5)) / 30;
            return new Vector3(x, 0.03, z0 + ((z1 - z0) * (Math.floor(i / 30) + 0.5)) / 30);
        })
            .filter(({ x, z }) => contains(ring(pool.outline), x, z))
            .filter((at) => !covers(models, at, 'up', 3))
            .filter(({ x, z }) => x > -6.8 && z < 49.7);
        expect(strays.map(round)).toEqual([]);
    });
});
