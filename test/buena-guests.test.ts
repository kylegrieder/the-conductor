import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { onBuenaVista } from '../page/scene/buena-ground';
import { buenaFootprints, createBuenaVista } from '../page/scene/buena-vista';
import { buildingMesh } from '../page/scene/building-mesh';
import { POOL } from '../page/scene/circle-fountain';
import { clearWalks, standsAt, walkers, type Walker } from '../page/scene/crowd';
import { GATE_LANES } from '../page/scene/entrance-gate';
import { keepsOffRails } from '../page/scene/keep-off-rails';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { createMonorail } from '../page/scene/monorail';
import {
    amongGuests,
    BEAM_HEIGHT,
    monorailCurve,
    monorailPosts,
} from '../page/scene/monorail-line';
import { points, segments } from '../page/scene/outline';
import { toEdge } from '../page/scene/plain-walls';
import { createProps } from '../page/scene/props';
import { createRandom } from '../page/scene/random';
import { STREET_TREES } from '../page/scene/street-trees';
import { toGeometry } from '../page/scene/triangle-list';
import {
    TROLLEY,
    TROLLEY_CURVE,
    TROLLEY_LENGTH,
    trolleyAt,
    WIRE_HEIGHT,
} from '../page/scene/trolley-line';
import { RESORT } from './map-fixture';
import { plantedOnPage } from './page-planting';
import { insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const land = createBuenaVista(uniforms);
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const props = createProps(RESORT, uniforms);
const models = sceneryOf(land, props);
const scenery = sceneryOf(
    land,
    props,
    mapped,
    createBridges(RESORT, uniforms),
    createMonorail(RESORT, uniforms).object,
);
const solid = insideAny(buenaFootprints());
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
const FORWARD = new Vector3(0, 0, 1);
// The Esplanade and the park, with the ground on both sides of the beam where it reaches them
const nearBeam = (x: number, z: number) =>
    x > -14.5 && x < 16.5 && ((z > -7 && z < 0) || (z > 8.2 && z < 11.2));
// The page's own crowd grows from the first of these
const SEEDS = [13, 1, 2, 3, 4, 17];

const crowds = new Map<number, readonly Walker[]>();
const crowdOf = (seed: number): readonly Walker[] => {
    const people = crowds.get(seed) ?? walkers(RESORT, createRandom(seed), 3500);
    crowds.set(seed, people);
    return people;
};

describe('guests on Buena Vista Street and the Esplanade', () => {
    it.each(SEEDS)('walk through nothing that is drawn, in crowd %i', (seed) => {
        const people = crowdOf(seed).filter(
            ({ from, to }) => onBuenaVista(...from) || onBuenaVista(...to),
        );
        expect(people.length).toBeGreaterThan(300);
        const body = new Vector3(0.03, 0.2, 0.03);
        const caught = people.flatMap(({ from, to }) => {
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const count = Math.ceil(ahead.length() / 0.1);
            const steps = Array.from({ length: count + 1 }, (_, i) =>
                new Vector3(from[0], 0, from[1]).addScaledVector(ahead, i / count),
            ).filter(({ x, z }) => onBuenaVista(x, z));
            const [first, last] = [steps[0], steps.at(-1)];
            if (!first || !last) return [];
            // The ground is level here, so one long box holds all of a guest's steps
            const middle = first
                .clone()
                .lerp(last, 0.5)
                .setY(0.06 + body.y / 2);
            const room = new Vector3(body.x, body.y, first.distanceTo(last) + body.z);
            // Deep inside a block there is no wall to strike
            const buried = steps.some(({ x, z }) => solid(x, z));
            return buried || strikes(scenery, middle, ahead, room) ? [round(middle)] : [];
        });
        expect([...new Set(caught)]).toEqual([]);
    });

    it('walk round the posts of the monorail, here and beside the airfield', () => {
        const posts = monorailPosts(RESORT).filter(([x, z]) => amongGuests(x, z));
        expect(posts.length).toBeGreaterThan(14);
        const bumped = SEEDS.flatMap(crowdOf).flatMap(({ from, to }) => {
            const walk = [new Vector2(...from), new Vector2(...to)] as const;
            return posts.filter(([x, z]) => toEdge(x, z, walk) < 0.09);
        });
        expect(bumped).toEqual([]);
    });

    it('all keep their feet on the ground', () => {
        const people = SEEDS.flatMap(crowdOf);
        const lifted = people.filter((walker) =>
            [walker.from, walker.to].some(
                ([x, z]) => onBuenaVista(x, z) && standsAt(walker, x, z) !== 0,
            ),
        );
        expect(lifted).toEqual([]);
    });

    // As many as the map's own paths had here before the models narrowed them
    it.each([
        ['the middle of the Esplanade', -3, 4, -3.3, 3, 351],
        ['the west of the Esplanade', -14, -3, -6, 5, 340],
        ['the gates', -3, 4, 3, 4.6, 125],
        ['the square inside the gates', -3.5, 3.2, 4.6, 7, 225],
        ['the street south of the bridge', -0.6, 1.3, 10.2, 14, 91],
        ['Carthay Circle', -5, 0.3, 14, 18.2, 108],
        ['the terrace of Carthay Circle', 0, 4, 16.4, 17.6, 41],
        ['the way past it to the south', -4, -1.2, 18.2, 21.5, 54],
    ] as const)('fill %s', (_, west, east, north, south, least) => {
        const people = SEEDS.flatMap(crowdOf).filter(({ from, to }) => {
            const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
            return x > west && x < east && z > north && z < south;
        });
        expect(people.length).toBeGreaterThanOrEqual(least);
    });

    it('keep clear of the corners of the works', () => {
        const clear = clearWalks(RESORT);
        const grazing = [
            [4.45, -2.95, -1, -1],
            [5.85, -2.95, 1, -1],
            [5.85, 3.05, 1, 1],
            [4.45, 3.05, -1, 1],
        ].flatMap(([x = 0, z = 0, dx = 0, dz = 0]) => {
            // A slanting walk whose shoulder would touch the outside of the boards
            const [cx, cz] = [x + dx * 0.035, z + dz * 0.035];
            const [from, to] = [
                [cx - dz * 0.4, cz + dx * 0.4],
                [cx + dz * 0.4, cz - dx * 0.4],
            ] as const;
            return clear(from, to) ? [[x, z]] : [];
        });
        expect(grazing).toEqual([]);
    });

    it('pass through the lanes of the gates', () => {
        const passing = SEEDS.flatMap(crowdOf).filter(({ from, to }) => {
            const [north, south] = [Math.min(from[1], to[1]), Math.max(from[1], to[1])];
            const between = GATE_LANES.some((x) => Math.abs((from[0] + to[0]) / 2 - x) < 0.2);
            return between && north < 3.7 && south > 4.4;
        });
        expect(passing.length).toBeGreaterThan(40);
    });

    it('keep off the places where the cars of the trolley wait', () => {
        const waits = ([0, 1] as const).flatMap((car) =>
            [0, 0.5].map((share) => trolleyAt(share, car)),
        );
        const cars = waits.flatMap((middle) =>
            Array.from({ length: 13 }, (_, i) =>
                TROLLEY_CURVE.getPointAt(
                    (middle + (i / 12 - 0.5) * TROLLEY.length) / TROLLEY_LENGTH,
                ),
            ),
        );
        const run = SEEDS.flatMap(crowdOf).filter(({ from, to }) => {
            const walk = [new Vector2(...from), new Vector2(...to)] as const;
            return cars.some(({ x, z }) => toEdge(x, z, walk) < TROLLEY.width / 2 + 0.03);
        });
        expect(run.map(({ from, to }) => [...from, ...to])).toEqual([]);
    });

    it('cross the rails of the trolley but never walk along them', () => {
        const people = SEEDS.flatMap(crowdOf);
        const rails = TROLLEY_CURVE.getSpacedPoints(300);
        const onRails = (x: number, z: number) =>
            rails.some((at) => Math.hypot(at.x - x, at.z - z) < TROLLEY.width / 2);
        const share = people
            .filter(({ from }) => onBuenaVista(...from))
            .map(({ from, to }) => {
                const steps = Array.from({ length: 21 }, (_, i) => i / 20);
                const on = steps.filter((t) =>
                    onRails(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t),
                );
                return (on.length / steps.length) * Math.hypot(to[0] - from[0], to[1] - from[1]);
            });
        expect(share.filter((length) => length > 0).length).toBeGreaterThan(50);
        expect(share.filter((length) => length > 1)).toEqual([]);
        expect(keepsOffRails([0.42, 10], [0.42, 12])).toBe(false);
        expect(keepsOffRails([-0.2, 11], [0.9, 11])).toBe(true);
    });

    it('find a way through on every path outside the works and the buildings', () => {
        const blocked = insideAny(buenaFootprints());
        const shut = RESORT.paths.flatMap(segments).flatMap(([from, to]) => {
            const way = to.clone().sub(from);
            const side = way.clone().normalize();
            return [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((share) => {
                const at = from.clone().addScaledVector(way, share);
                if (!onBuenaVista(at.x, at.y)) return [];
                const open = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].some(
                    (aside) => !blocked(at.x - side.y * aside, at.y + side.x * aside),
                );
                return open ? [] : [[+at.x.toFixed(2), +at.y.toFixed(2)]];
            });
        });
        // The building site for the new security checks closes the paths that ran across it
        const works = ([x = 0, z = 0]: readonly number[]) =>
            x > 4.4 && x < 5.9 && z > -3 && z < 3.1;
        // One path starts in the middle of the kiosk
        const kiosk = ([x = 0, z = 0]: readonly number[]) => Math.hypot(x - 0.24, z - 0.05) < 0.3;
        expect(shut.filter((at) => !works(at) && !kiosk(at))).toEqual([]);
    });
});

describe.each([
    ['a large screen', false],
    ['a phone', true],
] as const)('plants round Buena Vista Street, on %s', (_, phone) => {
    const grown = plantedOnPage(RESORT, phone, onBuenaVista);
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
        return { at, size: size.multiplyScalar(palm ? 0.8 : 0.6) };
    });

    it('grow nowhere inside a model', () => {
        const inside = insideAny(landFootprints(RESORT));
        expect(grown.length).toBeGreaterThan(80);
        expect(grown.filter(({ position: { x, z } }) => inside(x, z))).toEqual([]);
    });

    it('keep their crowns out of the models and the beam of the monorail', () => {
        expect(shapes.length).toBeGreaterThan(40);
        const beam = sceneryOf(createMonorail(RESORT, uniforms).object);
        const struck = shapes.filter(
            ({ at, size }) =>
                strikes(models, at, FORWARD, size) || strikes(beam, at, FORWARD, size),
        );
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });

    it('hold the crowns of the street trees over the guests and round the fountain', () => {
        const street = grown.filter(({ name, position }) =>
            STREET_TREES.some(
                ({ kind, x, z }) =>
                    name !== 'palm' &&
                    kind === 'round' &&
                    Math.hypot(x - position.x, z - position.z) < 0.01,
            ),
        );
        expect(street.length).toBe(13);
        const low = street.filter((tree) => new Box3().setFromObject(tree).min.y < 0.3);
        expect(low.map(({ position }) => round(position))).toEqual([]);
        const pylon = new Vector3(POOL.x, 0.6, POOL.z);
        expect(strikes(sceneryOf(...grown), pylon, FORWARD, new Vector3(0.2, 1.2, 0.2))).toBe(
            false,
        );
    });

    it('leave the trains of the monorail room to pass', () => {
        const leaves = sceneryOf(...plantedOnPage(RESORT, phone, nearBeam));
        const curve = monorailCurve(RESORT);
        curve.arcLengthDivisions = 4000;
        const [low, high] = [BEAM_HEIGHT - 0.08, BEAM_HEIGHT + 0.34];
        const size = new Vector3(0.34, high - low, 0.1);
        const stops = Array.from({ length: 3800 }, (__, i) => i / 3800).filter((share) => {
            const { x, z } = curve.getPointAt(share);
            return nearBeam(x, z);
        });
        const brushed = stops.filter((share) => {
            const at = curve.getPointAt(share).setY((low + high) / 2);
            return strikes(leaves, at, curve.getTangentAt(share), size);
        });
        expect(stops.length).toBeGreaterThan(400);
        expect(brushed.map((share) => round(curve.getPointAt(share)))).toEqual([]);
    });

    it('leave the trolley room to pass', () => {
        const leaves = sceneryOf(...grown);
        const high = WIRE_HEIGHT + 0.03;
        const size = new Vector3(TROLLEY.width, high, 0.1);
        const brushed = Array.from({ length: 200 }, (__, i) => i / 199).filter((share) => {
            const at = TROLLEY_CURVE.getPointAt(share).setY(high / 2 + 0.02);
            return strikes(leaves, at, TROLLEY_CURVE.getTangentAt(share), size);
        });
        expect(brushed.map((share) => round(TROLLEY_CURVE.getPointAt(share)))).toEqual([]);
    });
});

describe('the models of Buena Vista Street', () => {
    it('cost one draw call and no more than forty thousand triangles', () => {
        expect((land.geometry.index?.count ?? Infinity) / 3).toBeLessThan(40_000);
        expect(Array.isArray(land.material)).toBe(false);
    });

    it('have no plain building poking through them', () => {
        const near = RESORT.buildings.filter(({ outline }) =>
            points(outline).some(({ x, y }) => onBuenaVista(x, y)),
        );
        expect(near.length).toBeGreaterThan(5);
        const footprints = insideAny(buenaFootprints());
        const poking = near.flatMap(({ outline }) =>
            segments([...outline, ...outline.slice(0, 2)]).flatMap(([a, b]) =>
                Array.from({ length: 12 }, (_, i) => a.clone().lerp(b, i / 12))
                    .filter(({ x, y }) => footprints(x, y))
                    .map(({ x, y }) => [+x.toFixed(2), +y.toFixed(2)]),
            ),
        );
        expect(poking).toEqual([]);
    });
});
