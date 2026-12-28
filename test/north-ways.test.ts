import { DoubleSide, Mesh, MeshBasicMaterial, Vector3, type CatmullRomCurve3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Flat } from '../page/map/types';
import {
    ARCHED_WALK,
    COVERED_LINK,
    DRUMS,
    longRoofOutline,
} from '../page/scene/black-spire-outpost';
import { rockTop } from '../page/scene/surveyed-rock';
import { blackSpireRockFootprints, PINNACLES } from '../page/scene/black-spire-rocks';
import { createBridges } from '../page/scene/bridges';
import { buildingMesh, HEIGHT_SCALE } from '../page/scene/building-mesh';
import { RING } from '../page/scene/columns';
import { clearWalks, walkers } from '../page/scene/crowd-plan';
import { GALLERY } from '../page/scene/falcon-berth';
import { dockFootprints } from '../page/scene/docking-bay';
import { footings } from '../page/scene/footings';
import { gadgetCurve, isGadgetLoop } from '../page/scene/gadget-coaster';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { createNorthLands, northFootprints } from '../page/scene/north-lands';
import { circle, contains, extent, points, ring, segments } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createProps } from '../page/scene/props';
import {
    DEPOT_PLATFORM,
    PARK_BRIDGE,
    YARD_BRIDGE,
    raisedAt,
    type RaisedWay,
} from '../page/scene/raised-ways';
import { queueLines } from '../page/scene/queue-lines';
import { LONGEST_QUEUE, queueSpots } from '../page/scene/queue-spots';
import { createRandom } from '../page/scene/random';
import { railroadCurve } from '../page/scene/railroad-line';
import { coasterPosts } from '../page/scene/tracks';
import { MOUND, SPAN } from '../page/scene/toontown-railway';
import { toGeometry } from '../page/scene/triangle-list';
import { GATE } from '../page/scene/village-gate';
import { RESORT } from './map-fixture';
import { covers, firstHit, sceneryOf, strikes } from './sweep';

const land = createNorthLands(RESORT, createUniforms());
const props = createProps(RESORT, createUniforms());
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const models = sceneryOf(land);
const scenery = sceneryOf(land, props, mapped, createBridges(RESORT, createUniforms()));
const round = ({ x, z }: Vector3) => [+x.toFixed(2), +z.toFixed(2)];

const stopsAlong = (curve: CatmullRomCurve3, gap: number) => {
    const count = Math.ceil(curve.getLength() / gap);
    return Array.from({ length: count }, (_, i) => ({
        at: curve.getPointAt(i / count),
        ahead: curve.getTangentAt(i / count),
    }));
};
const railroad = stopsAlong(railroadCurve(RESORT.railroad), 0.12).filter(
    ({ at: { x, z } }) => z < -60 && x > -9.4 && x < 18,
);
const inMound = ({ x }: Vector3) => x > MOUND.west && x < MOUND.east;
const byMouth = ({ x }: Vector3) => [MOUND.west, MOUND.east].some((end) => Math.abs(x - end) < 0.4);

describe("the railroad at Mickey's Toontown", () => {
    it('has room for the whole of its train', () => {
        const size = new Vector3(0.31, 0.322, 0.632);
        expect(railroad.length).toBeGreaterThan(150);
        const struck = railroad.filter(
            ({ at, ahead }) =>
                !byMouth(at) &&
                strikes(scenery, at.clone().add(new Vector3(0, 0.2, 0)), ahead, size),
        );
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });

    it('rests on something wherever it is raised', () => {
        const raised = railroad.filter(({ at }) => at.y > 0.16);
        expect(raised.length).toBeGreaterThan(100);
        const floating = raised.filter(({ at }) => !covers(models, at, 'down', 0.16));
        expect(floating.map(({ at }) => round(at))).toEqual([]);
    });

    it('is out of sight under the hill', () => {
        const within = railroad.filter(({ at }) => inMound(at) && !byMouth(at));
        expect(within.length).toBeGreaterThan(20);
        const shown = within.filter(({ at }) => !covers(models, at, 'up', 1.2));
        expect(shown.map(({ at }) => round(at))).toEqual([]);
    });
});

describe('the bridges guests pass under', () => {
    const guest = new Vector3(0.08, 0.24, 0.08);
    const crossing = (from: readonly [number, number], to: readonly [number, number]) => {
        const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
        return Array.from({ length: 41 }, (_, i) => ({
            at: new Vector3(from[0], 0.15, from[1]).addScaledVector(ahead, i / 40),
            ahead,
        }));
    };
    const out = [Math.sin(GATE.turn) * 0.6, Math.cos(GATE.turn) * 0.6] as const;
    it.each([
        ["the way in to Mickey's Toontown", [6.7, -62.4], [6.4, -64], 0.41],
        [
            'the gate of Black Spire Outpost',
            [GATE.x - out[0], GATE.z - out[1]],
            [GATE.x + out[0], GATE.z + out[1]],
            0.3,
        ],
    ] as const)('leaves headroom at %s', (_, from, to, height) => {
        const walk = crossing(from, to);
        expect(walk.some(({ at }) => covers(models, at, 'up', 1.5))).toBe(true);
        expect(walk.filter(({ at, ahead }) => strikes(scenery, at, ahead, guest))).toEqual([]);
        expect(walk.some(({ at }) => covers(models, at, 'up', height - 0.15))).toBe(false);
    });

    it('spans the whole path at the way in to Toontown', () => {
        expect(SPAN.east - SPAN.west).toBeGreaterThan(1.3);
    });
});

describe('the raised walks of Toontown', () => {
    const paths = [...RESORT.paths.flatMap(segments)];
    const plazas = RESORT.plazas.map(ring);
    const reach = (x: number, z: number) =>
        plazas.some((plaza) => contains(plaza, x, z))
            ? 0
            : Math.min(
                  ...paths.map(([a, b]) => {
                      const way = b.clone().sub(a);
                      const along = ((x - a.x) * way.x + (z - a.y) * way.y) / way.lengthSq();
                      const at = a.clone().addScaledVector(way, Math.min(1, Math.max(0, along)));
                      return Math.hypot(at.x - x, at.y - z);
                  }),
              );
    const ways: readonly (readonly [string, RaisedWay])[] = [
        ["the depot's platform", DEPOT_PLATFORM],
        ["the footbridge in Goofy's yard", YARD_BRIDGE],
        ['the footbridge by the park', PARK_BRIDGE],
    ];
    it.each(ways)('joins %s to a path at both ends', (_, { line }) => {
        const ends = [line[0], line.at(-1)].map((end) => (end ? reach(...end) : Infinity));
        expect(Math.max(...ends)).toBeLessThan(0.35);
    });

    it.each(ways)('has a deck under the feet of everyone on %s', (_, { line, rise }) => {
        const steps = line.slice(1).flatMap((to, i) => {
            const from = line[i] ?? to;
            return Array.from({ length: 12 }, (__, k) => {
                const share = (k + 0.5) / 12;
                const [x, z] = [0, 1].map(
                    (a) => (from[a] ?? 0) * (1 - share) + (to[a] ?? 0) * share,
                );
                return new Vector3(x, raisedAt(x ?? 0, z ?? 0), z);
            });
        });
        expect(Math.max(...steps.map(({ y }) => y))).toBeCloseTo(rise, 1);
        const adrift = steps.filter(
            (at) => !covers(models, at.clone().setY(at.y + 0.05), 'down', 0.1),
        );
        expect(adrift.map(round)).toEqual([]);
    });
});

describe('guests on the raised walks of Toontown', () => {
    it.each([
        ["the depot's platform", DEPOT_PLATFORM],
        ["the footbridge in Goofy's yard", YARD_BRIDGE],
        ['the footbridge by the park', PARK_BRIDGE],
    ] as const)('may walk side by side all along %s', (_, { line, width }) => {
        const clear = clearWalks(RESORT);
        const lanes = line.slice(1).map((to, i) => {
            const from = line[i] ?? to;
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            const side = new Vector3(ahead.z, 0, -ahead.x).normalize();
            return Array.from({ length: 21 }, (__, k) => (k / 20 - 0.5) * (width - 0.12)).filter(
                (out) => {
                    const [x, z] = [side.x * out, side.z * out];
                    return clear([from[0] + x, from[1] + z], [to[0] + x, to[1] + z]);
                },
            ).length;
        });
        expect(Math.min(...lanes)).toBeGreaterThan(14);
    });

    const body = new Vector3(0.03, 0.22, 0.03);
    it.each([
        ["the depot's platform", DEPOT_PLATFORM],
        ["the footbridge in Goofy's yard", YARD_BRIDGE],
        ['the footbridge by the park', PARK_BRIDGE],
    ] as const)('have nothing between feet and head on %s', (_, { line, width }) => {
        const caught = line.slice(1).flatMap((to, i) => {
            const from = line[i] ?? to;
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            const side = new Vector3(ahead.z, 0, -ahead.x).normalize();
            const count = Math.ceil(ahead.length() / 0.05);
            return Array.from({ length: count + 1 }, (__, k) => k / count).flatMap((share) =>
                [-1, 0, 1].flatMap((step) => {
                    const at = new Vector3(from[0], 0, from[1])
                        .addScaledVector(ahead, share)
                        .addScaledVector(side, (step * (width - 0.12)) / 2);
                    at.y = raisedAt(at.x, at.z) + 0.05 + body.y / 2;
                    return strikes(scenery, at, ahead, body) ? [round(at)] : [];
                }),
            );
        });
        expect(caught).toEqual([]);
    });
});

describe('the raised walks of Black Spire Outpost', () => {
    // Inside a drum or a rock, measured against the walls and not the walk's own planks
    const within = ({ x, y, z }: Vector3) =>
        DRUMS.some(({ at, radius, tall }) => {
            const wall = radius * (1 - (0.06 * y) / tall);
            return y < tall && Math.hypot(x - at[0], z - at[1]) < wall * Math.cos(Math.PI / 20);
        }) || rockTop(x, z) > y;
    const guest = new Vector3(0.08, 0.24, 0.08);
    it.each([
        ['the covered link between two domes', COVERED_LINK, 0.5],
        ['the arched walk by the dark dome', ARCHED_WALK, 0.5],
        ['the gallery beside the Falcon', GALLERY, 0],
    ] as const)('hold up %s, with room beneath', (_, { line, deck, width }, wide) => {
        const [from, to] = [line[0], line.at(-1) ?? line[0]];
        // A little off the middle, where the gallery has a leg
        const at = (axis: 0 | 1) => from[axis] * 0.35 + to[axis] * 0.65;
        const middle = new Vector3(at(0), 0.15, at(1));
        const across = new Vector3(to[1] - from[1], 0, from[0] - to[0]).normalize();
        expect(covers(models, middle.clone().setY(deck + 0.05), 'down', 0.15)).toBe(true);
        const under = [-1, -0.5, 0, 0.5, 1].map((step) =>
            middle.clone().addScaledVector(across, step * wide),
        );
        expect(under.filter((at) => strikes(scenery, at, across, guest)).map(round)).toEqual([]);
        // Each corner of the deck is inside what it leads to, so no gap shows
        const loose = [from, to].flatMap(([x, z]) =>
            [-1, 1].flatMap((side) => {
                const corner = new Vector3(x, deck, z).addScaledVector(across, (side * width) / 2);
                return within(corner) ? [] : [round(corner)];
            }),
        );
        expect(loose).toEqual([]);
    });
});

describe('the gadget coaster', () => {
    const line = RESORT.coasters.find(isGadgetLoop);
    if (!line) throw new Error('Not on the map');
    const ride = stopsAlong(gadgetCurve(line), 0.05);

    it('stays low', () => {
        expect(Math.max(...ride.map(({ at }) => at.y))).toBeLessThan(0.9);
        expect(Math.min(...ride.map(({ at }) => at.y))).toBeGreaterThan(0.08);
    });

    it('clears itself where it crosses', () => {
        const near = ride.flatMap((a, i) =>
            ride.slice(i + 1).filter((b, j) => {
                const apart = Math.min(j + 1, ride.length - j - 1) * 0.05;
                const flat = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z);
                return apart > 0.6 && flat < 0.1 && Math.abs(a.at.y - b.at.y) < 0.2;
            }),
        );
        expect(near.map(({ at }) => round(at))).toEqual([]);
    });

    it('runs clear of everything round it', () => {
        const size = new Vector3(0.11, 0.1, 0.22);
        const struck = ride.filter(({ at, ahead }) =>
            strikes(scenery, at.clone().add(new Vector3(0, 0.09, 0)), ahead, size),
        );
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });
});

describe('what holds up the gadget coaster', () => {
    const line = RESORT.coasters.find(isGadgetLoop);
    if (!line) throw new Error('Not on the map');
    const ride = stopsAlong(gadgetCurve(line), 0.04);
    const posts = coasterPosts(RESORT).filter(([x, z]) => x > -7 && x < -0.5 && z > -71 && z < -65);

    it('has a post every so often', () => {
        expect(posts.length).toBeGreaterThan(10);
    });

    it('never stands in the way of its train', () => {
        const hit = posts.filter(([x, z, top]) =>
            ride.some(
                ({ at, ahead }) =>
                    at.y < top - 0.1 &&
                    Math.abs((x - at.x) * ahead.z - (z - at.z) * ahead.x) < 0.08 &&
                    Math.hypot(x - at.x, z - at.z) < 0.14,
            ),
        );
        expect(hit).toEqual([]);
    });
});

describe('the markers of the rides in the northern lands', () => {
    const feet = footings(RESORT, [land, props, mapped]);
    const rides = RESORT.rides.filter(({ x, z }) => (x < -15 ? z < -51 : z < -60 && x < 11));

    it('stand low enough to belong to their rides', () => {
        expect(rides.length).toBe(5);
        const high = rides
            .map(({ id }) => [id, feet.get(id) ?? 0])
            .filter(([, y]) => Number(y) > 1.6);
        expect(high).toEqual([]);
    });

    it('have nothing rising through their rings', () => {
        const buried = rides.flatMap(({ id, x, z }) => {
            const foot = (feet.get(id) ?? 0) + 0.12;
            const hidden = Array.from({ length: 32 }, (_, i) => (i / 32) * Math.PI * 2).filter(
                (angle) => {
                    const at = new Vector3(
                        x + Math.cos(angle) * RING,
                        foot,
                        z + Math.sin(angle) * RING,
                    );
                    return covers(scenery, at, 'up', 5);
                },
            );
            return hidden.length > 8 ? [[id, hidden.length]] : [];
        });
        expect(buried).toEqual([]);
    });
});

describe('guests and plants in the northern lands', () => {
    const here = (x: number, z: number) => (x < -9 ? z < -51 : z < -60.5 && x < 11.5);
    const solids = northFootprints(RESORT).map(ring);
    const inside = (x: number, z: number) => solids.some((solid) => contains(solid, x, z));

    it('keep whole walks out of solid things', () => {
        const people = walkers(RESORT, createRandom(11), 5000).filter(({ from }) => here(...from));
        expect(people.length).toBeGreaterThan(200);
        const caught = people.filter(({ from, to }) =>
            Array.from({ length: 21 }, (_, i) => i / 20).some((share) =>
                inside(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share),
            ),
        );
        expect(caught).toEqual([]);
    });

    it('never walk through anything drawn, whether or not it has a footprint', () => {
        const people = walkers(RESORT, createRandom(17), 5000).filter(({ from }) => here(...from));
        const body = new Vector3(0.03, 0.14, 0.03);
        const caught = people.flatMap(({ from, to }) => {
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const count = Math.ceil(ahead.length() / 0.1);
            return Array.from({ length: count + 1 }, (_, i) => i / count).flatMap((share) => {
                const at = new Vector3(from[0], 0, from[1]).addScaledVector(ahead, share);
                // The handrails of a bridge cut its corners closer than guests do
                const byBridge = [-0.12, 0, 0.12].some(
                    (step) =>
                        raisedAt(at.x + step, at.z) > 0.01 || raisedAt(at.x, at.z + step) > 0.01,
                );
                if (byBridge) return [];
                at.y = 0.16;
                return strikes(models, at, ahead, body) ? [round(at).join()] : [];
            });
        });
        expect([...new Set(caught)]).toEqual([]);
    });

    it('stand in line clear of every model', () => {
        const queues = queueLines(RESORT);
        const near = [...queueSpots(RESORT)].filter(([, [x, z]]) => here(x, z));
        expect(near.length).toBe(5);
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

    it('grow nothing inside a model', () => {
        const grown = plants(RESORT, createRandom(5)).filter(({ x, z }) => here(x, z));
        expect(grown.length).toBeGreaterThan(200);
        expect(grown.filter(({ x, z }) => inside(x, z))).toEqual([]);
    });

    const crowns = plants(RESORT, createRandom(5))
        .filter(({ x, z, kind }) => here(x, z) && (kind === 'round' || kind === 'conifer'))
        .map(({ kind, x, z, size }) => {
            const [wide, middle] = kind === 'round' ? [0.55, 0.775] : [0.2, 0.7];
            return { reach: wide * size, at: new Vector3(x, middle * size, z) };
        });

    it('keep the crowns of trees off the trains', () => {
        const gadget = RESORT.coasters.filter(isGadgetLoop).map(gadgetCurve);
        const trains = [
            ...railroad.filter(({ at }) => !inMound(at)).map(({ at }) => ({ at, half: 0.15 })),
            ...gadget.flatMap((curve) =>
                stopsAlong(curve, 0.1).map(({ at }) => ({ at, half: 0.06 })),
            ),
        ];
        const brushed = crowns.filter(({ at, reach }) =>
            trains.some(({ at: { x, y, z }, half }) => {
                const aside = Math.max(0, Math.hypot(at.x - x, at.z - z) - half);
                const above = Math.max(0, Math.abs(at.y - y - 0.15) - 0.1);
                return Math.hypot(aside, above) < reach;
            }),
        );
        expect(brushed.map(({ at }) => round(at))).toEqual([]);
    });

    it('keep the crowns of trees out of the models', () => {
        const inModels = crowns.filter(({ at, reach }) => {
            const body = new Vector3(1.3, 1.3, 1.3).multiplyScalar(reach);
            return strikes(models, at, new Vector3(0, 0, 1), body);
        });
        expect(inModels.map(({ at }) => round(at))).toEqual([]);
    });

    // Paths that lead indoors, into Donald's boat, Goofy's house and the dark dome of Black Spire Outpost
    const DOORS = [
        [-0.9, -67.5, 0.5],
        [0.8, -67.2, 0.2],
        [-23.2, -58.8, 1.15],
        // Through the rock east of the Millennium Falcon
        [-16.7, -66.2, 0.65],
    ] as const;
    it('leaves a way through on every path', () => {
        const blocks = landFootprints(RESORT).map(ring);
        const shut = RESORT.paths.flatMap(segments).flatMap(([from, to]) => {
            const way = to.clone().sub(from);
            const side = way.clone().normalize();
            return [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((share) => {
                const at = from.clone().addScaledVector(way, share);
                if (!here(at.x, at.y)) return [];
                if (DOORS.some(([x, z, r]) => Math.hypot(at.x - x, at.y - z) < r)) return [];
                const open = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].some((aside) => {
                    const [x, z] = [at.x - side.y * aside, at.y + side.x * aside];
                    return !blocks.some((block) => contains(block, x, z));
                });
                return open ? [] : [[+at.x.toFixed(2), +at.y.toFixed(2)]];
            });
        });
        expect(shut).toEqual([]);
    });
});

describe('the models of the northern lands', () => {
    it('cost one draw call and no more than eighty thousand triangles', () => {
        const { index } = land.geometry;
        expect((index?.count ?? Infinity) / 3).toBeLessThan(80_000);
        expect(Array.isArray(land.material)).toBe(false);
    });

    const blocks = RESORT.buildings.map(({ outline, holes = [], height }) => ({
        walls: ring(outline),
        courts: holes.map(ring),
        box: extent(ring(outline)),
        top: height * HEIGHT_SCALE,
    }));
    const roofAt = (x: number, z: number) =>
        blocks
            .filter(
                ({ walls, courts, box: { x0, x1, z0, z1 } }) =>
                    x > x0 &&
                    x < x1 &&
                    z > z0 &&
                    z < z1 &&
                    contains(walls, x, z) &&
                    !courts.some((court) => contains(court, x, z)),
            )
            .reduce((highest, { top }) => Math.max(highest, top), 0);
    const samples = (outline: Flat) => {
        const { x0, x1, z0, z1 } = extent(points(outline));
        return Array.from({ length: 144 }, (_, i): [number, number] => [
            x0 + ((x1 - x0) * ((i % 12) + 0.5)) / 12,
            z0 + ((z1 - z0) * (Math.floor(i / 12) + 0.5)) / 12,
        ]).filter(([x, z]) => contains(points(outline), x, z));
    };
    // The crags, domes and docking bay grow out of the blocks they stand in
    const grown = [
        ...blackSpireRockFootprints(),
        ...DRUMS.map(({ at: [x, z] }) => circle(x, z, 0.1)),
        ...dockFootprints(),
        longRoofOutline().flat(),
    ];

    it('are not sunk into the plain buildings beside them', () => {
        const rooted = new Set(grown.map((outline) => outline.join()));
        const isDrum = (outline: Flat) =>
            DRUMS.some(({ at: [x, z] }) => {
                const { x0, x1, z0, z1 } = extent(points(outline));
                return Math.hypot((x0 + x1) / 2 - x, (z0 + z1) / 2 - z) < 0.01;
            });
        const sunk = northFootprints(RESORT)
            .filter((outline) => !rooted.has(outline.join()) && !isDrum(outline))
            .flatMap((outline) => {
                const spots = samples(outline);
                const share =
                    spots.filter(([x, z]) => roofAt(x, z) > 0).length / Math.max(1, spots.length);
                const { x0, x1, z0, z1 } = extent(points(outline));
                return share > 0.08 ? [[x0, z0, x1, z1, share].map((n) => +n.toFixed(2))] : [];
            });
        expect(sunk).toEqual([]);
    });

    it('rise above the roofs that they grow out of', () => {
        const strips = new Set(blackSpireRockFootprints().map((outline) => outline.join()));
        const down = new Vector3(0, -1, 0);
        // Parts of the cliffs lean against a wall
        const lost = grown
            .filter((outline) => !strips.has(outline.join()))
            .filter((outline) => {
                const spots = samples(outline);
                const roof = Math.max(...spots.map(([x, z]) => roofAt(x, z)));
                const tops = spots.map(
                    ([x, z]) => firstHit(models, new Vector3(x, 6, z), down, 6)?.y ?? 0,
                );
                return roof > 0 && Math.max(...tops) < roof + 0.1;
            });
        expect(lost).toEqual([]);
    });

    it('raise every spire of Black Spire Outpost above the rock round it', () => {
        const down = new Vector3(0, -1, 0);
        const sunk = PINNACLES.filter(({ at: [x, z] }) => {
            const tip = firstHit(models, new Vector3(x, 6, z), down, 6)?.y ?? 0;
            return tip < Math.max(rockTop(x, z), roofAt(x, z)) + 0.1;
        });
        expect(sunk.map(({ at }) => at)).toEqual([]);
    });
});
