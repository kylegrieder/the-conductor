import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Flat } from '../page/map/types';
import { createBridges } from '../page/scene/bridges';
import { buildingMesh, HEIGHT_SCALE } from '../page/scene/building-mesh';
import { RING } from '../page/scene/columns';
import { walkers } from '../page/scene/crowd';
import { footings } from '../page/scene/footings';
import { landFootprints } from '../page/scene/land-footprints';
import { coasterFootprints } from '../page/scene/incredicoaster';
import { createUniforms } from '../page/scene/materials';
import { contains, extent, points, segments } from '../page/scene/outline';
import { pierCoasters } from '../page/scene/pier-coaster';
import { midwayFootprints } from '../page/scene/pier-midway';
import { plants } from '../page/scene/plants';
import { createProps } from '../page/scene/props';
import {
    LONGEST_QUEUE,
    queueRing,
    queueSlots,
    queueSpots,
    standingRoom,
} from '../page/scene/queue-spots';
import { raisedAt } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { toGeometry } from '../page/scene/triangle-list';
import { createWaterfront, waterfrontFootprints } from '../page/scene/waterfront-lands';
import { RESORT } from './map-fixture';
import { covers, insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const land = createWaterfront(RESORT, uniforms);
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const props = createProps(RESORT, uniforms);
const models = sceneryOf(land, props);
const scenery = sceneryOf(land, props, mapped, createBridges(RESORT, uniforms));
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
const here = (x: number, z: number) => x > -38 && x < -5.2 && z > 5.6 && z < 58;

describe('guests on the waterfront', () => {
    const people = walkers(RESORT, createRandom(17), 6000).filter(({ from }) => here(...from));

    it('walk through nothing that is drawn, from their feet to their heads', () => {
        expect(people.length).toBeGreaterThan(500);
        const body = new Vector3(0.03, 0.2, 0.03);
        const caught = people.flatMap(({ from, to }) => {
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const count = Math.ceil(ahead.length() / 0.1);
            return Array.from({ length: count + 1 }, (_, i) => i / count).flatMap((share) => {
                const at = new Vector3(from[0], 0, from[1]).addScaledVector(ahead, share);
                // A deck's edge crosses the path of someone who steps on to it
                at.y = raisedAt(at.x, at.z) + 0.06 + body.y / 2;
                return strikes(models, at, ahead, body) ? [round(at)] : [];
            });
        });
        expect([...new Set(caught)]).toEqual([]);
    });

    it('stand in line clear of every model', () => {
        const room = standingRoom(RESORT);
        const near = [...queueSpots(RESORT)].filter(([, [x, z]]) => here(x, z));
        expect(near.length).toBeGreaterThan(8);
        const body = new Vector3(0.03, 0.14, 0.03);
        for (const [name, spot] of near) {
            const line = queueSlots(room(spot), spot).map((slot) => queueRing(slot));
            expect([name, line.length]).toEqual([name, LONGEST_QUEUE]);
            const caught = line
                .map(([dx, dz]) => new Vector3(spot[0] + dx, 0.16, spot[1] + dz))
                .filter((at) => strikes(models, at, new Vector3(0, 0, 1), body));
            expect([name, caught.map(round)]).toEqual([name, []]);
        }
    });

    // Queues that lead indoors or on to a ride's own platform, and the way through the rotunda
    const DOORS = [
        [-34.95, 30.1, 0.95],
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

describe('plants on the waterfront', () => {
    const grown = plants(RESORT, createRandom(5)).filter(({ x, z }) => here(x, z));
    const crowns = grown
        .filter(({ kind }) => kind === 'round' || kind === 'conifer')
        .map(({ kind, x, z, size }) => {
            const [wide, middle] = kind === 'round' ? [0.55, 0.775] : [0.2, 0.7];
            return { reach: wide * size, at: new Vector3(x, middle * size, z) };
        });

    it('grow nowhere inside a model', () => {
        const inside = insideAny(landFootprints(RESORT));
        expect(grown.length).toBeGreaterThan(200);
        expect(grown.filter(({ x, z }) => inside(x, z))).toEqual([]);
    });

    it('keep their crowns off the trains', () => {
        const { pier, sky } = pierCoasters(RESORT);
        const trains = [pier, sky].flatMap((curve) =>
            curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.1)),
        );
        const brushed = crowns.filter(({ at, reach }) =>
            trains.some(({ x, y, z }) => {
                const aside = Math.max(0, Math.hypot(at.x - x, at.z - z) - 0.12);
                const above = Math.max(0, Math.abs(at.y - y - 0.1) - 0.1);
                return Math.hypot(aside, above) < reach;
            }),
        );
        expect(brushed.map(({ at }) => round(at))).toEqual([]);
    });

    it('keep their crowns out of the models', () => {
        const inModels = crowns.filter(({ at, reach }) => {
            const body = new Vector3(1.3, 1.3, 1.3).multiplyScalar(reach);
            return strikes(models, at, new Vector3(0, 0, 1), body);
        });
        expect(inModels.map(({ at }) => round(at))).toEqual([]);
    });
});

describe('the markers of the rides on the waterfront', () => {
    const feet = footings(RESORT, [land, props, mapped]);
    const rides = RESORT.rides.filter(({ x, z }) => here(x, z));

    it('stand low, with nothing rising through their rings', () => {
        expect(rides.length).toBeGreaterThan(8);
        const wrong = rides.flatMap(({ id, x, z }) => {
            const foot = feet.get(id) ?? 0;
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
            return foot > 3.4 || hidden.length > 8
                ? [[+x.toFixed(1), +z.toFixed(1), +foot.toFixed(2), hidden.length]]
                : [];
        });
        expect(wrong).toEqual([]);
    });
});

describe('the models of the waterfront', () => {
    it('cost one draw call and no more than fifty-five thousand triangles', () => {
        expect((land.geometry.index?.count ?? Infinity) / 3).toBeLessThan(55_000);
        expect(Array.isArray(land.material)).toBe(false);
    });

    it('are not sunk into the plain buildings beside them', () => {
        const roofs = RESORT.buildings.map(({ outline, height }) => ({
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
        // The coaster's frame crosses its show buildings, and shopfronts are set into theirs
        const rooted = new Set(
            [...coasterFootprints(RESORT), ...midwayFootprints()].map((outline) => outline.join()),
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
});
