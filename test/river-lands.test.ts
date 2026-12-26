import { Box3, Group, Raycaster, Vector2, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { BARREL_BRIDGE, SUSPENSION, trailDeck } from '../page/scene/river-bridges';
import { LODGE } from '../page/scene/bayou-country';
import { visibleTrack } from '../page/scene/big-thunder-track';
import { createBridges } from '../page/scene/bridges';
import { walkers } from '../page/scene/crowd';
import { trackHeight } from '../page/scene/embankment';
import { coveredGround, landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { contains, edgeDistance, extent, points, ring, segments } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { LEVELS } from '../page/scene/quality';
import { LONGEST_QUEUE, queueRing, queueSlots } from '../page/scene/queue-spots';
import { queueSpots, standingRoom } from '../page/scene/queue-spots';
import { raisedAt } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { bankFootprints, raisedSections } from '../page/scene/railroad-trestles';
import { boatOutlines, COLUMBIA, TWAIN } from '../page/scene/river-boats';
import { createRiverLands, riverFootprints } from '../page/scene/river-lands';
import { TIANA } from '../page/scene/tiana';
import type { Line } from '../page/scene/timber';
import { TREEHOUSE } from '../page/scene/tom-sawyer-island';
import { createZones } from '../page/scene/zones';
import { RESORT } from './map-fixture';
import { covers, firstHit, insideAny, sceneryOf } from './sweep';

const uniforms = createUniforms();
const land = createRiverLands(RESORT, uniforms);
const decks = createBridges(RESORT, uniforms);
const everything = new Group().add(land, decks);
everything.updateMatrixWorld(true);
const scenery = sceneryOf(land);

const hits = (at: Vector3, towards: Vector3, reach: number, model: Object3D = land) =>
    new Raycaster(at, towards.normalize(), 0, reach).intersectObject(model, true);
const topAt = (x: number, z: number, model: Object3D = everything) =>
    hits(new Vector3(x, 9, z), new Vector3(0, -1, 0), 9.5, model)[0]?.point.y ?? 0;
const wet = (x: number, z: number) =>
    RESORT.water.some(
        ({ outline, holes }) =>
            contains(ring(outline), x, z) && !holes.some((island) => contains(ring(island), x, z)),
    );
const here = (x: number, z: number) => x > -40 && x < -4.2 && z > -56 && z < -28.5;
const spread = (from: Vector2, to: Vector2, gap: number) => {
    const count = Math.max(1, Math.ceil(from.distanceTo(to) / gap));
    return Array.from({ length: count + 1 }, (_, i) => from.clone().lerp(to, i / count));
};
// The railroad runs on under the hill of Tiana's Bayou Adventure.
const inTunnel = (x: number, z: number) => x > -34 && x < -30 && z > -34.9 && z < -30.5;
const ahead = (turn: number) => new Vector3(Math.sin(turn), 0, Math.cos(turn));

describe('Frontierland, the river and Bayou Country', () => {
    it('stand on the ground', () => {
        const { min, max } = new Box3().setFromObject(land);
        expect(min.y).toBeGreaterThan(-0.2);
        expect(max.y).toBeGreaterThan(3.2);
        expect(max.y).toBeLessThan(4.6);
    });

    it('cost no more than one draw call and seventy thousand triangles', () => {
        const { geometry } = land;
        const corners = geometry.index?.count ?? geometry.getAttribute('position').count;
        expect(corners / 3).toBeLessThan(70_000);
        expect(Array.isArray(land.material)).toBe(false);
    });

    it('float the whole of every boat', () => {
        for (const [name, outline] of boatOutlines()) {
            const aground = segments(outline)
                .flatMap(([from, to]) => spread(from, to, 0.05))
                .filter(({ x, y }) => !wet(x, y));
            expect([name, aground]).toEqual([name, []]);
        }
    });

    it('point the Mark Twain south, with her wheel behind and her chimneys ahead', () => {
        expect(ahead(TWAIN.turn).z).toBeGreaterThan(0.95);
        const tallest = (z: number) =>
            Math.max(...[-0.2, -0.1, 0, 0.1, 0.2].map((side) => topAt(TWAIN.x + side, z)));
        const front = Math.max(...[0.5, 0.6, 0.7, 0.8, 0.9, 1].map((z) => tallest(TWAIN.z + z)));
        const back = Math.max(...[0.9, 1, 1.1, 1.2].map((z) => tallest(TWAIN.z - z)));
        expect(front).toBeGreaterThan(back + 0.4);
    });

    it('raise the Columbia’s masts well above her deck', () => {
        const { max } = new Box3().setFromObject(land);
        expect(max.y).toBeGreaterThan(topAt(COLUMBIA.x + 0.12, COLUMBIA.z));
        expect(topAt(COLUMBIA.x + 0.12, COLUMBIA.z)).toBeGreaterThan(0.15);
    });

    it('turn Tiana’s chute north, with nothing in front of it', () => {
        const front = ahead(TIANA.turn);
        expect(front.z).toBeLessThan(-0.8);
        const from = new Vector3(TIANA.x, 1.1, TIANA.z).addScaledVector(front, 4);
        const [first] = hits(from, front.clone().negate(), 6);
        const reached = 4 - (first?.distance ?? 6);
        expect(reached).toBeGreaterThan(0.5);
        expect(reached).toBeLessThan(1.9);
    });
});

// The bridges of the photo guide: a spot in the middle of each, and how high its deck may be.
const BRIDGES: readonly (readonly [string, number, number, number, number])[] = [
    ['B1 the gate bridge', -4.35, -33.3, 0.04, 0.12],
    ['B2 the station’s boardwalk', -10.85, -38.35, 0.04, 0.12],
    ['B3 the way out of the station', -10.4, -39.4, 0.04, 0.12],
    ['B4 a small bridge over the creek', -11.6, -40.7, 0.03, 0.6],
    ['B5 the catwalk', -14.6, -41.2, 0.04, 0.6],
    ['B6 the ledge on the west edge', -14.35, -42.6, 0.2, 0.45],
    ['B7 the loop over Bear Creek', -15.5, -45.1, 0.1, 0.7],
    ['B8 the raft dock', -23.45, -28.92, 0.04, 0.12],
    ['B9 the island’s raft dock', -21.57, -31.25, 0.04, 0.12],
    ['B10 the Big Thunder Trail’s bridge', -16.62, -45.85, 0.1, 0.2],
    ['B11 the canoe landing', -28.8, -38.25, 0.03, 0.2],
    ['B12 Tiana’s boardwalk', -28.3, -34.3, 0.03, 0.12],
    ['B13 the crossing by the harbor', -26.1, -34.9, 0.03, 0.12],
    ['B14 the Hungry Bear’s bridge', -31.9, -37.29, 0.1, 0.4],
    ['B16 the deck east of the lodge', -30.95, -38.95, 0.04, 0.12],
    ['B17 the small walk by Pooh', -35.2, -36.6, 0.03, 0.12],
    ['B21 the walk along the cove', -21.36, -34.7, 0.04, 0.1],
    ['B18 the Pooh Stix Bridge', -38.18, -36.17, 0.05, 0.2],
    ['B19 the suspension bridge', -20.65, -37.25, 0.1, 0.4],
    ['B20 the barrel bridge', -22.2, -38.5, 0.05, 0.12],
    ['B21 the cove’s plank walk', -20.4, -36.5, 0.03, 0.2],
    ['B23 a small island bridge', -21.8, -33.4, 0.03, 0.12],
    ['B24 the way up Castle Rock', -25.12, -39.4, 0.3, 0.7],
];

describe('the bridges', () => {
    it.each(BRIDGES)('include %s', (_, x, z, low, high) => {
        const tops = [
            [0, 0],
            [0.04, 0],
            [-0.04, 0],
            [0, 0.04],
            [0, -0.04],
        ].map(([dx = 0, dz = 0]) => topAt(x + dx, z + dz));
        expect(tops.some((top) => top > low && top < high)).toBe(true);
    });

    it('carry the railroad over every way and over the river, close under its rails', () => {
        const trestles = raisedSections(RESORT).filter(({ trestle }) => trestle);
        expect(trestles.map(({ trestle }) => trestle?.name).toSorted()).toHaveLength(6);
        for (const { trestle, line } of trestles) {
            const [x, y, z] = line[Math.floor(line.length / 2)] ?? [0, 0, 0];
            expect([trestle?.name, y > 0.2]).toEqual([trestle?.name, true]);
            const deck = Math.max(...[-0.03, 0, 0.03].map((dx) => topAt(x + dx, z + dx, land)));
            expect(Math.abs(deck - y)).toBeLessThan(0.06);
        }
    });

    it('leave head room under the trestles where paths go through', () => {
        const paths = RESORT.paths.flatMap(segments);
        const under = raisedSections(RESORT)
            .filter(({ trestle }) => trestle)
            .flatMap(({ line }) => line)
            .filter(([x, , z]) => paths.some((path) => edgeDistance(path, x, z) < 0.1));
        expect(under.length).toBeGreaterThan(2);
        const blocked = under.filter(
            ([x, , z]) => hits(new Vector3(x, 0.02, z), new Vector3(0, 1, 0), 0.2).length > 0,
        );
        expect(blocked).toEqual([]);
    });

    it('hang the suspension bridge from its high end, lowest in the middle', () => {
        const heights = SUSPENSION.map(([, y]) => y);
        expect(Math.min(...heights)).toBeLessThan((heights[0] ?? 0) - 0.05);
        expect(heights.at(-1)).toBeGreaterThan(heights[0] ?? 0);
    });

    it('hold up the treehouse’s landing, B22, over the way through', () => {
        const [x, z] = [TREEHOUSE.x - 0.22, TREEHOUSE.z + 0.02];
        const deck = hits(new Vector3(x, 0.6, z), new Vector3(0, -1, 0), 0.6)[0];
        expect(deck?.point.y).toBeGreaterThan(0.4);
        expect(hits(new Vector3(x, 0.02, z), new Vector3(0, 1, 0), 0.35)).toEqual([]);
    });

    it('roof the Hungry Bear’s upper walk, B15, over a deck with room below', () => {
        const [x, z] = [-33.24, -36.56];
        expect(topAt(x, z, land)).toBeGreaterThan(0.65);
        const deck = hits(new Vector3(x, 0.55, z), new Vector3(0, -1, 0), 0.6)[0];
        expect(deck?.point.y).toBeCloseTo(0.38, 1);
        expect(hits(new Vector3(x, 0.02, z), new Vector3(0, 1, 0), 0.28)).toEqual([]);
    });

    it('float the barrel bridge on the cove', () => {
        const middles = BARREL_BRIDGE.slice(1, -1);
        expect(middles.length).toBeGreaterThan(1);
        expect(middles.filter(([x, , z]) => !wet(x, z))).toEqual([]);
    });

    it('lift walkers over Bear Creek as high as the deck', () => {
        for (const [x, y, z] of trailDeck())
            expect(Math.abs(raisedAt(x, z) - y)).toBeLessThan(0.03);
    });
});

describe('what stands in these lands', () => {
    const solids = riverFootprints(RESORT).map(points);
    const banks = new Set(bankFootprints(RESORT).map((flat) => flat.join()));
    const alone = riverFootprints(RESORT)
        .filter((flat) => !banks.has(flat.join()))
        .map(points);

    it('keeps off the railroad', () => {
        const line = segments(RESORT.railroad)
            .flatMap(([from, to]) => spread(from, to, 0.1))
            .filter(({ x, y }) => here(x, y) && !inTunnel(x, y));
        expect(line.length).toBeGreaterThan(200);
        const covered = line.filter(({ x, y }) => alone.some((solid) => contains(solid, x, y)));
        expect(covered).toEqual([]);
        // What a train as tall as a locomotive would run into
        const struck = line.filter(({ x, y }) => {
            const rails = trackHeight(x, y);
            return covers(scenery, new Vector3(x, rails + 0.05, y), 'up', 0.3);
        });
        expect(struck).toEqual([]);
    });

    it('keeps off the middle of the paths', () => {
        const blocked = RESORT.paths
            .flatMap(segments)
            .flatMap(([from, to]) => spread(from, to, 0.05))
            .filter(({ x, y }) => here(x, y))
            .flatMap(({ x, y }) => {
                const solid = solids.find((outline) => contains(outline, x, y));
                return solid ? [solid] : [];
            });
        const often = [...new Set(blocked)]
            // Paths lead indoors at the Hungry Bear
            .filter((solid) => !contains(solid, LODGE.x, LODGE.z))
            .filter((solid) => blocked.filter((other) => other === solid).length > 8)
            .map(extent);
        expect(often).toEqual([]);
    });

    it('is not buried in the buildings beside it', () => {
        const built = insideAny(RESORT.buildings.map(({ outline }) => outline));
        const buried = alone.flatMap((outline) => {
            const { x0, x1, z0, z1 } = extent(outline);
            const spots = Array.from({ length: 400 }, (_, i) => [
                x0 + ((x1 - x0) * ((i % 20) + 0.5)) / 20,
                z0 + ((z1 - z0) * (Math.floor(i / 20) + 0.5)) / 20,
            ]).filter(([x = 0, z = 0]) => contains(outline, x, z));
            const inside = spots.filter(([x = 0, z = 0]) => built(x, z));
            return inside.length > spots.length * 0.08
                ? [[x0, z0, x1, z1, inside.length / spots.length].map((n) => +n.toFixed(2))]
                : [];
        });
        expect(buried).toEqual([]);
    });

    it('is solid wherever something as high as a person stands on dry land', () => {
        // Every small hut, booth and tree that a guest would otherwise walk through
        for (const [name, x, z] of [
            ['the ticket booth', -14.68, -36.56],
            ['the kiosk', -14.3, -36.8],
            ['the petrified tree', -14.74, -32.2],
            ['Westward Ho', -6.77, -34.47],
            ['the shooting gallery', -7.45, -35.16],
            ['a blockhouse', -6.2, -32.06],
            ['the tavern', -20.45, -32.62],
            ['the mill', -18.72, -32.95],
            ['the shack', -20.98, -38.36],
            ['Mike Fink’s cabin', -27.1, -48.76],
            ['a tipi', -20.42, -48.46],
        ] as const) {
            expect([name, topAt(x, z, land) > 0.2]).toEqual([name, true]);
            expect([name, solids.some((solid) => contains(solid, x, z))]).toEqual([name, true]);
        }
    });

    it('has no plant growing through it', () => {
        const covered = coveredGround(RESORT).map(points);
        const growing = plants(RESORT, createRandom(7)).filter(({ x, z }) =>
            covered.some((solid) => contains(solid, x, z)),
        );
        expect(growing).toEqual([]);
    });

    it('has no palms round it', () => {
        const palms = plants(RESORT, createRandom(7)).filter(
            ({ x, z, kind }) => kind === 'palm' && x < -14 && x > -28 && z > -48 && z < -34,
        );
        expect(palms).toEqual([]);
    });

    it('leaves the stray palms of other lands alone', () => {
        const { zoneAt } = createZones(RESORT);
        const grizzly = plants(RESORT, createRandom(7)).filter(
            ({ x, z, kind }) => kind === 'palm' && zoneAt(x, z) === 'grizzly',
        );
        expect(grizzly.length).toBeGreaterThan(0);
    });

    it('leaves room for every queue', () => {
        const covered = coveredGround(RESORT).map(points);
        const room = standingRoom(RESORT);
        const near = [...queueSpots(RESORT)].filter(([, [x, z]]) => here(x, z));
        expect(near.length).toBeGreaterThan(4);
        for (const [name, spot] of near) {
            const line = queueSlots(room(spot), spot).map((slot) => queueRing(slot));
            expect([name, line.length]).toEqual([name, LONGEST_QUEUE]);
            const inside = line.filter(([dx, dz]) =>
                covered.some((solid) => contains(solid, spot[0] + dx, spot[1] + dz)),
            );
            expect([name, inside]).toEqual([name, []]);
        }
    });
});

describe('guests in these lands', () => {
    const people = walkers(RESORT, createRandom(13), LEVELS.high.people);
    const strides = people
        .flatMap(({ from, to }) =>
            spread(new Vector2(from[0], from[1]), new Vector2(to[0], to[1]), 0.04),
        )
        .filter(({ x, y }) => here(x, y));

    it('walk round everything solid, all the way', () => {
        expect(strides.length).toBeGreaterThan(2000);
        const solids = landFootprints(RESORT).map(points);
        const inside = strides.filter(({ x, y }) => solids.some((solid) => contains(solid, x, y)));
        expect(inside).toEqual([]);
    });

    it('walk round the rocks of Castle Rock and Big Thunder', () => {
        const hills = RESORT.mesas.map(({ outline }) => ring(outline));
        const inside = strides.filter(({ x, y }) => hills.some((hill) => contains(hill, x, y)));
        expect(inside).toEqual([]);
    });

    it('have their feet on whatever deck they cross', () => {
        const lifted = strides.filter(({ x, y }) => raisedAt(x, y) > 0.01);
        expect(lifted.length).toBeGreaterThan(20);
        const off = lifted.filter(({ x, y }) => {
            const height = raisedAt(x, y);
            const from = new Vector3(x, height + 0.06, y);
            const deck = firstHit(scenery, from, new Vector3(0, -1, 0), 1)?.y ?? 0;
            return Math.abs(deck - height) > 0.05;
        });
        expect(off).toEqual([]);
    });
});

// Where two lines cross on the plan, and how far apart they are in height there.
function crossings(one: Line, two: Line): [x: number, z: number, gap: number][] {
    const legs = (line: Line) => line.slice(1).map((to, i) => [line[i] ?? to, to] as const);
    return legs(one).flatMap(([a, b]) =>
        legs(two).flatMap(([c, d]): [number, number, number][] => {
            const [rx, rz, qx, qz] = [b[0] - a[0], b[2] - a[2], d[0] - c[0], d[2] - c[2]];
            const turn = rx * qz - rz * qx;
            const t = ((c[0] - a[0]) * qz - (c[2] - a[2]) * qx) / turn;
            const u = ((c[0] - a[0]) * rz - (c[2] - a[2]) * rx) / turn;
            if (!(t > 0 && t < 1 && u > 0 && u < 1)) return [];
            const gap = Math.abs(a[1] + (b[1] - a[1]) * t - c[1] - (d[1] - c[1]) * u);
            return [[a[0] + rx * t, a[2] + rz * t, gap]];
        }),
    );
}

describe('Big Thunder’s track', () => {
    const tracks = visibleTrack();

    it('stays low, and above the ground', () => {
        const heights = tracks.flat().map(([, y]) => y);
        expect(Math.min(...heights)).toBeGreaterThan(0);
        expect(Math.max(...heights)).toBeLessThan(2);
    });

    it('rests on timber trestles, T7, wherever it is off the ground', () => {
        const legs = (x: number, z: number, y: number) =>
            Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).some((angle) => {
                const from = new Vector3(x, y * 0.3, z);
                const towards = new Vector3(Math.sin(angle), 0, Math.cos(angle));
                return firstHit(scenery, from, towards, 0.4) !== undefined;
            });
        const high = tracks.flat().filter(([, y]) => y > 0.3);
        expect(high.length).toBeGreaterThan(60);
        expect(high.filter(([x, y, z]) => !legs(x, z, y)).length).toBeLessThan(high.length * 0.05);
    });

    it('leaves room for a train wherever it crosses itself', () => {
        const gaps = tracks.flatMap((line, i) =>
            tracks.slice(i + 1).flatMap((other) => crossings(line, other)),
        );
        expect(gaps.length).toBeGreaterThan(4);
        const tight = gaps.filter(([, , gap]) => gap < 0.15);
        expect(tight).toEqual([]);
    });
});
