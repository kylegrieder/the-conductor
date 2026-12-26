import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addBuenaEast } from '../page/scene/buena-east';
import { onBuenaVista } from '../page/scene/buena-ground';
import { buenaFootprints, createBuenaVista } from '../page/scene/buena-vista';
import { addBuenaWest } from '../page/scene/buena-west';
import { buildingMesh } from '../page/scene/building-mesh';
import { addHyperionBridge, HYPERION } from '../page/scene/hyperion-bridge';
import { addEsplanade } from '../page/scene/esplanade';
import { createUniforms } from '../page/scene/materials';
import { BEAM_HEIGHT, monorailCurve, monorailPosts, POST_TOP } from '../page/scene/monorail-line';
import { points, segments } from '../page/scene/outline';
import { createPieces, type Pieces } from '../page/scene/pieces';
import { createProps } from '../page/scene/props';
import { createRandom } from '../page/scene/random';
import { roadCarBoxes } from '../page/scene/road-cars';
import { createTracks } from '../page/scene/tracks';
import { toGeometry } from '../page/scene/triangle-list';
import {
    ROUND_TRIP,
    TROLLEY,
    TROLLEY_CURVE,
    TROLLEY_LENGTH,
    trolleyAt,
    trolleyBoxes,
    WIRE_HEIGHT,
} from '../page/scene/trolley-line';
import { addTrolleyRails } from '../page/scene/trolley-rails';
import { RESORT } from './map-fixture';
import { covers, firstHit, insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const land = createBuenaVista(uniforms);
const mapped = new Mesh(
    toGeometry(buildingMesh(RESORT, createRandom(3))),
    new MeshBasicMaterial({ side: DoubleSide }),
);
const models = sceneryOf(land);
const scenery = sceneryOf(land, mapped, createProps(RESORT, uniforms));
const [UP, DOWN] = [new Vector3(0, 1, 0), new Vector3(0, -1, 0)];
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
const alone = (draw: (pieces: Pieces) => unknown) => {
    const pieces = createPieces();
    draw(pieces);
    return sceneryOf(pieces.build(uniforms));
};

describe('the line of the Red Car Trolley', () => {
    const times = Array.from({ length: 160 }, (_, i) => i / 160);

    it('leaves both cars room all the way', () => {
        const size = new Vector3(TROLLEY.width + 0.02, TROLLEY.height, TROLLEY.length);
        const struck = times.flatMap((share) =>
            ([0, 1] as const).flatMap((car) => {
                const along = trolleyAt(share, car) / TROLLEY_LENGTH;
                const at = TROLLEY_CURVE.getPointAt(along).setY(TROLLEY.height / 2 + 0.03);
                const ahead = TROLLEY_CURVE.getTangentAt(along);
                return strikes(scenery, at, ahead, size) ? [round(at)] : [];
            }),
        );
        expect(struck).toEqual([]);
    });

    it('keeps the cars apart and on the track', () => {
        for (const share of times) {
            const [first, second] = [trolleyAt(share, 0), trolleyAt(share, 1)];
            expect(second - first).toBeGreaterThan(TROLLEY.length + 1);
            expect(first).toBeGreaterThan(TROLLEY.length / 2);
            expect(second).toBeLessThan(TROLLEY_LENGTH - TROLLEY.length / 2);
        }
    });

    it('takes them from the gate round the circle and on to Hollywood Boulevard', () => {
        const spots = times.flatMap((share) =>
            ([0, 1] as const).map((car) =>
                TROLLEY_CURVE.getPointAt(trolleyAt(share, car) / TROLLEY_LENGTH),
            ),
        );
        const reaches = (x: number, z: number) =>
            Math.min(...spots.map((at) => Math.hypot(at.x - x, at.z - z)));
        expect(reaches(-1.13, 6.34)).toBeLessThan(0.3);
        expect(reaches(-3.61, 16.2)).toBeLessThan(0.3);
        expect(reaches(6, 16.12)).toBeLessThan(0.3);
    });

    it('has rails under the wheels and a wire over the roof', () => {
        const line = alone((pieces) => addTrolleyRails(pieces.group(0, 0)));
        const bare = Array.from({ length: 90 }, (_, i) => (i + 0.5) / 90).filter((share) => {
            const at = TROLLEY_CURVE.getPointAt(share);
            const ahead = TROLLEY_CURVE.getTangentAt(share);
            const near = (aside: number, y: number, size: number) =>
                strikes(
                    line,
                    new Vector3(at.x - ahead.z * aside, y, at.z + ahead.x * aside),
                    ahead,
                    new Vector3(size, size, size),
                );
            return (
                !near(0.07, 0.01, 0.02) || !near(-0.07, 0.01, 0.02) || !near(0, WIRE_HEIGHT, 0.03)
            );
        });
        expect(bare).toEqual([]);
    });
});

describe('the trolley, as drawn', () => {
    const tracks = createTracks(RESORT, uniforms);
    const [count, after] = [trolleyBoxes().length, roadCarBoxes().length];
    const trains = tracks.object.children
        .filter((child): child is InstancedMesh => child instanceof InstancedMesh)
        .at(-1);
    const boxesAt = (seconds: number) => {
        tracks.move(seconds);
        return Array.from({ length: count }, (_, i) => {
            const matrix = new Matrix4();
            trains?.getMatrixAt(trains.count - after - count + i, matrix);
            return matrix;
        });
    };

    it('stays within the room that is kept for it', () => {
        const rails = TROLLEY_CURVE.getSpacedPoints(800);
        const astray = [0, 0.17, 0.33, 0.5, 0.71, 0.9]
            .flatMap((share) => boxesAt(share * ROUND_TRIP))
            .filter((matrix) => {
                const at = new Vector3().setFromMatrixPosition(matrix);
                const off = Math.min(...rails.map((r) => Math.hypot(r.x - at.x, r.z - at.z)));
                // A long car cuts the inside of a bend a little
                return off > 0.13 || at.y < 0.01 || at.y > WIRE_HEIGHT;
            });
        expect(count).toBeGreaterThan(20);
        expect(astray).toEqual([]);
    });

    it('fits the size that everything else keeps clear of', () => {
        const wide = trolleyBoxes().filter(
            ({ seat: [across, up, along], size: [w, h, l], lean }) =>
                lean === undefined &&
                (Math.abs(across) + w / 2 > TROLLEY.width / 2 + 0.001 ||
                    up + h / 2 > TROLLEY.height + 0.001 ||
                    up - h / 2 < 0 ||
                    Math.abs(along) + l / 2 > TROLLEY.length / 2 + 0.001),
        );
        expect(wide).toEqual([]);
    });

    it('trails its poles behind it, both ways, from the roof to the wire', () => {
        const poles = trolleyBoxes().flatMap(({ lean }, i) => (lean === undefined ? [] : [i]));
        expect(poles.length).toBe(2);
        for (const share of [0.12, 0.3, 0.44, 0.56, 0.7, 0.88]) {
            const [now, next] = [share, share + 0.002].map((at) => boxesAt(at * ROUND_TRIP));
            for (const i of poles) {
                const matrix = now?.[i] ?? new Matrix4();
                const ends = [-0.5, 0.5]
                    .map((end) => new Vector3(0, 0, end).applyMatrix4(matrix))
                    .sort((a, b) => b.y - a.y);
                const [tip = new Vector3(), foot = new Vector3()] = ends;
                const way = new Vector3()
                    .setFromMatrixPosition(next?.[i] ?? matrix)
                    .sub(new Vector3().setFromMatrixPosition(matrix));
                expect(tip.y).toBeCloseTo(WIRE_HEIGHT, 1);
                expect(foot.y).toBeLessThan(TROLLEY.height);
                expect(tip.clone().sub(foot).setY(0).dot(way)).toBeLessThan(0);
            }
        }
    });

    it('moves', () => {
        const at = (seconds: number) =>
            boxesAt(seconds).map((matrix) => new Vector3().setFromMatrixPosition(matrix));
        const [before, later] = [at(30), at(31)];
        const still = before.filter((spot, i) => spot.distanceTo(later[i] ?? spot) < 0.05);
        expect(still).toEqual([]);
    });
});

describe('the monorail over the Esplanade and Buena Vista Street', () => {
    const curve = monorailCurve(RESORT);
    const length = curve.getLength();
    const stops = Array.from({ length: Math.ceil(length / 0.05) }, (_, i) => {
        const share = i / Math.ceil(length / 0.05);
        return { at: curve.getPointAt(share), ahead: curve.getTangentAt(share) };
    }).filter(({ at }) => onBuenaVista(at.x, at.z));
    const posts = monorailPosts(RESORT, curve);
    const mine = posts.filter(([x, z]) => onBuenaVista(x, z));

    it('has room for its trains along the beam', () => {
        expect(stops.length).toBeGreaterThan(200);
        const [low, high] = [BEAM_HEIGHT - 0.08, BEAM_HEIGHT + 0.34];
        const size = new Vector3(0.35, high - low, 0.2);
        const struck = stops.filter(({ at, ahead }) =>
            strikes(scenery, at.clone().setY((low + high) / 2), ahead, size),
        );
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });

    it('stands on posts that reach the beam, and is never left without one for long', () => {
        expect(POST_TOP).toBeGreaterThan(BEAM_HEIGHT - 0.08);
        const adrift = mine.filter(
            ([x, z]) => Math.min(...stops.map(({ at }) => Math.hypot(at.x - x, at.z - z))) > 0.08,
        );
        expect(mine.length).toBeGreaterThan(9);
        expect(adrift).toEqual([]);
        const held = ({ x, z }: Vector3) =>
            posts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 1.6) ||
            // The bridge carries it over the street
            (x > HYPERION.west - 1.6 && x < HYPERION.east + 1.6 && Math.abs(z - HYPERION.z) < 0.1);
        expect(stops.filter(({ at }) => !held(at)).map(({ at }) => round(at))).toEqual([]);
    });

    it('sets no post in the way of the trolley, the gates or any path', () => {
        const blocked = mine.filter(([x, z]) => {
            const onRails = TROLLEY_CURVE.getSpacedPoints(300).some(
                (at) => Math.hypot(at.x - x, at.z - z) < TROLLEY.width / 2 + 0.12,
            );
            const onPath = RESORT.paths.flatMap(segments).some(([a, b]) => {
                const run = b.clone().sub(a);
                const share = Math.min(
                    1,
                    Math.max(0, ((x - a.x) * run.x + (z - a.y) * run.y) / (run.lengthSq() || 1)),
                );
                return Math.hypot(a.x + run.x * share - x, a.y + run.y * share - z) < 0.1;
            });
            return onRails || onPath;
        });
        expect(blocked).toEqual([]);
    });
});

describe('the Glendale-Hyperion Bridge', () => {
    const bridge = alone(addHyperionBridge);
    const { opening, west, east, z: middle, half, top } = HYPERION;
    const across = (from: number, to: number, count: number) =>
        Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 0.5)) / count);

    it('lies right under the beam of the monorail', () => {
        const curve = monorailCurve(RESORT);
        const beam = curve
            .getSpacedPoints(Math.ceil(curve.getLength() / 0.1))
            .filter(({ x, z }) => x > west && x < east && Math.abs(z - middle) < 1);
        expect(beam.length).toBeGreaterThan(20);
        const off = beam.filter((at) => {
            const deck = firstHit(bridge, at.clone().setY(BEAM_HEIGHT), DOWN, 1)?.y ?? 0;
            return Math.abs(at.z - middle) > 0.08 || BEAM_HEIGHT - deck > 0.15 || deck > 1.08;
        });
        expect(off.map(round)).toEqual([]);
    });

    it('lets people see the trains over its parapets', () => {
        const windows = BEAM_HEIGHT + 0.19;
        const hidden = across(opening[0] + 0.03, opening[1] - 0.03, 20).flatMap((x) =>
            [-1, 1].filter((side) =>
                firstHit(
                    bridge,
                    new Vector3(x, windows, middle + side),
                    new Vector3(0, 0, -side),
                    0.95,
                ),
            ),
        );
        expect(hidden).toEqual([]);
        expect(top).toBeGreaterThan(BEAM_HEIGHT);
    });

    it('leaves the street open below, for guests and the trolley', () => {
        const guest = new Vector3(0.1, 0.36, 0.1);
        const struck = across(opening[0] + 0.05, opening[1] - 0.05, 12).flatMap((x) =>
            across(middle - half - 0.3, middle + half + 0.3, 9)
                .map((z) => new Vector3(x, 0.24, z))
                .filter((at) => strikes(models, at, DOWN.clone().set(0, 0, 1), guest)),
        );
        // Only a lamp, a bench or a doorstep beside a pier may stand in the outermost steps
        expect(struck.filter(({ x }) => x > opening[0] + 0.12 && x < opening[1] - 0.12)).toEqual(
            [],
        );
        expect(covers(bridge, new Vector3(0.4, 0.3, middle), 'up', 0.6)).toBe(true);
    });

    it('arches over the wire of the trolley', () => {
        const under = TROLLEY_CURVE.getSpacedPoints(1500).filter(
            ({ x, z }) => x > opening[0] && x < opening[1] && Math.abs(z - middle) < half,
        );
        expect(under.length).toBeGreaterThan(10);
        const low = under.filter(
            (at) => (firstHit(bridge, at.clone().setY(0.05), UP, 2)?.y ?? 9) < WIRE_HEIGHT + 0.04,
        );
        expect(low.map(round)).toEqual([]);
    });

    it('stands on the ground at both sides of the street, and on the roofs beyond', () => {
        for (const x of [opening[0] - 0.08, opening[1] + 0.08]) {
            for (const z of across(middle - half, middle + half, 5)) {
                const at = new Vector3(x, 0.05, z);
                expect(strikes(bridge, at, new Vector3(0, 0, 1), new Vector3(0.2, 0.1, 0.2))).toBe(
                    true,
                );
            }
        }
        const roofs = insideAny(buenaFootprints());
        const hanging = [...across(west, opening[0], 6), ...across(opening[1], east, 6)].flatMap(
            (x) =>
                across(middle - half + 0.02, middle + half - 0.02, 5)
                    .filter((z) => !roofs(x, z))
                    .map((z) => [+x.toFixed(2), +z.toFixed(2)]),
        );
        expect(hanging).toEqual([]);
    });

    it('meets the roofs on either side without a gap', () => {
        const others = alone((pieces) => [addBuenaWest, addBuenaEast].map((add) => add(pieces)));
        const gaps = [west + 0.02, east - 0.02].flatMap((x) =>
            across(middle - half + 0.03, middle + half - 0.03, 6).filter((z) => {
                const foot = firstHit(bridge, new Vector3(x, 0.3, z), UP, 2)?.y ?? 9;
                const roof = firstHit(others, new Vector3(x, 1, z), DOWN, 1)?.y ?? 0;
                return roof < foot - 0.001;
            }),
        );
        expect(gaps).toEqual([]);
    });

    it('is closed along the arch, the sides and below', () => {
        const [first, last] = opening;
        const open = across(first + 0.02, last - 0.02, 30).flatMap((x) =>
            across(middle - half + 0.03, middle + half - 0.03, 6)
                .map((z) => new Vector3(x, 0.3, z))
                .filter((at) => !covers(bridge, at, 'up', 0.8)),
        );
        expect(open.map(round)).toEqual([]);
        const sides = [-1, 1].flatMap((side) =>
            across(west + 0.02, east - 0.02, 40)
                .map((x) => new Vector3(x, 0.93, middle + side * 1))
                .filter((at) => !firstHit(bridge, at, new Vector3(0, 0, -side), 0.8)),
        );
        expect(sides.map(round)).toEqual([]);
    });
});

describe('roofs under the monorail', () => {
    it('stay below its trains wherever it crosses a building', () => {
        const near = RESORT.buildings.filter(({ outline }) =>
            points(outline).some(({ x, y }) => onBuenaVista(x, y)),
        );
        const curve = monorailCurve(RESORT);
        const spots = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.1));
        const high = near.filter(
            ({ outline, height }) =>
                height * 1.25 > BEAM_HEIGHT - 0.08 &&
                spots.some(({ x, z }) => insideAny([outline])(x, z)),
        );
        expect(high).toEqual([]);
    });
});

describe('the boards round the works', () => {
    it('stand on the ground on all four sides', () => {
        const boards = alone(addEsplanade);
        const [west, east, north, south] = [4.45, 5.85, -2.95, 3.05];
        const sides = Array.from({ length: 24 }, (_, i) => (i + 0.5) / 24).flatMap((share) => {
            const [x, z] = [west + (east - west) * share, north + (south - north) * share];
            return [
                [x, north - 0.1, 0, 1],
                [x, south + 0.1, 0, -1],
                [west - 0.1, z, 1, 0],
                [east + 0.1, z, -1, 0],
            ] as const;
        });
        const open = sides.filter(([x, z, dx, dz]) =>
            [0.01, 0.15, 0.3].some(
                (y) => !firstHit(boards, new Vector3(x, y, z), new Vector3(dx, 0, dz), 0.2),
            ),
        );
        expect(open).toEqual([]);
    });
});
