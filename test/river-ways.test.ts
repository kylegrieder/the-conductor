import {
    DoubleSide,
    Mesh,
    MeshBasicMaterial,
    Vector2,
    Vector3,
    type CatmullRomCurve3,
} from 'three';
import { describe, expect, it } from 'vitest';

import { thunderCurve, tunnelEnds, visibleTrack } from '../page/scene/big-thunder-track';
import { buildingMesh } from '../page/scene/building-mesh';
import { createUniforms } from '../page/scene/materials';
import { contains, edgeDistance, ring, segments } from '../page/scene/outline';
import { createRandom } from '../page/scene/random';
import { railroadCurve } from '../page/scene/railroad-line';
import { inTunnel, MOUTHS } from '../page/scene/railroad-tunnel';
import { bankFootprints, raisedSections } from '../page/scene/railroad-trestles';
import {
    BARREL_BRIDGE,
    BOARDWALKS,
    COVE_WALK,
    DOCKS,
    GATE_BRIDGE,
    POOH_STIX,
    LANDINGS,
    SUSPENSION,
    trailDeck,
} from '../page/scene/river-bridges';
import { createRiverLands } from '../page/scene/river-lands';
import { raisedAt } from '../page/scene/raised-ways';
import { spaced, type Point } from '../page/scene/timber';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';
import { covers, sceneryOf, strikes } from './sweep';

const land = createRiverLands(RESORT, createUniforms());
land.updateMatrixWorld(true);
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
mapped.updateMatrixWorld(true);
const scenery = sceneryOf(land, mapped);
const models = sceneryOf(land);
const here = (x: number, z: number) => x > -40 && x < -4.2 && z > -56 && z < -27.5;
const round = ({ x, z }: Vector3) => [+x.toFixed(2), +z.toFixed(2)];

interface Stop {
    readonly at: Vector3;
    readonly ahead: Vector3;
}
function stopsAlong(curve: CatmullRomCurve3, gap: number): readonly Stop[] {
    const count = Math.ceil(curve.getLength() / gap);
    return Array.from({ length: count }, (_, i) => ({
        at: curve.getPointAt(i / count),
        ahead: curve.getTangentAt(i / count),
    }));
}

const above = (at: Vector3) => covers(scenery, at, 'up', 9);
// The train is half its own length past a mouth before all of it is inside.
const inside = ({ x, z }: Vector3) =>
    inTunnel(x, z) || MOUTHS.some((mouth) => Math.hypot(mouth.x - x, mouth.z - z) < 0.34);

const railroad = stopsAlong(railroadCurve(RESORT.railroad), 0.12).filter(({ at }) =>
    here(at.x, at.z),
);

describe('the railroad round the Rivers of America', () => {
    it('has room for the whole width and height of its train', () => {
        const [size, lift] = [new Vector3(0.31, 0.322, 0.632), 0.2];
        expect(railroad.length).toBeGreaterThan(300);
        const struck = railroad.filter(({ at, ahead }) => {
            if (inside(at)) return false;
            const middle = at.clone().add(new Vector3(0, lift, 0));
            return strikes(scenery, middle, ahead, size);
        });
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });

    it('is out of sight all the way through its tunnel', () => {
        const within = railroad.filter(({ at }) => inTunnel(at.x, at.z));
        expect(within.length).toBeGreaterThan(20);
        const shown = within.filter(({ at, ahead }) => {
            const across = new Vector3(ahead.z, 0, -ahead.x).normalize().multiplyScalar(0.15);
            return [-1, 0, 1].some((side) => {
                const roof = at.clone().addScaledVector(across, side);
                return !above(roof.setY(at.y + 0.36));
            });
        });
        expect(shown.map(({ at }) => round(at))).toEqual([]);
    });

    it('rests on a bank, a trestle or the hill wherever it is raised', () => {
        const raised = railroad.filter(({ at }) => at.y > 0.16);
        expect(raised.length).toBeGreaterThan(250);
        const floating = raised.filter(
            ({ at }) => !inside(at) && !covers(models, at, 'down', 0.16),
        );
        expect(floating.map(({ at }) => round(at))).toEqual([]);
    });

    it('never lays a bank across a path, or a bank that guests can walk through', () => {
        const banks = raisedSections(RESORT).filter(({ trestle }) => !trestle);
        const footprints = bankFootprints(RESORT).map(ring);
        expect(banks.length).toBeGreaterThan(4);
        const open = banks.filter(({ line }) => {
            const [a, b] = [line[0], line[1]];
            if (!a || !b) return true;
            const [x, z] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
            return !footprints.some((bank) => contains(bank, x, z));
        });
        expect(open).toEqual([]);
        const crossed = RESORT.paths
            .flatMap(segments)
            .flatMap(([from, to]) =>
                [0, 0.25, 0.5, 0.75, 1].map((share) => from.clone().lerp(to, share)),
            )
            .filter(({ x, y }) => footprints.some((bank) => contains(bank, x, y)));
        expect(crossed).toEqual([]);
    });

    it('leaves room for guests on every path that passes under it', () => {
        const nearRails = (x: number, z: number) =>
            railroad.some(({ at }) => at.y > 0.4 && Math.hypot(at.x - x, at.z - z) < 0.45);
        const strides = RESORT.paths.flatMap(segments).flatMap(([from, to]) => {
            const ahead = new Vector3(to.x - from.x, 0, to.y - from.y);
            const count = Math.ceil(from.distanceTo(to) / 0.05);
            return Array.from({ length: count + 1 }, (_, i) => from.clone().lerp(to, i / count))
                .filter(({ x, y }) => here(x, y) && nearRails(x, y))
                .map(({ x, y }) => ({ at: new Vector3(x, 0.15, y), ahead }));
        });
        expect(strides.length).toBeGreaterThan(60);
        const guest = new Vector3(0.08, 0.18, 0.08);
        const blocked = strides.filter(({ at, ahead }) => strikes(scenery, at, ahead, guest));
        expect(blocked.map(({ at }) => round(at))).toEqual([]);
    });
});

const SIDING_RUNS = 4;

describe('the mine train', () => {
    const track = visibleTrack().map((line) => line.map((point) => new Vector3(...point)));
    const ride = stopsAlong(thunderCurve(), 0.03);
    const gapTo = (at: Vector3) =>
        Math.min(
            ...track.flatMap((line) =>
                line.slice(1).map((to, i) => {
                    const from = line[i] ?? to;
                    const way = to.clone().sub(from);
                    const share = at.clone().sub(from).dot(way) / way.lengthSq();
                    const nearest = from
                        .clone()
                        .addScaledVector(way, Math.min(1, Math.max(0, share)));
                    return nearest.distanceTo(at);
                }),
            ),
        );
    const seen = ride.filter(({ at }) => gapTo(at) < 0.03);

    it('keeps to its rails', () => {
        // The last ones are the siding, which only the parked train uses
        const runs = track.slice(0, -SIDING_RUNS);
        expect(seen.length).toBeGreaterThan(ride.length * 0.6);
        const strayed = runs
            .flat()
            .filter((rail) => Math.min(...ride.map(({ at }) => at.distanceTo(rail))) > 0.05);
        expect(strayed.map(round)).toEqual([]);
    });

    const byMouth = ({ x, z }: Vector3, reach = 0.2) =>
        tunnelEnds().some(([mx, mz]) => Math.hypot(mx - x, mz - z) < reach);

    it('has room for the whole of itself wherever it can be seen', () => {
        // Its wheels may touch the rails
        const [car, engine] = [new Vector3(0.13, 0.13, 0.255), new Vector3(0.1, 0.13, 0.32)];
        const struck = seen.filter(
            ({ at, ahead }) =>
                !byMouth(at) &&
                [car, engine].some((size) =>
                    strikes(scenery, at.clone().add(new Vector3(0, 0.1175, 0)), ahead, size),
                ),
        );
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });

    it('is under rock, a roof or the ground wherever it has no track to show', () => {
        const hidden = ride.filter(({ at }) => gapTo(at) > 0.13 && !byMouth(at, 0.34));
        expect(hidden.length).toBeGreaterThan(40);
        const shown = hidden.filter(
            ({ at }) => at.y > -0.155 && !above(at.clone().setY(at.y + 0.155)),
        );
        expect(shown.map(({ at }) => round(at))).toEqual([]);
    });
});

describe('both ends of every bridge', () => {
    const paths = RESORT.paths.flatMap(segments);
    const plazas = RESORT.plazas.map(ring);
    const wayTo = (x: number, z: number) =>
        plazas.some((plaza) => contains(plaza, x, z))
            ? 0
            : Math.min(...paths.map((path) => edgeDistance(path, x, z)));
    const wet = (x: number, z: number) =>
        RESORT.water.some(
            ({ outline, holes }) =>
                contains(ring(outline), x, z) &&
                !holes.some((island) => contains(ring(island), x, z)),
        );
    const endsOf = (line: readonly (readonly [number, number, number])[]) =>
        [line[0], line.at(-1)].flatMap((end) => (end ? [new Vector2(end[0], end[2])] : []));

    it.each([
        // The two short paths between this bridge and the gate are too small for the map
        ['B1 the gate bridge', GATE_BRIDGE.line, 0.8],
        ['B3 the station’s way out', BOARDWALKS[0]?.line ?? [], 0.3],
        ['B10 the trail bridge', trailDeck(), 0.3],
        ['B18 Pooh Stix', POOH_STIX, 0.3],
        [
            'B19 the suspension bridge’s steps',
            LANDINGS.map(({ to }): Point => [to[0], 0, to[1]]),
            0.12,
        ],
        ['B20 the barrel bridge', BARREL_BRIDGE, 0.3],
        ['B21 the cove’s plank walk', COVE_WALK.line, 0.3],
    ])('joins a path: %s', (_, line, reach) => {
        const ends = endsOf(line);
        expect(ends).toHaveLength(2);
        const cut = ends.filter(({ x, y }) => wet(x, y) || wayTo(x, y) > reach);
        expect(cut.map(({ x, y }) => [x, y, wayTo(x, y)])).toEqual([]);
    });

    it.each(DOCKS.map((dock) => [dock.name, dock.line] as const))(
        'joins the shore and a path: %s',
        (_, line) => {
            const [shore] = endsOf(line);
            expect(shore && [wet(shore.x, shore.y), wayTo(shore.x, shore.y) < 0.3]).toEqual([
                false,
                true,
            ]);
        },
    );

    it.each([
        // A boat lies against the outer end
        ...DOCKS.map(({ name, line }) => [name, spaced(line, 0.05).slice(0, -5)] as const),
        ...BOARDWALKS.map(({ name, line }) => [name, line] as const),
        ['the suspension bridge', SUSPENSION] as const,
        ['the barrel bridge', BARREL_BRIDGE] as const,
        ['the gate bridge', GATE_BRIDGE.line] as const,
        ['the Pooh Stix Bridge', POOH_STIX] as const,
        ['the trail bridge', trailDeck()] as const,
    ])('has nothing standing in the way: %s', (_, line) => {
        const guest = new Vector3(0.08, 0.16, 0.08);
        const blocked = spaced(line, 0.05).filter(([x, y, z]) =>
            strikes(scenery, new Vector3(x, y + 0.11, z), new Vector3(0, 0, 1), guest),
        );
        expect(blocked).toEqual([]);
    });

    // The footbridges that the map itself outlines
    it.each([
        ['B12 Tiana’s boardwalk', -28.3, -34.3],
        ['B13 the crossing by the harbor', -26.1, -34.9],
        ['B16 the deck east of the lodge', -30.95, -38.95],
        ['B17 the small walk by Pooh', -35.2, -36.6],
        ['B23 a small island bridge', -21.8, -33.4],
    ])('has a path going over it: %s', (_, x, z) => {
        const bridge = RESORT.bridges.map(({ outline }) => ring(outline));
        const over = bridge.find((outline) => contains(outline, x, z));
        expect(over).toBeDefined();
        const crossing = over && [...over, new Vector2(x, z)].map((at) => wayTo(at.x, at.y));
        expect(Math.min(...(crossing ?? [9]))).toBeLessThan(0.35);
    });

    it('meets the suspension bridge’s landings at the height of its deck', () => {
        for (const [i, end] of [SUSPENSION[0], SUSPENSION.at(-1)].entries()) {
            const landing = LANDINGS[i];
            if (!end || !landing) throw new Error('no landing');
            expect(Math.abs(landing.high - end[1])).toBeLessThan(0.02);
            const gap = Math.hypot(landing.from[0] - end[0], landing.from[1] - end[2]);
            expect(gap).toBeLessThan(0.24);
        }
    });

    it('lifts guests over the Pooh Stix Bridge as high as its deck', () => {
        for (const [x, y, z] of POOH_STIX) {
            expect(Math.abs(raisedAt(x, z) - y)).toBeLessThan(0.03);
        }
    });
});
