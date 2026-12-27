import {
    BoxGeometry,
    BufferGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    SphereGeometry,
    Vector3,
    type CatmullRomCurve3,
} from 'three';

import type { Flat, ResortMap } from '../map/types';
import { addLetter } from './block-letters';
import { addLattice, latticeBents, lowBraces, type Lattice } from './coaster-lattice';
import { circle, placed } from './outline';
import { inLoop, LOOP, pierCoasters } from './pier-coaster';
import { around, type Pieces, type Put } from './pieces';
import { slopes } from './shapes';
import { addFence, addTimber, spaced, type Line } from './timber';

const WHITE = '#eceeea';
const [RED, RIB, DARK] = ['#c4202e', '#8e1620', '#2a1518'];

const PIER_FRAME: Lattice = {
    colour: WHITE,
    gap: 0.78,
    storey: 0.62,
    half: 0.13,
    thick: 0.017,
    splay: 0.035,
};
const SKY_FRAME: Lattice = {
    colour: '#a9c0d4',
    gap: 0.6,
    storey: 0.42,
    half: 0.1,
    thick: 0.014,
    splay: 0,
};

const frames = new WeakMap<
    ResortMap,
    readonly (readonly [ReturnType<typeof latticeBents>, Lattice])[]
>();
function framesOf(map: ResortMap) {
    const known = frames.get(map);
    if (known) return known;
    const { pier, sky } = pierCoasters(map);
    const steady = ({ y }: Vector3, ahead: Vector3) => y > 0.17 && Math.abs(ahead.y) < 0.9;
    const made = [
        [
            latticeBents(map, pier, PIER_FRAME, (at, ahead) => steady(at, ahead) && !inLoop(at)),
            PIER_FRAME,
        ],
        [latticeBents(map, sky, SKY_FRAME, steady), SKY_FRAME],
    ] as const;
    frames.set(map, made);
    return made;
}

// Where a frame with at least one leg holds up either coaster's track.
export const heldAt = (map: ResortMap): readonly Vector3[] =>
    framesOf(map).flatMap(([{ bents }]) =>
        bents.filter(({ legs }) => legs.some(Boolean)).map(({ at }) => at),
    );

interface Tube {
    readonly name: string;
    readonly from: readonly [x: number, z: number];
    readonly to: readonly [x: number, z: number];
    // The lowest the track may be at both ends, which tells it from the track below.
    readonly above: number;
}
export const TUBES: readonly Tube[] = [
    { name: 'the climb from the launch', from: [-26.9, 48.1], to: [-32, 48.73], above: 0.5 },
    { name: 'the bend in the south-west', from: [-31.7, 49.1], to: [-33.9, 47.5], above: 1.9 },
    { name: 'the highest hill', from: [-29.9, 50.45], to: [-25.6, 52.85], above: 2.9 },
];
const RADIUS = 0.21;
const LIFT = 0.09;

// Where along the curve a tube begins and ends.
export function tubeSpan(curve: CatmullRomCurve3, { from, to, above }: Tube): [number, number] {
    const length = curve.getLength();
    const stops = Array.from({ length: Math.ceil(length / 0.08) }, (_, i) => {
        const along = i * 0.08;
        return { along, at: curve.getPointAt(Math.min(1, along / length)) };
    }).filter(({ at }) => at.y > above);
    const nearest = ([x, z]: Tube['from']) =>
        stops.reduce((a, b) =>
            Math.hypot(b.at.x - x, b.at.z - z) < Math.hypot(a.at.x - x, a.at.z - z) ? b : a,
        ).along;
    const [start, end] = [nearest(from), nearest(to)];
    return start < end ? [start, end] : [end, start];
}

// A round shell along a curve, seen from outside, or from within when it is turned inside out.
function shell(
    curve: CatmullRomCurve3,
    [start, end]: readonly [number, number],
    gap: number,
    reach: (ring: number) => number,
    within = false,
): BufferGeometry {
    const length = curve.getLength();
    const [count, sides] = [Math.round((end - start) / gap), 9];
    const rings = Array.from({ length: count + 1 }, (_, i) => {
        const share = (start + ((end - start) * i) / count) / length;
        const ahead = curve.getTangentAt(share);
        const side = new Vector3(ahead.z, 0, -ahead.x).normalize();
        const up = new Vector3().crossVectors(ahead, side);
        const middle = curve.getPointAt(share).addScaledVector(up, LIFT);
        return Array.from({ length: sides }, (__, j) => {
            const angle = (j / sides) * Math.PI * 2;
            return middle
                .clone()
                .addScaledVector(side, Math.cos(angle) * reach(i))
                .addScaledVector(up, Math.sin(angle) * reach(i));
        });
    });
    const corners = rings.slice(1).flatMap((next, i) =>
        next.flatMap((d, j) => {
            const [a, b, c] = [rings[i]?.[j], rings[i]?.[(j + 1) % sides], next[(j + 1) % sides]];
            if (!a || !b || !c) return [];
            return within ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
        }),
    );
    const geometry = new BufferGeometry();
    const flat = corners.flatMap((corner) => corner.toArray());
    geometry.setAttribute('position', new Float32BufferAttribute(flat, 3));
    geometry.computeVertexNormals();
    return geometry;
}

function addTubes(put: Put, curve: CatmullRomCurve3): void {
    for (const tube of TUBES) {
        const span = tubeSpan(curve, tube);
        put(
            shell(curve, span, 0.34, () => RADIUS),
            RED,
            [0, 0, 0],
        );
        put(
            shell(curve, span, 0.6, () => RADIUS - 0.015, true),
            DARK,
            [0, 0, 0],
        );
        const count = Math.round((span[1] - span[0]) / 0.34);
        for (let i = 0; i <= count; i++) {
            const at = span[0] + ((span[1] - span[0]) * i) / count;
            const rib = [
                Math.max(span[0] - 0.02, at - 0.03),
                Math.min(span[1] + 0.02, at + 0.03),
            ] as const;
            put(
                shell(curve, rib, 0.06, () => RADIUS + 0.018),
                i % count ? RIB : DARK,
                [0, 0, 0],
            );
        }
    }
}

const ACROSS = { x: 0.469, z: -0.883 } as const;
// Between the loop, which crosses in front of the sign, and the tube of the highest hill.
export const DISC = {
    x: LOOP.x - ACROSS.x * 0.312,
    z: LOOP.z - ACROSS.z * 0.312,
    y: 2.08,
    radius: 1.16,
} as const;
const DISC_TURN = Math.atan2(ACROSS.x, ACROSS.z);
const SIGN_FACE = 0.022;
const WORDS = [
    { word: 'PIXAR', height: 0.34, base: 0.26, arch: 0.12, step: 0.33 },
    { word: 'PIER', height: 0.36, base: -0.27, arch: 0, step: 0.33 },
] as const;

function addSignWords(pieces: Pieces): void {
    const place = { x: DISC.x, z: DISC.z, turn: DISC_TURN };
    for (const { word, height, base, arch, step } of WORDS) {
        for (const [i, letter] of [...word].entries()) {
            const along = i - (word.length - 1) / 2;
            const drop = arch * (along / ((word.length - 1) / 2)) ** 2;
            const [x, z] = placed(place, [[along * step, SIGN_FACE + 0.005]]);
            const put = pieces.group(x ?? 0, z ?? 0, 1, { turn: DISC_TURN, base: DISC.y });
            addLetter(put, letter, base - drop, { colour: RED, height, thick: 0.075, deep: 0.03 });
        }
    }
}

// The yellow ball with a blue band and a red star.
function addBall(put: Put): void {
    const [y, z] = [-0.58, SIGN_FACE];
    const disc = (radius: number, thick: number) =>
        new CylinderGeometry(radius, radius, thick, 20).rotateX(Math.PI / 2);
    put(disc(0.25, 0.02), '#f2c51f', [0, y, z]);
    put(new BoxGeometry(0.47, 0.17, 0.01), '#2456a6', [0, y, z + 0.01]);
    around(5, (angle) => {
        const ray = new CylinderGeometry(0, 0.075, 0.17, 3).scale(1, 1, 0.12);
        const at = [Math.sin(angle) * 0.075, y + Math.cos(angle) * 0.075, z + 0.018] as const;
        put(ray, '#d8242c', at, (point) => {
            point.rotation.z = -angle;
        });
    });
}

// The great round sign behind the loop, ringed with bulbs.
function addLoopSign(pieces: Pieces): void {
    const put = pieces.group(DISC.x, DISC.z, 1, { turn: DISC_TURN, base: DISC.y });
    const { radius, y } = DISC;
    const disc = (wide: number, thick: number) =>
        new CylinderGeometry(wide, wide, thick, 36).rotateX(Math.PI / 2);
    put(disc(radius, 0.04), '#b9782a', [0, 0, 0]);
    put(disc(radius - 0.12, 0.04), '#ecc98c', [0, 0, 0.004]);
    around(32, (angle) => {
        const reach = radius - 0.06;
        const at = [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.016] as const;
        put(new BoxGeometry(0.05, 0.05, 0.02), '#fff2c4', at);
    });
    addBall(put);
    addSignWords(pieces);
    for (const x of [-0.5, 0.5])
        put(new BoxGeometry(0.05, y + 0.1, 0.05), WHITE, [x, -y / 2, -0.055]);
}

// Two tall posts hold each side of the loop, clear of the train that runs round it.
function addLoopPosts(put: Put): void {
    const { x, z, foot, radius } = LOOP;
    for (const [along, across] of [
        [-1.3, 0.3],
        [-1.3, -0.3],
        [1.3, 0.3],
        [1.3, -0.3],
    ] as const) {
        const [px, pz] = [
            x - 0.883 * along + ACROSS.x * across,
            z - 0.469 * along + ACROSS.z * across,
        ];
        const top = foot + radius * 1.3;
        addTimber(put, WHITE, [px, 0, pz], [px, top, pz], 0.045);
        const [ix, iz] = [x - 0.883 * along * 0.83, z - 0.469 * along * 0.83];
        addTimber(put, WHITE, [px, top, pz], [ix, foot + radius, iz], 0.03);
    }
    for (const across of [0.2, -0.2]) {
        const [px, pz] = [x + ACROSS.x * across, z + ACROSS.z * across];
        addTimber(put, WHITE, [px, 0, pz], [px, foot - 0.05, pz], 0.045);
    }
}

export const LAUNCH = { from: [-15.1, 46.68], to: [-26.1, 48.03] } as const;
const launchLine = (aside: number, y: number, back = 0): Line => {
    const [[x0, z0], [x1, z1]] = [LAUNCH.from, LAUNCH.to];
    const length = Math.hypot(x1 - x0, z1 - z0);
    const [ax, az] = [(x1 - x0) / length, (z1 - z0) / length];
    return [
        [x0 - az * aside, y, z0 + ax * aside],
        [x1 - az * aside - ax * back, y, z1 + ax * aside - az * back],
    ];
};

// The grey walk that mechanics use beside the launch, with boulders in the water next to it.
function addLaunchWalk(put: Put): void {
    const [start, end] = launchLine(0.19, 0.1);
    if (!start || !end) return;
    addTimber(put, '#9aa0a4', start, end, 0.11, 0.02);
    addFence(put, launchLine(0.24, 0.11), { colour: WHITE, height: 0.12, gap: 0.42, thick: 0.01 });
    for (const [x, , z] of spaced(launchLine(0.19, 0.1), 0.6)) {
        put(new BoxGeometry(0.03, 0.09, 0.03), '#6f757a', [x, 0.045, z]);
    }
    spaced(launchLine(0.4, 0), 0.62).forEach(([x, , z], i) => {
        const size = 0.09 + 0.05 * Math.abs(Math.sin(i * 2.4));
        put(
            new SphereGeometry(size, 6, 4),
            i % 3 ? '#b9b4aa' : '#a39d92',
            [x, 0.03, z - 0.06 * Math.sin(i * 1.7)],
            (rock) => {
                rock.rotation.set(i, i * 2.1, 0);
                rock.scale.set(1.2, 0.8, 1);
            },
        );
    });
}

export const STATION = { x: -14.05, z: 50.02, turn: -0.12 } as const;
const STATION_POSTS = [-0.75, -0.25, 0.25, 0.75].flatMap((z) => [
    [-0.42, z] as const,
    [0.42, z] as const,
]);

// An open steel shed with a bright red roof over the straight where riders board.
function addStation(pieces: Pieces): void {
    const put = pieces.group(STATION.x, STATION.z, 1, { turn: STATION.turn });
    for (const [x, z] of STATION_POSTS) {
        put(new BoxGeometry(0.035, 0.72, 0.035), '#5a5e66', [x, 0.36, z]);
    }
    put(new BoxGeometry(1.02, 0.05, 1.72), '#7a4a34', [0, 0.72, 0]);
    put(slopes(1.12, 0.2, 1.8, 0.4), '#d0343e', [0, 0.84, 0]);
    put(new BoxGeometry(0.34, 0.12, 0.7), WHITE, [0, 0.98, 0]);
    put(slopes(0.42, 0.12, 0.8, 0.2), '#d0343e', [0, 1.1, 0]);
    // The painted wall behind the platform
    for (const [i, colour] of ['#2f6fae', '#e8b428', '#c4202e', '#2f6fae'].entries()) {
        put(new BoxGeometry(0.02, 0.3, 0.36), colour, [0.47, 0.3, -0.54 + i * 0.36]);
    }
}

export function addIncredicoaster(pieces: Pieces, map: ResortMap): void {
    const put = pieces.group(0, 0);
    for (const [frame, lattice] of framesOf(map)) addLattice(put, frame, lattice);
    addTubes(put, pierCoasters(map).pier);
    addLoopPosts(put);
    addLoopSign(pieces);
    addLaunchWalk(put);
    addStation(pieces);
}

export function coasterFootprints(map: ResortMap): readonly Flat[] {
    const [sin, cos] = [Math.sin(STATION.turn), Math.cos(STATION.turn)];
    const posts = STATION_POSTS.map(([x, z]) =>
        circle(STATION.x + x * cos + z * sin, STATION.z - x * sin + z * cos, 0.08),
    );
    const legs = framesOf(map).flatMap(([{ bents }]) =>
        bents.flatMap(({ legs: pair }) =>
            pair.flatMap((leg) => {
                const foot = leg?.on(0);
                return foot ? [circle(foot.x, foot.z, 0.09)] : [];
            }),
        ),
    );
    const braced = framesOf(map)
        .flatMap(([frame, lattice]) => lowBraces(frame, lattice))
        .map(([a, b]) => {
            const out = b.clone().sub(a).normalize().multiplyScalar(0.05);
            const near = [a.x - out.z, a.z + out.x, b.x - out.z, b.z + out.x];
            return [...near, b.x + out.z, b.z - out.x, a.x + out.z, a.z - out.x];
        });
    const strip = [...launchLine(0.3, 0), ...launchLine(-0.14, 0).toReversed()];
    return [...posts, ...legs, ...braced, strip.flatMap(([x, , z]) => [x, z])];
}
