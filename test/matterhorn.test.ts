import { Box3, InstancedMesh, Matrix4, Ray, Triangle, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';
import { evenPace } from '../page/scene/even-pace';
import { createUniforms } from '../page/scene/materials';
import { CAVES, matterhornGeometry, mouthOf } from '../page/scene/matterhorn';
import { addMatterhornDetails, trackPosts } from '../page/scene/matterhorn-details';
import { FOOT, rockAt } from '../page/scene/matterhorn-rock';
import { MATTERHORN_SLEDS, SLED } from '../page/scene/matterhorn-sleds';
import {
    MATTERHORN_SIDES,
    isOutside,
    matterhornCurve,
    metresUp,
} from '../page/scene/matterhorn-track';
import { createTracks } from '../page/scene/tracks';
import { createWhirls } from '../page/scene/whirl';
import { WHIRLS } from '../page/scene/whirling-rides';
import { RESORT } from './map-fixture';
import { partsOf } from './parts';

const curves = MATTERHORN_SIDES.map((side) => ({ side, curve: evenPace(matterhornCurve(side)) }));
const spots = (side: (typeof MATTERHORN_SIDES)[number], gap = 0.1) => {
    const curve = evenPace(matterhornCurve(side));
    const long = curve.getLength();
    const count = Math.ceil(long / gap);
    return Array.from({ length: count }, (_, i) => ({
        along: (i / count) * long,
        at: curve.getPointAt(i / count),
        ahead: curve.getTangentAt(i / count),
    }));
};
const height = metresUp;
const flatly = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

// Published as 2,037 and 2,134 feet, here in map units.
const REAL_LENGTH = { tomorrow: 62.1, fantasy: 65 } as const;

describe.each(curves)('the $side track of the Matterhorn', ({ side, curve }) => {
    const track = spots(side);

    it('is one closed circuit as long as the real one', () => {
        expect(curve.closed).toBe(true);
        expect(Math.abs(curve.getLength() / REAL_LENGTH[side] - 1)).toBeLessThan(0.03);
    });

    it('never turns back or kinks', () => {
        track.forEach(({ ahead, along }, i) => {
            const next = track[(i + 1) % track.length]?.ahead ?? ahead;
            expect(ahead.angleTo(next), `at ${along}`).toBeLessThan(0.62);
        });
    });

    it('climbs once, by its lift, and runs down to the water and the station', () => {
        const heights = track.map(({ at }) => height(at.y));
        const top = heights.indexOf(Math.max(...heights));
        expect(heights[top]).toBeGreaterThan(15);
        expect(heights[top]).toBeLessThan(21);
        expect(track[top]?.along).toBeLessThan(curve.getLength() * 0.3);
        // Coasting, it never rises by more than its speed can carry it
        let lowest = Infinity;
        heights.slice(top).forEach((up) => {
            lowest = Math.min(lowest, up);
            expect(up - lowest).toBeLessThan(2.2);
        });
        expect(Math.max(...heights.slice(-8), ...heights.slice(0, 30))).toBeLessThan(0.7);
    });

    it('never sinks into the ground', () => {
        const sunk = track.filter(({ at }) => metresUp(at.y) < 0.05);
        expect(sunk.map(({ along }) => along)).toEqual([]);
    });

    it('has no slope steeper than a bobsled run', () => {
        for (const { ahead, along } of track)
            expect(Math.abs(ahead.y), `at ${along}`).toBeLessThan(0.62);
    });
});

describe('the two tracks of the Matterhorn', () => {
    it('cross with room for a sled between them', () => {
        const all = curves.flatMap(({ side, curve }) =>
            spots(side).map((spot) => ({ ...spot, side, long: curve.getLength() })),
        );
        all.forEach((a, i) => {
            for (const b of all.slice(i + 1)) {
                const apart = Math.abs(a.along - b.along);
                if (a.side === b.side && Math.min(apart, a.long - apart) < 0.9) continue;
                const [flat, up] = [
                    Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z),
                    Math.abs(a.at.y - b.at.y),
                ];
                if (flat < 0.1)
                    expect(up, `${a.side} ${a.along} and ${b.side} ${b.along}`).toBeGreaterThan(
                        SLED.high,
                    );
            }
        });
    });

    it('leave no odd pieces to the other coasters', () => {
        const near = RESORT.coasters.filter((line) =>
            line.some(
                (x, i) =>
                    i % 2 === 0 &&
                    Math.hypot(x - 10.7, (line[i + 1] ?? 0) + 44.1) < 4 &&
                    (line[i + 1] ?? 0) > -50,
            ),
        );
        expect(near).toEqual([]);
        expect(createTracks(RESORT, createUniforms()).object.children.length).toBeGreaterThan(5);
    });
});

describe('the rock of the Matterhorn', () => {
    const position = matterhornGeometry().getAttribute('position');
    const corner = (i: number) =>
        new Vector3().fromBufferAttribute(position, i).add(new Vector3(FOOT[0], 0, FOOT[1]));
    const faces = Array.from({ length: position.count / 3 }, (_, i) => {
        const face = new Triangle(corner(i * 3), corner(i * 3 + 1), corner(i * 3 + 2));
        return { face, box: new Box3().setFromPoints([face.a, face.b, face.c]) };
    });
    const linings = partsOf((pieces) => addMatterhornDetails(pieces.group(0, 0)))
        .flatMap((part) => part.faces)
        .map((face) => ({ face, box: new Box3().setFromPoints([face.a, face.b, face.c]) }));
    const nearest = new Vector3();
    // Whether any rock looks up or down on a place from right above or below it
    const between = (x: number, z: number, low: number, high: number, all = faces) =>
        all.some(({ face, box }) => {
            if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) return false;
            if (box.max.y < low || box.min.y > high) return false;
            const down = new Ray(new Vector3(x, high, z), new Vector3(0, -1, 0));
            const hit = down.intersectTriangle(face.a, face.b, face.c, false, nearest);
            return hit !== null && hit.y >= low;
        });
    // How far each spot is from where its track goes in or out of the rock
    const toMouth = (side: (typeof MATTERHORN_SIDES)[number], along: number) => {
        let away = 0;
        while (
            away < 2 &&
            [away, -away].every((step) => isOutside(side, along + step) === isOutside(side, along))
        )
            away += 0.05;
        return away;
    };

    // Sleds may be seen, and the sky looked into, through the mouth of a cave
    const mouths = CAVES.map(mouthOf);
    const byCave = (x: number, z: number) =>
        mouths.some((mouth) => Math.hypot(mouth.x - x, mouth.z - z) < 0.2);

    // Nor is there any rock across the ends of a tunnel, whatever runs underneath
    const ends = MATTERHORN_SIDES.flatMap((side) =>
        spots(side, 0.05).filter(({ along }) => toMouth(side, along) < 0.3),
    );
    const byEnd = (x: number, y: number, z: number, reach: number) =>
        ends.some(({ at }) => at.y > y && Math.hypot(at.x - x, at.z - z) < reach);

    it.each(MATTERHORN_SIDES)(
        'leaves room for the sleds all along the %s track in sight',
        (side) => {
            const struck = spots(side, 0.05).filter(({ at, along }) => {
                if (!isOutside(side, along) && toMouth(side, along) > 0.3) return false;
                const room = new Box3(at.clone(), at.clone().setY(at.y + SLED.high)).expandByScalar(
                    0.04,
                );
                return faces.some(
                    ({ face, box }) =>
                        box.intersectsBox(room) &&
                        [0.03, 0.075, 0.12].some((up) => {
                            const middle = at.clone().setY(at.y + up);
                            return (
                                face.closestPointToPoint(middle, nearest).distanceTo(middle) < 0.038
                            );
                        }),
                );
            });
            expect(struck.map(({ along }) => along)).toEqual([]);
        },
    );

    it.each(MATTERHORN_SIDES)('covers the whole %s track where it is out of sight', (side) => {
        for (const { at, along } of spots(side)) {
            const above = rockAt(at.x, at.z) - at.y;
            if (isOutside(side, along)) expect(above, `open at ${along}`).toBeLessThan(0.02);
        }
        const bare = spots(side).filter(
            ({ at, along }) =>
                !isOutside(side, along) &&
                toMouth(side, along) > 0.3 &&
                !byCave(at.x, at.z) &&
                !byEnd(at.x, at.y + 0.2, at.z, 0.1) &&
                !between(at.x, at.z, at.y + 0.1, 7, [...faces, ...linings]),
        );
        expect(bare.map(({ along }) => along)).toEqual([]);
    });

    it('holds up all of the track that runs above the ground', () => {
        const posts = trackPosts();
        for (const side of MATTERHORN_SIDES) {
            const loose = spots(side, 0.05).filter(
                ({ at, along }) =>
                    isOutside(side, along) &&
                    toMouth(side, along) > 0.1 &&
                    at.y - Math.max(0, rockAt(at.x, at.z)) > 0.14 &&
                    !posts.some((post) => post.at.distanceTo(at) < 0.4),
            );
            expect(loose.map(({ along }) => along)).toEqual([]);
        }
        const all = MATTERHORN_SIDES.flatMap((side) => spots(side, 0.05));
        const struck = posts.filter(({ at }) =>
            all.some((spot) => spot.at.y < at.y - 0.06 && flatly(spot.at, at) < 0.07),
        );
        expect(struck).toEqual([]);
    });

    it('keeps the dark walls of the tunnels inside the rock', () => {
        const dark = partsOf((pieces) => addMatterhornDetails(pieces.group(0, 0)))
            .filter(({ colour }) => colour === 'painted')
            .flatMap((part) => part.faces.flatMap(({ a, b, c }) => [a, b, c]));
        const proud = dark.filter(({ x, y, z }) => y - rockAt(x, z) > 0.1);
        expect(proud).toEqual([]);
    });

    it('has no gap to see through beside the open track', () => {
        const all = [...faces, ...linings];
        const gaps: string[] = [];
        for (let x = 8; x < 13.4; x += 0.05)
            for (let z = -46.8; z < -41; z += 0.05) {
                if (byCave(x, z)) continue;
                const around = [-0.12, 0, 0.12].flatMap((dx) =>
                    [-0.12, 0, 0.12].map((dz) => rockAt(x + dx, z + dz)),
                );
                if (Math.min(...around) < 0.06 || between(x, z, -0.2, 7, all)) continue;
                if (byEnd(x, -1, z, 0.2)) continue;
                gaps.push(`${x.toFixed(2)},${z.toFixed(2)}`);
            }
        expect(gaps).toEqual([]);
    });
});

describe('the bobsleds', () => {
    const rides = createWhirls([MATTERHORN_SLEDS], createUniforms());
    const part = (name: string) => {
        const mesh = rides.object.getObjectByName(name);
        if (!(mesh instanceof InstancedMesh)) throw new Error(`No ${name}`);
        return mesh;
    };
    const { long, trains, apart } = SLED;
    const placesAt = (seconds: number) => {
        rides.move(seconds);
        const hulls = part('bobsleds');
        return Array.from({ length: hulls.count }, (_, i) => {
            const matrix = new Matrix4();
            hulls.getMatrixAt(i, matrix);
            return matrix;
        });
    };
    const middle = (matrix: Matrix4) => new Vector3().setFromMatrixPosition(matrix);

    it('run on both tracks, in pairs of the same colour, with several colours about', () => {
        expect(WHIRLS).toContain(MATTERHORN_SLEDS);
        expect(part('bobsleds').count).toBe(MATTERHORN_SIDES.length * trains * 2);
        const { colours = [] } = MATTERHORN_SLEDS.parts[0] ?? {};
        colours.forEach((colour, i) => expect(colour).toBe(colours[i - (i % 2)]));
        expect(new Set(colours).size).toBe(3);
        expect(colours[0]).not.toBe(colours[2]);
    });

    it('keep a safe way behind each other and beside the other track', () => {
        for (let at = 0; at < 80; at += 0.4) {
            const places = placesAt(at).map(middle);
            places.forEach((here, i) => {
                places.slice(i + 1).forEach((there, j) => {
                    const coupled = i % 2 === 0 && j === 0;
                    const gap = here.distanceTo(there);
                    if (coupled) {
                        expect(gap).toBeGreaterThan(long * 0.9);
                        expect(gap).toBeLessThan(apart * 1.04);
                    } else expect(gap, `${i} and ${i + j + 1} at ${at}`).toBeGreaterThan(0.12);
                });
            });
            for (let i = 2; i < places.length; i += 2) {
                if (i === trains * 2) continue;
                const [front, behind] = [places[i - 2], places[i]];
                if (front && behind && Math.abs(front.y - behind.y) < 0.1)
                    expect(front.distanceTo(behind)).toBeGreaterThan(long * 1.2);
            }
        }
    });

    it('go nose first, without a jump', () => {
        let before = placesAt(30);
        for (let at = 30 + 1 / 30; at < 95; at += 1 / 30) {
            const after = placesAt(at);
            after.forEach((matrix, i) => {
                const from = before[i];
                if (!from) return;
                const step = middle(matrix).sub(middle(from));
                expect(step.length()).toBeLessThan(0.12);
                expect(step.length()).toBeGreaterThan(0.005);
                const nose = new Vector3(1, 0, 0).transformDirection(matrix);
                expect(step.normalize().dot(nose)).toBeGreaterThan(0.85);
            });
            before = after;
        }
    });

    it('wait empty and nose to tail at their platforms while the ride is closed', () => {
        const ride = RIDES.find(({ name }) => name === MATTERHORN_SLEDS.ride);
        rides.show([{ id: ride?.id ?? '', kind: 'closed' }]);
        const all = (name: string) =>
            Array.from({ length: part(name).count }, (_, i) => {
                const matrix = new Matrix4();
                part(name).getMatrixAt(i, matrix);
                return matrix;
            });
        const waiting = all('bobsleds').map((matrix) => middle(matrix));
        expect(all('bobsled riders').every((matrix) => matrix.determinant() === 0)).toBe(true);
        expect(all('bobsled seats').every((matrix) => matrix.determinant() !== 0)).toBe(true);
        for (const { y } of waiting) expect(metresUp(y)).toBeLessThan(0.7);
        waiting.forEach((here, i) => {
            for (const there of waiting.slice(i + 1))
                expect(here.distanceTo(there)).toBeGreaterThan(long);
        });
        waiting.forEach((here, i) => {
            const ahead = waiting[i - 1];
            if (ahead && i % (trains * 2)) expect(here.distanceTo(ahead)).toBeLessThan(0.4);
        });
        rides.show([{ id: ride?.id ?? '', kind: 'open' }]);
    });
});
