import {
    Box3,
    DoubleSide,
    Mesh,
    MeshBasicMaterial,
    Vector2,
    Vector3,
    type BufferGeometry,
    type Points,
    type ShaderMaterial,
} from 'three';
import { describe, expect, it } from 'vitest';

import type { Flat } from '../page/map/types';
import { createBridges } from '../page/scene/bridges';
import { buildingMesh, HEIGHT_SCALE } from '../page/scene/building-mesh';
import { RING } from '../page/scene/columns';
import { createCrowd, createCrowdMaterial } from '../page/scene/crowd';
import { clearWalks, standsAt, walkers, planCrowd } from '../page/scene/crowd-plan';
import { footings } from '../page/scene/footings';
import { DINER, PAVILIONS } from '../page/scene/garden-dining';
import { landFootprints } from '../page/scene/land-footprints';
import { coasterFootprints } from '../page/scene/incredicoaster';
import { createUniforms } from '../page/scene/materials';
import { contains, extent, points, segments } from '../page/scene/outline';
import { swingsRing } from '../page/scene/paradise-gardens';
import { pierCoasters, upright } from '../page/scene/pier-coaster';
import { midwayFootprints, ROWS } from '../page/scene/pier-midway';
import { createProps } from '../page/scene/props';
import { LEVELS } from '../page/scene/quality';
import { queueLines } from '../page/scene/queue-lines';
import { LONGEST_QUEUE, queueSpots } from '../page/scene/queue-spots';
import { toEdge } from '../page/scene/plain-walls';
import { createRandom } from '../page/scene/random';
import { createTracks } from '../page/scene/tracks';
import { rowFootprint } from '../page/scene/storefronts';
import { toGeometry } from '../page/scene/triangle-list';
import { createWaterfront, waterfrontFootprints } from '../page/scene/waterfront-lands';
import { RESORT } from './map-fixture';
import { plantedOnPage } from './page-planting';
import { covers, firstHit, insideAny, sceneryOf, strikes } from './sweep';
import { whirlTops } from '../page/scene/whirling-rides';

const uniforms = createUniforms();
const land = createWaterfront(RESORT, uniforms);
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const props = createProps(RESORT, uniforms);
const models = sceneryOf(land, props);
const drawn = [land, props, mapped, createBridges(RESORT, uniforms)];
const solid = sceneryOf(...drawn);
const scenery = sceneryOf(...drawn, createTracks(RESORT, uniforms).object);
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
const dining = (x: number, z: number) => x > -42 && x < -37 && z > 32 && z < 39.4;
const here = (x: number, z: number) => dining(x, z) || (x > -38 && x < -5.2 && z > 5.6 && z < 58);

describe('guests on the waterfront', () => {
    // The page's own crowd grows from the first of these
    it.each([13, 1, 2, 3, 4, 17])('walk through nothing that is drawn, in crowd %i', (seed) => {
        const people = walkers(RESORT, createRandom(seed), 3500).filter(({ from }) =>
            here(...from),
        );
        expect(people.length).toBeGreaterThan(400);
        const body = new Vector3(0.03, 0.2, 0.03);
        const caught = people.flatMap((walker) => {
            const { from, to } = walker;
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const count = Math.ceil(ahead.length() / 0.1);
            return Array.from({ length: count + 1 }, (_, i) => i / count).flatMap((share) => {
                const at = new Vector3(from[0], 0, from[1]).addScaledVector(ahead, share);
                // A deck's edge crosses the path of someone who steps on to it
                at.y = standsAt(walker, at.x, at.z) + 0.06 + body.y / 2;
                return strikes(scenery, at, ahead, body) ? [round(at)] : [];
            });
        });
        expect([...new Set(caught)]).toEqual([]);
    });

    it.each([...PAVILIONS.map(([x, z]) => [x, z] as const), [DINER.x, DINER.z] as const])(
        'find no way through the dining rooms at %f, %f',
        (x, z) => {
            const clear = clearWalks(RESORT);
            const open = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI).filter(
                (angle) => {
                    const [across, out] = [Math.cos(angle) * 0.15, Math.sin(angle) * 0.15];
                    return clear([x - across, z - out], [x + across, z + out]);
                },
            );
            expect(open).toEqual([]);
        },
    );

    it('neither stand in nor walk through the dining rooms, even in the largest crowd', () => {
        const { stops } = planCrowd(RESORT, 13, LEVELS.high.people);
        const legs = stops.flatMap((trip) =>
            trip.slice(1).flatMap(({ spot: to }, i) => {
                const from = trip[i]?.spot ?? to;
                return dining(...from) || dining(...to) ? [{ from, to }] : [];
            }),
        );
        expect(legs.length).toBeGreaterThan(30);
        const caught = legs.filter(({ from, to }) => {
            const start = new Vector3(from[0], 0.16, from[1]);
            const ahead = new Vector3(to[0], 0.16, to[1]).sub(start);
            if (ahead.length() < 0.01) return false;
            const size = new Vector3(0.03, 0.2, ahead.length());
            return strikes(models, start.addScaledVector(ahead, 0.5), ahead, size);
        });
        expect(caught).toEqual([]);
    });

    it("pass under Redwood Creek's log deck as well as over it", () => {
        const [x, z] = [-23.4, 25.06];
        const people = walkers(RESORT, createRandom(13), 20_000).flatMap((walker) => {
            const { from, to } = walker;
            const [start, end] = [new Vector2(...from), new Vector2(...to)];
            if (toEdge(x, z, [start, end]) > 0.2) return [];
            const along = end.clone().sub(start);
            const share = new Vector2(x, z).sub(start).dot(along) / along.lengthSq();
            const at = start.addScaledVector(along, Math.min(1, Math.max(0, share)));
            return [new Vector3(at.x, standsAt(walker, at.x, at.y), at.y)];
        });
        const below = people.filter(({ y }) => y === 0);
        expect(below.length).toBeGreaterThan(0);
        expect(below.every((at) => covers(models, at.setY(0.3), 'up', 0.2))).toBe(true);
        expect(people.some(({ y }) => y > 0.35)).toBe(true);
    });

    it('tell the shader who keeps to the ground', () => {
        const { object } = createCrowd(
            createCrowdMaterial(uniforms),
            planCrowd(RESORT, 13, LEVELS.high.people),
        );
        const { material } = object as Points<BufferGeometry, ShaderMaterial>;
        const stops: ArrayLike<number> = material.uniforms.trips?.value.image.data;
        const low = Array.from({ length: stops.length / 4 }, (_, i) => i * 4).filter(
            (i) => (stops[i + 3] ?? 0) > 1.5,
        );
        expect(low.length).toBeGreaterThan(0);
        const away = low.filter(
            (i) => Math.hypot((stops[i] ?? 0) + 23.4, (stops[i + 1] ?? 0) - 25.06) > 1,
        );
        expect(away).toEqual([]);
    });

    // Its two bridges take room from the lanes, which must still have a crowd
    it("fill the lanes of the Incredicoaster's queue", () => {
        const people = [13, 1, 2].flatMap((seed) => walkers(RESORT, createRandom(seed), 3500));
        const inLanes = people.filter(({ from, to }) => {
            const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
            return x > -15.55 && x < -14.35 && z > 48.95 && z < 50.4;
        });
        expect(inLanes.length).toBeGreaterThanOrEqual(19);
    });

    it('stand in line clear of every model', () => {
        const queues = queueLines(RESORT);
        const near = [...queueSpots(RESORT)].filter(([, [x, z]]) => here(x, z));
        expect(near.length).toBeGreaterThan(8);
        const body = new Vector3(0.03, 0.14, 0.03);
        for (const [name] of near) {
            const line = queues.get(name) ?? [];
            expect([name, line.length]).toEqual([name, LONGEST_QUEUE]);
            const caught = line
                .map(([x, z]) => new Vector3(x, 0.16, z))
                .filter((at) => strikes(models, at, new Vector3(0, 0, 1), body));
            expect([name, caught.map(round)]).toEqual([name, []]);
        }
    });

    // Queues that lead indoors or on to a ride's own platform, and the way through the rotunda
    const DOORS = [
        [-13.1, 6.1, 0.5],
        [-30.05, 34.4, 0.4],
        [-18.65, 32.36, 0.2],
    ] as const;
    it('find a way through on every path', () => {
        const blocked = insideAny(waterfrontFootprints(RESORT));
        const shut = RESORT.paths.flatMap(segments).flatMap(([from, to]) => {
            const way = to.clone().sub(from);
            const side = way.clone().normalize();
            return [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((share) => {
                const at = from.clone().addScaledVector(way, share);
                if (!here(at.x, at.y)) return [];
                if (DOORS.some(([x, z, r]) => Math.hypot(at.x - x, at.y - z) < r)) return [];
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
] as const)('plants on the waterfront, on %s', (_, phone) => {
    const grown = plantedOnPage(RESORT, phone, here);
    // Shrubs are wider than they are tall, and may lean on what they grow beside
    const trees = grown.filter(({ scale, name }) => name === 'palm' || scale.y > scale.x);
    const shapes = trees.map((plant) => {
        plant.geometry.computeBoundingBox();
        const box = (plant.geometry.boundingBox ?? new Box3()).clone();
        const palm = plant.name === 'palm';
        // Only the fronds of a palm spread, and the middle of any other crown
        if (palm) box.min.y = 1.05;
        const size = box.getSize(new Vector3()).multiply(plant.scale);
        const at = box.getCenter(new Vector3()).multiply(plant.scale).add(plant.position);
        return { palm, at, size: size.multiplyScalar(palm ? 0.8 : 0.6) };
    });

    it('grow nowhere inside a model', () => {
        const inside = insideAny(landFootprints(RESORT));
        expect(grown.length).toBeGreaterThan(200);
        expect(grown.filter(({ position: { x, z } }) => inside(x, z))).toEqual([]);
    });

    it('keep their crowns off the trains', () => {
        const leaves = sceneryOf(...grown);
        const { pier, sky } = pierCoasters(RESORT);
        const brushed = [pier, sky].flatMap((curve) => {
            const count = Math.ceil(curve.getLength() / 0.1);
            return Array.from({ length: count }, (__, i) => {
                const [at, ahead] = [curve.getPointAt(i / count), curve.getTangentAt(i / count)];
                return { at: at.addScaledVector(upright(at, ahead), 0.1), ahead };
            }).filter(({ at, ahead }) => strikes(leaves, at, ahead, new Vector3(0.14, 0.14, 0.28)));
        });
        expect(brushed.map(({ at }) => round(at))).toEqual([]);
    });

    it('keep their crowns out of the models', () => {
        expect(shapes.filter(({ palm }) => palm).length).toBeGreaterThan(15);
        const inModels = shapes.filter(({ at, size }) =>
            strikes(models, at, new Vector3(0, 0, 1), size),
        );
        expect(inModels.map(({ at }) => round(at))).toEqual([]);
    });
});

describe('the markers of the rides on the waterfront', () => {
    const feet = footings(RESORT, [land, props, mapped]);
    const whirling = whirlTops();
    const rides = RESORT.rides.filter(({ x, z }) => here(x, z));

    it('stand low, with nothing rising through their rings', () => {
        expect(rides.length).toBeGreaterThan(8);
        const wrong = rides.flatMap(({ id, x, z }) => {
            const foot = feet.get(id) ?? 0;
            // What stands right under the marker holds it up, but nothing else lifts it far
            const still = firstHit(solid, new Vector3(x, 20, z), new Vector3(0, -1, 0), 20)?.y ?? 0;
            const own = Math.max(still, whirling.get(id) ?? 0);
            const hidden = Array.from({ length: 32 }, (_, i) => (i / 32) * Math.PI * 2).filter(
                (angle) =>
                    covers(
                        scenery,
                        new Vector3(
                            x + Math.cos(angle) * RING,
                            foot + 0.12,
                            z + Math.sin(angle) * RING,
                        ),
                        'up',
                        5,
                    ),
            );
            return foot > Math.max(own + 0.1, 1.5) || hidden.length > 8
                ? [[+x.toFixed(1), +z.toFixed(1), +foot.toFixed(2), +own.toFixed(2), hidden.length]]
                : [];
        });
        expect(wrong).toEqual([]);
    });
});

describe('the models of the waterfront', () => {
    it('cost one draw call and no more than seventy-two thousand triangles', () => {
        expect((land.geometry.index?.count ?? Infinity) / 3).toBeLessThan(72_000);
        expect(Array.isArray(land.material)).toBe(false);
    });

    it('are not sunk into the plain buildings beside them', () => {
        const plain = RESORT.buildings.filter(({ style }) => style !== 'drawn');
        const roofs = plain.map(({ outline, height }) => ({
            inside: insideAny([outline]),
            top: height * HEIGHT_SCALE,
        }));
        const samples = (outline: Flat) => {
            const { x0, x1, z0, z1 } = extent(points(outline));
            return Array.from({ length: 64 }, (_, i): [number, number] => [
                x0 + ((x1 - x0) * ((i % 8) + 0.5)) / 8,
                z0 + ((z1 - z0) * (Math.floor(i / 8) + 0.5)) / 8,
            ]).filter(([x, z]) => contains(points(outline), x, z));
        };
        // The coaster's frame crosses its show buildings, and the swings' rail runs under an awning
        const rooted = new Set(
            [...coasterFootprints(RESORT), ...swingsRing()].map((outline) => outline.join()),
        );
        const alone = waterfrontFootprints(RESORT).filter((outline) => !rooted.has(outline.join()));
        const sunk = alone.flatMap((outline) => {
            const spots = samples(outline);
            const under = spots.filter(([x, z]) => roofs.some(({ inside }) => inside(x, z)));
            const share = under.length / Math.max(1, spots.length);
            const { x0, x1, z0, z1 } = extent(points(outline));
            return share > 0.35 ? [[x0, z0, x1, z1, share].map((n) => +n.toFixed(2))] : [];
        });
        expect(sunk).toEqual([]);
    });

    it('have no plain building poking through them', () => {
        const inside = insideAny(
            ROWS.map((row) => rowFootprint({ ...row, side: 'left', depth: 0.12 })),
        );
        const poking = RESORT.buildings.flatMap(({ outline }) =>
            segments([...outline, ...outline.slice(0, 2)]).flatMap(([a, b]) =>
                Array.from({ length: 12 }, (_, i) => a.clone().lerp(b, i / 12))
                    .filter(({ x, y }) => inside(x, y))
                    .map(({ x, y }) => [+x.toFixed(2), +y.toFixed(2)]),
            ),
        );
        expect(poking).toEqual([]);
        const swallowed = RESORT.buildings.filter(({ outline }) =>
            midwayFootprints().some((model) =>
                points(outline).every(({ x, y }) => contains(points(model), x, y)),
            ),
        );
        expect(swallowed).toEqual([]);
    });
});
