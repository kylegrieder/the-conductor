import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { FLOOR, FLOOR_MIDDLE, PADS } from './cars-rides';
import { contains, edgeDistance, ring } from './outline';
import type { Put } from './pieces';
import { shift, spin, type Whirl } from './whirl';

const TURN = Math.PI * 2;
const WHITE = '#f6f3ee';

type Spot = readonly [x: number, z: number];
interface Circle {
    readonly x: number;
    readonly z: number;
    readonly radius: number;
}

// The way round a chain of circles that touch, changing direction from each one to the next.
interface Arc extends Circle {
    readonly from: number;
    // Negative for the other way round.
    readonly sweep: number;
}
const toward = (a: Circle, b: Circle) => Math.atan2(b.x - a.x, b.z - a.z);
const padCircle = (pad: number, radius: number): Circle => {
    const [x, z] = PADS[pad] ?? [0, 0];
    return { x, z, radius };
};

const [WEST, SOUTH_WEST] = [padCircle(0, 0.645), padCircle(1, 0.645)];
const [SOUTH, EAST, MIDDLE] = [padCircle(2, 0.495), padCircle(3, 0.47), padCircle(4, 0.36)];
const acrossMiddle = (() => {
    const [a, b] = [toward(MIDDLE, SOUTH), toward(MIDDLE, EAST)];
    return (((b - a) % TURN) + TURN) % TURN;
})();
export const LANES: readonly (readonly Arc[])[] = [
    [
        { ...WEST, from: toward(WEST, SOUTH_WEST), sweep: TURN },
        { ...SOUTH_WEST, from: toward(SOUTH_WEST, WEST), sweep: -TURN },
    ],
    [
        { ...SOUTH, from: toward(SOUTH, MIDDLE), sweep: -TURN },
        { ...MIDDLE, from: toward(MIDDLE, SOUTH), sweep: acrossMiddle },
        { ...EAST, from: toward(EAST, MIDDLE), sweep: -TURN },
        { ...MIDDLE, from: toward(MIDDLE, EAST), sweep: TURN - acrossMiddle },
    ],
];
const longOf = ({ radius, sweep }: Arc) => radius * Math.abs(sweep);
const laneLength = (lane: readonly Arc[]) => lane.reduce((sum, arc) => sum + longOf(arc), 0);

// The middle of the circle it is on, its side of that circle, and which way it goes round.
interface OnLane {
    x: number;
    z: number;
    turn: number;
    way: number;
    // How far round this circle it has come.
    since: number;
}
function onLane(lane: readonly Arc[], length: number, along: number, out: OnLane): void {
    let left = ((along % length) + length) % length;
    for (const arc of lane) {
        const long = longOf(arc);
        if (left <= long) {
            const way = Math.sign(arc.sweep);
            const angle = arc.from + (left / arc.radius) * way;
            out.x = arc.x + Math.sin(angle) * arc.radius;
            out.z = arc.z + Math.cos(angle) * arc.radius;
            out.turn = way > 0 ? angle : angle + Math.PI;
            out.way = way;
            out.since = left;
            return;
        }
        left -= long;
    }
}

const TRACTOR_SPEED = 0.62;
const HITCH = 0.085;
const spot: OnLane = { x: 0, z: 0, turn: 0, way: 1, since: 0 };
const SWUNG = 0.55;

// Little tractors that whip a trailer of riders from one turntable to the next.
function tractor(put: Put): void {
    put(new BoxGeometry(0.1, 0.045, 0.05), '#b9553c', [0.01, 0.075, 0]);
    put(new BoxGeometry(0.04, 0.06, 0.07), '#8f4030', [-0.03, 0.1, 0]);
    put(new CylinderGeometry(0.006, 0.006, 0.05, 5), '#4a4038', [0.035, 0.12, 0]);
    for (const side of [-0.024, 0.024])
        put(new SphereGeometry(0.014, 7, 5), WHITE, [0.055, 0.085, side]);
    for (const [x, size] of [
        [-0.03, 0.04],
        [0.04, 0.022],
    ] as const)
        put(new CylinderGeometry(size, size, 0.1, 9).rotateX(Math.PI / 2), '#2e2a2a', [
            x,
            size + 0.018,
            0,
        ]);
}

function trailer(put: Put): void {
    put(new BoxGeometry(0.13, 0.03, 0.1), '#8a6a4a', [-0.1, 0.055, 0]);
    for (const side of [-0.047, 0.047])
        put(new BoxGeometry(0.13, 0.05, 0.008), '#a5825a', [-0.1, 0.085, side]);
    put(new BoxGeometry(0.01, 0.075, 0.1), '#a5825a', [-0.165, 0.095, 0]);
    put(new BoxGeometry(0.04, 0.02, 0.08), '#4a3d38', [-0.12, 0.08, 0]);
    put(new BoxGeometry(0.05, 0.008, 0.012), '#4a4038', [-0.015, 0.055, 0]);
    put(
        new CylinderGeometry(0.022, 0.022, 0.115, 8).rotateX(Math.PI / 2),
        '#2e2a2a',
        [-0.1, 0.04, 0],
    );
}

const ON_LANES = [11, 7] as const;
function jamboree(which: 0 | 1): Whirl {
    const lane = LANES[which] ?? [];
    const length = laneLength(lane);
    const count = ON_LANES[which];
    const middle: Spot = which ? [-0.4, 29.45] : [-2.2, 28.68];
    const alongOf = (i: number, turned: number) => (i / count) * length + turned * TRACTOR_SPEED;
    return {
        ride: "Mater's Jingle Jamboree",
        at: middle,
        reach: 1.7,
        top: 0.1,
        cycle: { run: 84, rest: 24, ramp: 5 },
        into: which ? 48 : 14,
        parts: [
            {
                name: 'tractors',
                count,
                draw: tractor,
                pose(out, i, { turned }) {
                    onLane(lane, length, alongOf(i, turned), spot);
                    shift(out, spot.x - middle[0], 0.045, spot.z - middle[1]);
                    spin(out, spot.turn);
                },
            },
            {
                name: 'trailers',
                count,
                draw: trailer,
                pose(out, i, { turned, power }) {
                    const along = alongOf(i, turned) - HITCH;
                    onLane(lane, length, along, spot);
                    // Each circle turns the other way from the last, and whips the trailer across
                    const across = Math.min(spot.since / SWUNG, 1);
                    const whip = across * across * (3 - 2 * across) * 2 - 1;
                    const swing = 0.36 * power * whip * spot.way;
                    shift(out, spot.x - middle[0], 0.045, spot.z - middle[1]);
                    spin(out, spot.turn + swing);
                },
            },
        ],
    };
}

const ANGLES = 72;
// How far the floor reaches from its middle at each angle, less the length of a car, smoothed.
const REACHES: readonly number[] = (() => {
    const floor = ring(FLOOR.flat());
    const [cx, cz] = FLOOR_MIDDLE;
    const raw = Array.from({ length: ANGLES }, (_, i) => {
        const angle = (i / ANGLES) * TURN;
        let far = 0;
        while (contains(floor, cx + Math.sin(angle) * far, cz + Math.cos(angle) * far)) far += 0.02;
        while (
            far > 0 &&
            (edgeDistance(floor, cx + Math.sin(angle) * far, cz + Math.cos(angle) * far) < 0.2 ||
                !contains(floor, cx + Math.sin(angle) * far, cz + Math.cos(angle) * far))
        )
            far -= 0.02;
        return far;
    });
    const near = (i: number, wide: number) =>
        Array.from({ length: 2 * wide + 1 }, (_, j) => raw[(i + j - wide + ANGLES) % ANGLES] ?? 0);
    const lowest = raw.map((_, i) => Math.min(...near(i, 3)));
    return lowest.map((_, i) => {
        const around = near(i, 3).map((__, j) => lowest[(i + j - 3 + ANGLES) % ANGLES] ?? 0);
        return around.reduce((sum, each) => sum + each, 0) / around.length;
    });
})();
function reachAt(angle: number): number {
    const at = ((((angle / TURN) % 1) + 1) % 1) * ANGLES;
    const [i, share] = [Math.floor(at), at % 1];
    const [from, to] = [REACHES[i % ANGLES] ?? 0, REACHES[(i + 1) % ANGLES] ?? 0];
    return from + (to - from) * share;
}

const [OUTER, INNER] = [12, 8];
export const DANCERS = OUTER + INNER;
// A slow glide with a whole spin on the spot every so often, one ring after the other.
const SPIN_EVERY = 16;
function flourish(seconds: number): number {
    const into = Math.min((seconds % SPIN_EVERY) / 3.4, 1);
    return into * into * (3 - 2 * into) * TURN;
}

const poseDancer: Whirl['parts'][number]['pose'] = (out, i, { turned }) => {
    const inner = i >= OUTER;
    const [n, count, way] = inner ? [i - OUTER, INNER, -1] : [i, OUTER, 1];
    const angle = (n / count) * TURN + way * turned * 0.17;
    const breath = 0.05 * Math.sin(turned * 0.8 + (n % 2) * Math.PI);
    const out2 = reachAt(angle) * (inner ? 0.46 + breath * 0.8 : 0.93 + breath);
    shift(out, Math.sin(angle) * out2, 0.024, Math.cos(angle) * out2);
    const swing = 0.4 * Math.sin(turned * 0.8 + n);
    const around = flourish(turned + (inner ? SPIN_EVERY / 2 : 0));
    spin(out, angle + (inner ? Math.PI : 0) + swing + way * around);
};

// A small round car with its hood down.
function roadster(put: Put): void {
    put(new BoxGeometry(0.22, 0.045, 0.11), WHITE, [0, 0.055, 0]);
    put(new SphereGeometry(0.055, 9, 5).scale(1.1, 0.55, 0.95), WHITE, [0.085, 0.075, 0]);
    put(new SphereGeometry(0.055, 9, 5).scale(1, 0.6, 0.95), WHITE, [-0.085, 0.075, 0]);
    put(new BoxGeometry(0.09, 0.012, 0.085), '#5a4a42', [-0.01, 0.08, 0]);
    put(new BoxGeometry(0.008, 0.05, 0.095), '#c4dce6', [0.045, 0.1, 0], (glass) => {
        glass.rotation.z = 0.3;
    });
    put(new BoxGeometry(0.045, 0.022, 0.1), '#e8dcc0', [-0.07, 0.108, 0]);
    for (const x of [-0.07, 0.07])
        put(new CylinderGeometry(0.03, 0.03, 0.118, 9).rotateX(Math.PI / 2), '#2a2a2c', [
            x,
            0.03,
            0,
        ]);
    for (const side of [-0.036, 0.036])
        put(new SphereGeometry(0.013, 6, 4), '#fff6d8', [0.135, 0.068, side]);
}

const PAINTS = ['#3f7fc0', '#c8342f', '#58b5a4', '#e6b04a', '#f0ece2', '#d9709a', '#7a9a4a'];
const luigi: Whirl = {
    ride: "Luigi's Joy to the Whirl",
    at: FLOOR_MIDDLE,
    reach: 2.2,
    top: 0.1,
    cycle: { run: 88, rest: 20, ramp: 4 },
    into: 26,
    parts: [
        {
            name: 'roadsters',
            count: DANCERS,
            draw: roadster,
            colours: Array.from({ length: DANCERS }, (_, i) => PAINTS[i % PAINTS.length] ?? WHITE),
            pose: poseDancer,
        },
    ],
};

export const CARS_WHIRLS: readonly Whirl[] = [jamboree(0), jamboree(1), luigi];
