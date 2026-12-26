import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { buildingMesh, HEIGHT_SCALE } from '../page/scene/building-mesh';
import { onCarsLand } from '../page/scene/cars-ground';
import { carsFootprints, createCarsLand } from '../page/scene/cars-land';
import { RING } from '../page/scene/columns';
import { standsAt, walkers, type Walker } from '../page/scene/crowd';
import { footings } from '../page/scene/footings';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { contains, extent, points, segments } from '../page/scene/outline';
import { createProps } from '../page/scene/props';
import {
    LONGEST_QUEUE,
    queueRing,
    queueSlots,
    queueSpots,
    standingRoom,
} from '../page/scene/queue-spots';
import { CAR, RACE, ROAD_CARS, roadPoints, SCENIC } from '../page/scene/racers-road';
import { createRandom } from '../page/scene/random';
import { createTracks } from '../page/scene/tracks';
import { toGeometry } from '../page/scene/triangle-list';
import { createWaterfront } from '../page/scene/waterfront-lands';
import { RESORT } from './map-fixture';
import { plantedOnPage } from './page-planting';
import { covers, firstHit, insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const land = createCarsLand(uniforms);
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const props = createProps(RESORT, uniforms);
const models = sceneryOf(land, props);
const drawn = [land, props, mapped, createBridges(RESORT, uniforms)];
const solid = sceneryOf(...drawn);
const scenery = sceneryOf(
    ...drawn,
    createWaterfront(RESORT, uniforms),
    createTracks(RESORT, uniforms).object,
);
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
const FORWARD = new Vector3(0, 0, 1);

const ROUTE = { from: [-3.9, 30.6], to: [4.6, 40.9] } as const;

const crowds = new Map<number, readonly Walker[]>();
const crowdOf = (seed: number): readonly Walker[] => {
    const people = crowds.get(seed) ?? walkers(RESORT, createRandom(seed), 3500);
    crowds.set(seed, people);
    return people;
};

describe('guests in Cars Land', () => {
    // The page's own crowd grows from the first of these
    it.each([13, 1, 2, 3, 4, 17])('walk through nothing that is drawn, in crowd %i', (seed) => {
        const people = crowdOf(seed).filter(({ from }) => onCarsLand(...from));
        expect(people.length).toBeGreaterThan(150);
        const body = new Vector3(0.03, 0.2, 0.03);
        const caught = people.flatMap((walker) => {
            const { from, to } = walker;
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const count = Math.ceil(ahead.length() / 0.1);
            return Array.from({ length: count + 1 }, (_, i) => i / count).flatMap((share) => {
                const at = new Vector3(from[0], 0, from[1]).addScaledVector(ahead, share);
                at.y = standsAt(walker, at.x, at.z) + 0.06 + body.y / 2;
                return strikes(scenery, at, ahead, body) ? [round(at)] : [];
            });
        });
        expect([...new Set(caught)]).toEqual([]);
    });

    it('fill Route 66, and the walk below the race road', () => {
        const people = walkers(RESORT, createRandom(21), 4000).map(({ from }) => from);
        const run = new Vector3(ROUTE.to[0] - ROUTE.from[0], 0, ROUTE.to[1] - ROUTE.from[1]);
        const street = people.filter(([x, z]) => {
            const [dx, dz] = [x - ROUTE.from[0], z - ROUTE.from[1]];
            const along = (dx * run.x + dz * run.z) / run.length();
            const aside = (dx * run.z - dz * run.x) / run.length();
            return along > 0 && along < run.length() && Math.abs(aside) < 0.6;
        });
        expect(street.length).toBeGreaterThan(20);
        const queue = people.filter(([x, z]) => x > 1.5 && x < 3.5 && z > 45 && z < 48.6);
        expect(queue.length).toBeGreaterThan(1);
    });

    // As many as the map's own paths had here before the models narrowed them
    it.each([
        ["Cozy Cone's forecourt", 1, 5, 33, 36.5, 48],
        ["the lanes round Mater's turntables", -3.5, 1, 27.5, 31, 38],
    ] as const)('fill %s', (_, west, east, north, south, least) => {
        const people = [13, 1, 2, 3, 4, 17].flatMap(crowdOf).filter(({ from, to }) => {
            const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
            return x > west && x < east && z > north && z < south;
        });
        expect(people.length).toBeGreaterThanOrEqual(least);
    });

    it('stand in line clear of every model', () => {
        const room = standingRoom(RESORT);
        const near = [...queueSpots(RESORT)].filter(([, [x, z]]) => onCarsLand(x, z));
        expect(near.length).toBeGreaterThan(2);
        const body = new Vector3(0.03, 0.14, 0.03);
        for (const [name, spot] of near) {
            const line = queueSlots(room(spot), spot).map((slot) => queueRing(slot));
            expect([name, line.length]).toEqual([name, LONGEST_QUEUE]);
            const caught = line
                .map(([dx, dz]) => new Vector3(spot[0] + dx, 0.16, spot[1] + dz))
                .filter((at) => strikes(models, at, FORWARD, body));
            expect([name, caught.map(round)]).toEqual([name, []]);
            const ride = RESORT.rides.find(({ id }) => id === name);
            const away = Math.hypot((ride?.x ?? 0) - spot[0], (ride?.z ?? 0) - spot[1]);
            expect([name, away < 3.2]).toEqual([name, true]);
        }
    });

    it('find a way through on every path', () => {
        const blocked = insideAny(carsFootprints(RESORT));
        const shut = RESORT.paths.flatMap(segments).flatMap(([from, to]) => {
            const way = to.clone().sub(from);
            const side = way.clone().normalize();
            return [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((share) => {
                const at = from.clone().addScaledVector(way, share);
                if (!onCarsLand(at.x, at.y)) return [];
                const open = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].some(
                    (aside) => !blocked(at.x - side.y * aside, at.y + side.x * aside),
                );
                return open ? [] : [[+at.x.toFixed(2), +at.y.toFixed(2)]];
            });
        });
        expect(shut).toEqual([]);
    });
});

describe.each([
    ['a large screen', false],
    ['a phone', true],
] as const)('plants in Cars Land, on %s', (_, phone) => {
    const grown = plantedOnPage(RESORT, phone, onCarsLand);
    // Shrubs are wider than they are tall, and may lean on what they grow beside
    const trees = grown.filter(({ scale, name }) => name === 'palm' || scale.y > scale.x);

    it('grow nowhere inside a model', () => {
        const inside = insideAny(landFootprints(RESORT));
        expect(grown.length).toBeGreaterThan(120);
        expect(grown.filter(({ position: { x, z } }) => inside(x, z))).toEqual([]);
    });

    it('keep their crowns off the cars and out of the models', () => {
        const shapes = trees.map((plant) => {
            plant.geometry.computeBoundingBox();
            const box = (plant.geometry.boundingBox ?? new Box3()).clone();
            const palm = plant.name === 'palm';
            // Only the fronds of a palm spread, and the middle of any other crown
            if (palm) box.min.y = 1.05;
            const size = box.getSize(new Vector3()).multiply(plant.scale);
            const at = box.getCenter(new Vector3()).multiply(plant.scale).add(plant.position);
            return { at, size: size.multiplyScalar(palm ? 0.8 : 0.6) };
        });
        expect(shapes.length).toBeGreaterThan(40);
        const inModels = shapes.filter(({ at, size }) => strikes(models, at, FORWARD, size));
        expect(inModels.map(({ at }) => round(at))).toEqual([]);
        const leaves = sceneryOf(...grown);
        const brushed = [RACE, SCENIC].flatMap((road) => {
            const lanes = new Set(ROAD_CARS.filter((c) => c.road === road).map((c) => c.aside));
            return roadPoints(road, 0.15).flatMap(({ at, side, along }) =>
                [...lanes]
                    .map((aside) => at.clone().addScaledVector(side, aside))
                    .filter((spot) => {
                        const ahead = road.curve
                            .getTangentAt(Math.min(1, along / road.length))
                            .setY(0);
                        const size = new Vector3(CAR.width, CAR.height, CAR.length);
                        return strikes(leaves, spot.setY(spot.y + 0.1), ahead, size);
                    }),
            );
        });
        expect(brushed.map(round)).toEqual([]);
    });
});

describe('the markers of the rides in Cars Land', () => {
    const feet = footings(RESORT, [land, props, mapped]);
    const rides = RESORT.rides.filter(({ x, z }) => onCarsLand(x, z));

    it('stand low, with nothing rising through their rings', () => {
        expect(rides.length).toBeGreaterThan(2);
        const wrong = rides.flatMap(({ id, x, z }) => {
            const foot = feet.get(id) ?? 0;
            const own = firstHit(solid, new Vector3(x, 20, z), new Vector3(0, -1, 0), 20)?.y ?? 0;
            const hidden = Array.from({ length: 32 }, (_, i) => (i / 32) * Math.PI * 2).filter(
                (angle) =>
                    covers(
                        solid,
                        new Vector3(
                            x + Math.cos(angle) * RING,
                            foot + 0.12,
                            z + Math.sin(angle) * RING,
                        ),
                        'up',
                        5,
                    ),
            );
            return Math.abs(foot - own) > 0.1 || foot > 0.1 || hidden.length > 8
                ? [[+x.toFixed(1), +z.toFixed(1), +foot.toFixed(2), +own.toFixed(2), hidden.length]]
                : [];
        });
        expect(wrong).toEqual([]);
    });
});

describe('the models of Cars Land', () => {
    it('cost one draw call and no more than forty-five thousand triangles', () => {
        expect((land.geometry.index?.count ?? Infinity) / 3).toBeLessThan(45_000);
        expect(Array.isArray(land.material)).toBe(false);
    });

    it('have no plain building poking through them, and are sunk into none', () => {
        const near = RESORT.buildings.filter(({ outline }) =>
            points(outline).some(({ x, y }) => onCarsLand(x, y)),
        );
        expect(near.length).toBeGreaterThan(10);
        const roofs = near.map(({ outline, height }) => ({
            inside: insideAny([outline]),
            top: height * HEIGHT_SCALE,
            box: extent(points(outline)),
        }));
        const footprints = insideAny(carsFootprints(RESORT));
        const poking = near.flatMap(({ outline }) =>
            segments([...outline, ...outline.slice(0, 2)]).flatMap(([a, b]) =>
                Array.from({ length: 12 }, (_, i) => a.clone().lerp(b, i / 12))
                    .filter(({ x, y }) => footprints(x, y))
                    .map(({ x, y }) => [+x.toFixed(2), +y.toFixed(2)]),
            ),
        );
        // The rock leans on the halls behind it, and one cone backs on to its kitchen
        const leaning = ([x = 0, z = 0]: readonly number[]) =>
            z > 50.6 || x < -8.1 || Math.hypot(x - 4, z - 34) < 0.25;
        expect(poking.filter((at) => !leaning(at))).toEqual([]);
        const sunk = carsFootprints(RESORT).filter((outline) => {
            const corners = points(outline);
            const { x0, x1, z0, z1 } = extent(corners);
            const middle = [(x0 + x1) / 2, (z0 + z1) / 2] as const;
            return (
                contains(corners, ...middle) &&
                middle[1] < 50.6 &&
                roofs.some(({ inside }) => inside(...middle))
            );
        });
        expect(sunk).toEqual([]);
    });
});
