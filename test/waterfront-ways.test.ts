import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { dryLand } from '../page/scene/dry-land';
import { LIFT } from '../page/scene/grizzly-rapids';
import { ROOF_POSTS } from '../page/scene/grizzly-river';
import { heldAt, TUBES, tubeSpan } from '../page/scene/incredicoaster';
import { createUniforms } from '../page/scene/materials';
import { contains, ring, segments } from '../page/scene/outline';
import { inLoop, LOOP, pierCoasters, upright } from '../page/scene/pier-coaster';
import { createProps } from '../page/scene/props';
import { raisedAt, type RaisedWay } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { toGeometry } from '../page/scene/triangle-list';
import {
    BOARDWALK,
    COVERED_BRIDGE,
    LAGOON_WALK,
    LOG_DECK,
    MOUNTAIN_ROAD,
    PIER_BRIDGE,
    QUAY_WALK,
    RIVER_EXIT,
    ROPE_BRIDGES,
    SCENIC_ROUTE,
    SINGLES_BRIDGE,
    STATION_BRIDGE,
    TORII_BRIDGE,
    VIEWPOINT,
    WHARF,
} from '../page/scene/waterfront-ways';
import { pairsAcross } from '../page/scene/raised-deck';
import { createWaterfront } from '../page/scene/waterfront-lands';
import { RESORT } from './map-fixture';
import { bigCrowd } from './big-crowd';
import { covers, firstHit, sceneryOf, strikes } from './sweep';

const land = createWaterfront(RESORT, createUniforms());
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const models = sceneryOf(land);
const scenery = sceneryOf(
    land,
    mapped,
    createProps(RESORT, createUniforms()),
    createBridges(RESORT, createUniforms()),
);
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();

const WAYS: readonly (readonly [string, RaisedWay])[] = [
    ['the curved boardwalk by the Incredicoaster', BOARDWALK],
    ['the bridge to Pixar Pier', PIER_BRIDGE],
    ["the bridge over the Incredicoaster's track", STATION_BRIDGE],
    ['the planked walk round Paradise Bay', LAGOON_WALK],
    ['the bridge to San Fransokyo Square', TORII_BRIDGE],
    ["San Fransokyo's wharf", WHARF],
    ['Mountain Road', MOUNTAIN_ROAD],
    ['the Grizzly Peak viewpoint', VIEWPOINT],
    ['the way out of Grizzly River Run', RIVER_EXIT],
    ['the Scenic Route', SCENIC_ROUTE],
    ['the first rope bridge', ROPE_BRIDGES[0] ?? BOARDWALK],
    ['the second rope bridge', ROPE_BRIDGES[1] ?? BOARDWALK],
    ['the third rope bridge', ROPE_BRIDGES[2] ?? BOARDWALK],
    ["the bridge into the Incredicoaster's queue", SINGLES_BRIDGE],
    ["the covered bridge in the Incredicoaster's queue", COVERED_BRIDGE],
    ['the walk along the quay', QUAY_WALK],
    ['the log deck of the Redwood Creek Challenge Trail', LOG_DECK],
];

interface Step {
    readonly at: Vector3;
    readonly ahead: Vector3;
}
// Steps along a walk on its middle and on both sides of it, as far out as guests go.
function stepsOn({ line, width }: RaisedWay, gap: number, sides: readonly number[]): Step[] {
    return line.slice(1).flatMap((to, i) => {
        const from = line[i] ?? to;
        const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
        const side = new Vector3(ahead.z, 0, -ahead.x).normalize();
        const count = Math.ceil(ahead.length() / gap);
        const reach = Math.min(width - 0.12, 0.74) / 2;
        return Array.from({ length: count }, (_, k) => (k + 0.5) / count).flatMap((share) =>
            sides.map((step) => {
                const at = new Vector3(from[0], 0, from[1])
                    .addScaledVector(ahead, share)
                    .addScaledVector(side, step * reach);
                return { at: at.setY(raisedAt(at.x, at.z)), ahead };
            }),
        );
    });
}

describe('the raised walks of the waterfront', () => {
    const paths = RESORT.paths.flatMap(segments);
    const plazas = RESORT.plazas.map(ring);
    const reach = (x: number, z: number, own: RaisedWay) => {
        if (plazas.some((plaza) => contains(plaza, x, z))) return 0;
        const others = WAYS.filter(([, way]) => way !== own).flatMap(([, { line }]) =>
            segments(line.flat()),
        );
        return Math.min(
            ...[...paths, ...others].map(([a, b]) => {
                const way = b.clone().sub(a);
                const along = ((x - a.x) * way.x + (z - a.y) * way.y) / way.lengthSq();
                const at = a.clone().addScaledVector(way, Math.min(1, Math.max(0, along)));
                return Math.hypot(at.x - x, at.y - z);
            }),
        );
    };

    it.each(WAYS)('joins %s to a path at both ends', (_, way) => {
        const ends = [way.line[0], way.line.at(-1)].map((end) =>
            end ? reach(...end, way) : Infinity,
        );
        expect(Math.max(...ends)).toBeLessThan(0.35);
    });

    it.each(WAYS)(
        'begins and ends %s on dry ground, or at the height of what it meets',
        (_, way) => {
            const dry = dryLand({ ...RESORT, bridges: [] });
            const [first, last] = [way.line[0], way.line.at(-1)];
            if (!first || !last) throw new Error('No ends');
            expect(dry(...first)).toBe(true);
            const high = raisedAt(...last);
            const joins = WAYS.filter(([, other]) => other !== way).some(([, { line, width }]) =>
                segments(line.flat()).some(([a, b]) => {
                    const side = b.clone().sub(a);
                    const along =
                        ((last[0] - a.x) * side.x + (last[1] - a.y) * side.y) / side.lengthSq();
                    const at = a.clone().addScaledVector(side, Math.min(1, Math.max(0, along)));
                    return Math.hypot(at.x - last[0], at.y - last[1]) < width / 2;
                }),
            );
            expect(high < 0.03 ? dry(...last) : joins || way === VIEWPOINT).toBe(true);
        },
    );

    it.each(WAYS)('has a deck under the feet of everyone on %s', (_, way) => {
        const steps = stepsOn(way, 0.12, [-0.9, 0, 0.9]);
        expect(Math.max(...steps.map(({ at }) => at.y))).toBeCloseTo(way.rise, 1);
        const adrift = steps.filter(({ at }) => {
            if (at.y < 0.02) return false;
            const deck = firstHit(models, at.clone().setY(at.y + 0.08), new Vector3(0, -1, 0), 1);
            return Math.abs((deck?.y ?? 0) - at.y) > 0.05;
        });
        expect(adrift.map(({ at }) => round(at))).toEqual([]);
    });

    it.each(WAYS)('has nothing between feet and head on %s', (_, way) => {
        const body = new Vector3(0.03, 0.22, 0.03);
        const caught = stepsOn(way, 0.08, [-1, 0, 1]).filter(({ at, ahead }) =>
            strikes(scenery, at.clone().setY(at.y + 0.05 + body.y / 2), ahead, body),
        );
        expect(caught.map(({ at }) => round(at))).toEqual([]);
    });

    it.each(WAYS)('has a rail or a post along both sides of %s', (_, way) => {
        const half = way.width / 2;
        const bare = [1, -1].map((side) => {
            const steps = stepsOn(way, 0.1, [0]);
            const open = steps.filter(({ at, ahead }) => {
                const out = new Vector3(ahead.z, 0, -ahead.x).normalize().multiplyScalar(side);
                const edge = at.clone().addScaledVector(out, half);
                // A plaza at the same height leaves nothing to fall off
                const past = edge.clone().addScaledVector(out, 0.1 / half);
                const floor = firstHit(models, past.setY(at.y + 0.08), new Vector3(0, -1, 0), 1);
                if (at.y > 0.02 && Math.abs((floor?.y ?? 0) - at.y) < 0.02) return false;
                return !strikes(
                    models,
                    edge.setY(edge.y + 0.09),
                    ahead,
                    new Vector3(0.1, 0.1, 0.1),
                );
            });
            return open.length / steps.length;
        });
        // Up to a third of a side may be open, where another walk joins
        expect(Math.max(...bare)).toBeLessThan(0.36);
    });
});

describe('the walkers on the waterfront', () => {
    // So many guests, because only a few in a thousand take the quietest of these ways
    it.each([
        ['the curved boardwalk', -14.6, 45.6, 1.9],
        ['the bridge to Pixar Pier', -16.87, 38.5, 1.2],
        ['the bridge to San Fransokyo Square', -14.1, 35.65, 0.9],
        ["San Fransokyo's wharf", -13.6, 37.75, 1.3],
        ['the way to the far side of the station', -13.9, 51.55, 0.8],
        ['the planked walk round the bay', -25.4, 37.1, 1.6],
        ['Mountain Road', -14.4, 17, 1.2],
    ] as const)('cross %s at the height of its deck', (_, x, z, radius) => {
        const crossing = bigCrowd.filter(({ from, to }) => {
            const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
            return Math.hypot(middle[0] - x, middle[1] - z) < radius && raisedAt(...middle) > 0.08;
        });
        expect(crossing.length).toBeGreaterThan(4);
    });
});

const { pier, sky } = pierCoasters(RESORT);
const ride = (curve: typeof pier, gap: number) => {
    const count = Math.ceil(curve.getLength() / gap);
    return Array.from({ length: count }, (_, i) => ({
        at: curve.getPointAt(i / count),
        ahead: curve.getTangentAt(i / count),
    }));
};

describe('the coasters of Paradise Bay', () => {
    const cars = [
        ['the Incredicoaster', pier, new Vector3(0.14, 0.14, 0.28), 0.1, 0.36],
        ["Goofy's Sky School", sky, new Vector3(0.11, 0.11, 0.22), 0.08, 0.26],
    ] as const;

    it.each(cars)('gives the train of %s room all the way round', (_, curve, size, lift) => {
        const struck = ride(curve, 0.09).filter(({ at, ahead }) => {
            const up = curve === pier ? upright(at, ahead) : new Vector3(0, 1, 0);
            return strikes(scenery, at.clone().addScaledVector(up, lift), ahead, size);
        });
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });

    it.each(cars)(
        'keeps the track of %s clear of itself where it crosses',
        (_, curve, size, __, tall) => {
            const stops = ride(curve, 0.1);
            const near = stops.flatMap((a, i) =>
                stops.slice(i + 1).filter((b, j) => {
                    const apart = Math.min(j + 1, stops.length - j - 1) * 0.1;
                    const flat = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z);
                    return apart > 1.2 && flat < size.x + 0.05 && Math.abs(a.at.y - b.at.y) < tall;
                }),
            );
            expect(near.map(({ at }) => round(at))).toEqual([]);
        },
    );

    it.each(cars)('holds up %s, with no long span of bare track', (_, curve) => {
        const raised = ride(curve, 0.1);
        const down = (at: Vector3) => {
            // Something of the frame within reach just below the track
            return [
                [0, 0],
                [0.14, 0],
                [-0.14, 0],
                [0, 0.14],
                [0, -0.14],
            ].some(([dx = 0, dz = 0]) =>
                strikes(
                    models,
                    new Vector3(at.x + dx, at.y - 0.16, at.z + dz),
                    new Vector3(0, 0, 1),
                    new Vector3(0.16, 0.2, 0.16),
                ),
            );
        };
        let span = 0;
        let longest = { span: 0, at: '' };
        for (const { at } of raised) {
            span = at.y < 0.2 || down(at) || (curve === pier && inLoop(at)) ? 0 : span + 0.1;
            if (span > longest.span) longest = { span, at: round(at) };
        }
        expect([longest.span < 2.3, longest.at]).toEqual([true, longest.at]);
    });

    it.each(cars)('stands a frame of its own under %s, beside the loop too', (_, curve) => {
        const frames = heldAt(RESORT);
        const far = ride(curve, 0.1)
            .filter(({ at }) => at.y > 0.2 && !(curve === pier && inLoop(at)))
            .map(({ at }) => ({ at, gap: Math.min(...frames.map((held) => held.distanceTo(at))) }))
            .filter(({ gap }) => gap > 1.3);
        expect(far.map(({ at, gap }) => [round(at), +gap.toFixed(1)])).toEqual([]);
    });

    it('turns the train over once, in the loop', () => {
        const stops = ride(pier, 0.05);
        const over = stops.filter(({ at, ahead }) => upright(at, ahead).y < -0.9);
        expect(over.length).toBeGreaterThan(5);
        const middle = over.reduce((sum, { at }) => sum.add(at), new Vector3());
        middle.divideScalar(over.length);
        expect(Math.hypot(middle.x - LOOP.x, middle.z - LOOP.z)).toBeLessThan(0.3);
        expect(Math.max(...stops.map(({ at }) => at.y))).toBeGreaterThan(
            LOOP.foot + 2 * LOOP.radius,
        );
    });

    it('covers its three climbs and falls with tubes', () => {
        const lengths = TUBES.map((tube) => tubeSpan(pier, tube)).map(([a, b]) => b - a);
        expect(lengths.length).toBe(3);
        for (const length of lengths) {
            expect(length).toBeGreaterThan(2);
            expect(length).toBeLessThan(8);
        }
    });

    it('sends the launch under the boardwalk, below the feet of guests', () => {
        const under = ride(pier, 0.05).filter(({ at }) => raisedAt(at.x, at.z) > 0.25);
        expect(under.length).toBeGreaterThan(15);
        expect(Math.max(...under.map(({ at }) => at.y))).toBeLessThan(0.12);
        expect(under.every(({ at }) => covers(models, at.clone().setY(0.2), 'up', 0.3))).toBe(true);
    });
});

describe('what guests pass under on the waterfront', () => {
    const guest = new Vector3(0.08, 0.24, 0.08);
    const walk = (from: readonly [number, number], to: readonly [number, number]) => {
        const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
        return Array.from({ length: 31 }, (_, i) => {
            const at = new Vector3(from[0], 0, from[1]).addScaledVector(ahead, i / 30);
            return { at: at.setY(raisedAt(at.x, at.z) + 0.17), ahead };
        });
    };
    it.each([
        ['the gateway of Pixar Pier', [-16.87, 39.5], [-16.87, 40.4]],
        ['the gateways of the red bridge', [-15.1, 35.14], [-13.1, 36.23]],
        ['the roof over the river bridge', [-16.5, 18.48], [-15.4, 18.7]],
        ["Grizzly River Run's lift", [-14, 24.2], [-14.75, 25.6]],
        ['the roof over the covered queue bridge', [-14.62, 51.02], [-13.95, 51.19]],
    ] as const)('leaves headroom under %s', (_, from, to) => {
        const steps = walk(from, to);
        expect(steps.some(({ at }) => covers(models, at, 'up', 2))).toBe(true);
        expect(
            steps
                .filter(({ at, ahead }) => strikes(scenery, at, ahead, guest))
                .map(({ at }) => round(at)),
        ).toEqual([]);
    });

    it('stands every post of the covered bridge under its roof', () => {
        const posts = pairsAcross(RIVER_EXIT, ROOF_POSTS, 0.03);
        expect(posts.length).toBe(4);
        const bare = posts.filter(([x, z]) => !covers(models, new Vector3(x, 0.665, z), 'up', 0.3));
        expect(bare).toEqual([]);
    });

    it('dips the foot of the lift of Grizzly River Run into the river', () => {
        const [foot] = LIFT;
        if (!foot) throw new Error('No lift');
        const dry = dryLand({ ...RESORT, bridges: [] });
        expect(dry(foot[0], foot[2])).toBe(false);
        expect(foot[1]).toBeLessThan(0.035);
    });

    it('holds up the lift of Grizzly River Run', () => {
        const [, foot, head] = LIFT;
        if (!foot || !head) throw new Error('No lift');
        const spans = Array.from({ length: 60 }, (_, i) => {
            const share = i / 59;
            return new Vector3(
                foot[0] + (head[0] - foot[0]) * share,
                0.12,
                foot[2] + (head[2] - foot[2]) * share,
            );
        });
        const held = spans.map((at) =>
            strikes(models, at, new Vector3(1, 0, 0), new Vector3(0.6, 0.1, 0.3)),
        );
        let [span, longest] = [0, 0];
        held.forEach((yes) => {
            span = yes ? 0 : span + 1;
            longest = Math.max(longest, span);
        });
        expect((longest * 6.9) / 59).toBeLessThan(1.7);
    });
});
