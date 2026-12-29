import { BoxGeometry, CatmullRomCurve3, Vector3 } from 'three';

import { evenPace } from './even-pace';
import type { Put } from './pieces';
import { band } from './shapes';
import { addBents, beside, raise, type Line, type Point } from './timber';

interface Run {
    // The height at each end, which the map does not have.
    readonly climb: readonly [from: number, to: number];
    readonly line: readonly (readonly [x: number, z: number])[];
    // Inside the rock or the ride building, where only the train goes.
    readonly hidden?: true;
    // On a ledge of rock instead of a trestle.
    readonly ledge?: true;
}

const run = (climb: Run['climb'], ...flat: readonly number[]): Run => ({
    climb,
    line: flat.flatMap((x, i) => (i % 2 ? [] : [[x, flat[i + 1] ?? 0] as const])),
});
const tunnel = (...args: Parameters<typeof run>): Run => ({ ...run(...args), hidden: true });

// Big Thunder Mountain Railroad as it is mapped, each run starting where the last one ends.
const RUNS: readonly Run[] = [
    // Through the station and up into the mountain
    run([0.34, 0.2], -11, -38.8, -11.4, -39.5),
    run([0.2, 0.2], -11.4, -39.5, -13.4, -40.5),
    run([0.2, 0.06], -13.4, -40.5, -14, -40.5),
    // Under the ground, then up inside the wall of bones
    tunnel([0.06, -0.26], -14, -40.5, -14.3, -40.6, -14.4, -40.8),
    tunnel([-0.26, -0.24], -14.4, -40.8, -14.2, -41.1, -13.4, -41.4),
    tunnel([-0.24, 0.44], -13.4, -41.4, -13.2, -41.9, -13.1, -42.3),
    run([0.44, 0.86], -13.1, -42.3, -13.1, -42.8, -13, -44.2),
    tunnel([0.86, 1], -13, -44.2, -12.9, -46.6),
    // The highest curve, round the north shoulder
    run(
        [1, 1.12],
        -12.9,
        -46.6,
        -12.8,
        -48.1,
        -12.7,
        -48.4,
        -12.4,
        -48.5,
        -12.1,
        -48.6,
        -11.7,
        -48.3,
        -11.6,
        -48,
    ),
    run(
        [1.12, 0.84],
        -11.6,
        -48,
        -11.7,
        -47.4,
        -11.8,
        -46.7,
        -12,
        -46.1,
        -11.9,
        -45.3,
        -11.8,
        -45.1,
    ),
    run([0.84, 0.62], -11.8, -45.1, -11.4, -44.9, -11, -44.8, -10.7, -44.9, -10.2, -45.4),
    run([0.62, 0.26], -10.2, -45.4, -9.8, -46.2, -9.5, -47, -9.6, -48.1),
    run(
        [0.26, 0.14],
        -9.6,
        -48.1,
        -9.5,
        -48.6,
        -8.8,
        -49.2,
        -8.5,
        -49.3,
        -8,
        -49.1,
        -7.8,
        -48.9,
        -7.7,
        -48.5,
        -7.8,
        -48,
    ),
    run([0.14, 0.12], -7.8, -48, -8.4, -46, -8.4, -45.6),
    tunnel(
        [0.12, 0.42],
        -8.4,
        -45.6,
        -8.4,
        -44.4,
        -7.9,
        -43,
        -7.8,
        -42.3,
        -8,
        -41.9,
        -8.7,
        -41.9,
        -9,
        -42.2,
        -9.2,
        -43.4,
    ),
    // Up the east side and down into the helix
    run([0.42, 0.86], -9.2, -43.4, -9.4, -44.3, -10, -46.7),
    run(
        [0.86, 0.8],
        -10,
        -46.7,
        -10.2,
        -47.7,
        -10.1,
        -48.1,
        -9.8,
        -48.4,
        -9.4,
        -48.5,
        -9,
        -48.3,
        -8.9,
        -48,
    ),
    run([0.8, 0.46], -8.9, -48, -8.8, -47.4, -9, -46.7),
    run([0.46, 0.34], -9, -46.7, -10.1, -43.6),
    run(
        [0.34, 0.09],
        -10.1,
        -43.6,
        -10.5,
        -43.2,
        -10.9,
        -43.2,
        -11.2,
        -43.4,
        -11.3,
        -43.7,
        -11.3,
        -44,
        -11,
        -44.3,
        -10.8,
        -44.4,
        -10.4,
        -44.3,
    ),
    run(
        [0.09, 0.09],
        -10.4,
        -44.3,
        -10.1,
        -44.2,
        -10,
        -44.1,
        -10,
        -43.9,
        -10.1,
        -43.2,
        -10.4,
        -42.9,
        -10.7,
        -42.9,
    ),
    run([0.09, 0.36], -10.7, -42.9, -11.4, -43.1, -11.6, -43.5, -11.6, -44.1),
    run([0.36, 0.14], -11.6, -44.1, -11, -46.4),
    run(
        [0.14, 0.14],
        -11,
        -46.4,
        -11,
        -48.2,
        -11.1,
        -49.5,
        -11,
        -50.1,
        -11.1,
        -50.5,
        -11.5,
        -50.7,
        -11.8,
        -50.7,
        -12.1,
        -50.5,
    ),
    tunnel([0.14, 0.62], -12.1, -50.5, -12.2, -50.1, -12.4, -45.1),
    // Down the west side and round over Bear Creek
    run(
        [0.62, 0.62],
        -12.4,
        -45.1,
        -12.4,
        -42.8,
        -12.5,
        -42.5,
        -12.7,
        -42.2,
        -13,
        -42.1,
        -13.4,
        -42.1,
        -13.9,
        -42.5,
    ),
    run([0.62, 0.42], -13.9, -42.5, -14.8, -43.8, -15.4, -44.6),
    run([0.42, 0.42], -15.4, -44.6, -15.6, -44.9, -15.5, -45.4, -15.2, -45.6),
    tunnel([0.42, 0.3], -15.2, -45.6, -15, -45.6, -14.6, -45.6, -14.2, -45.3, -14.1, -44.7),
    {
        ...run([0.3, 0.34], -14.1, -44.7, -14.2, -43.8, -14.4, -42.1, -14.3, -41.7, -14.1, -41.5),
        ledge: true,
    },
    // Over the creek and past the town, back to the station
    run([0.34, 0.5], -14.1, -41.5, -13.5, -41.2, -12.1, -41.5, -11.3, -41.8),
    run(
        [0.5, 0.42],
        -11.3,
        -41.8,
        -11,
        -41.9,
        -10.8,
        -41.8,
        -10.5,
        -41.5,
        -10.3,
        -40.9,
        -9.8,
        -39.6,
    ),
    run([0.42, 0.36], -9.8, -39.6, -9.8, -39.2, -9.9, -38.8, -10.1, -38.6, -10.5, -38.5),
    run([0.36, 0.34], -10.5, -38.5, -11, -38.8),
];
// The track beside the platform, which comes out of the train shed.
const SIDING: readonly Run[] = [
    run([0.2, 0.36], -8.5, -40.1, -9.4, -38.7, -10.5, -38.2, -10.7, -38.2),
    run([0.36, 0.35], -10.7, -38.2, -11.2, -38.45),
    run([0.35, 0.2], -11.2, -38.45, -13.6, -39.7),
    run([0.2, 0.06], -13.6, -39.7, -14, -40.5),
];

const [RAIL, TIES, TIMBER] = ['#6b4236', '#43352c', '#3a2a22'];
const GAUGE = 0.075;
const STEP = 0.24;
// Guests walk under the tracks here, on their way out of the station.
const WAYS_OUT = [
    [-10.75, -38.62, 0.34],
    [-11, -38.32, 0.22],
] as const;

function heightened({ climb: [from, to], line }: Run): Line {
    const gaps = line.map(([x, z], i) => {
        const [px, pz] = line[i - 1] ?? [x, z];
        return Math.hypot(x - px, z - pz);
    });
    const total = gaps.reduce((sum, gap) => sum + gap, 0) || 1;
    let walked = 0;
    return line.map(([x, z], i) => {
        walked += gaps[i] ?? 0;
        return [x, from + ((to - from) * walked) / total, z];
    });
}

const curveThrough = (line: Line, closed: boolean) =>
    new CatmullRomCurve3(
        line.map((point) => new Vector3(...point)),
        closed,
        'centripetal',
    );

// The whole ride, tunnels and all, for its trains to follow.
export function thunderCurve(): CatmullRomCurve3 {
    return curveThrough(
        RUNS.flatMap((part) => heightened(part).slice(1)),
        true,
    );
}

// Whether the train is out of sight there, by the share of the ride's length.
export function thunderHides(share: number): boolean {
    known ??= {
        curve: evenPace(thunderCurve()),
        // The curve's first point is the second of the first run.
        hidden: RUNS.flatMap(({ line, hidden = false }) => line.slice(1).map(() => hidden)),
    };
    const { curve, hidden } = known;
    const at = Math.floor(curve.getUtoTmapping(share, 0) * hidden.length);
    return hidden[(at + 1) % hidden.length] ?? false;
}
let known: { readonly curve: CatmullRomCurve3; readonly hidden: readonly boolean[] } | undefined;

interface Stretch {
    readonly line: Line;
    readonly ledge: boolean;
}

const sampled = (curve: CatmullRomCurve3, from: number, to: number, length: number): Line => {
    const steps = Math.max(2, Math.ceil(length / STEP));
    return Array.from({ length: steps + 1 }, (_, i): Point => {
        const { x, y, z } = curve.getPoint((from + ((to - from) * i) / steps) % 1);
        return [x, y, z];
    });
};

// The runs that can be seen from outside, cut from the very curve that the trains follow.
function visibleRuns(): readonly Stretch[] {
    const curve = thunderCurve();
    const { length: count } = curve.points;
    let passed = 0;
    const runs = RUNS.flatMap(({ line, hidden, ledge = false }): Stretch[] => {
        const first = passed;
        passed += line.length - 1;
        if (hidden) return [];
        // The curve's first point is the second of the first run
        const pieces = line.slice(1).map(([x, z], i) => {
            const [px, pz] = line[i] ?? [x, z];
            const at = (first + i - 1 + count) % count;
            const length = Math.hypot(x - px, z - pz);
            return sampled(curve, at / count, (at + 1) / count, length);
        });
        return [{ line: pieces.flatMap((piece, i) => (i ? piece.slice(1) : piece)), ledge }];
    });
    const siding = SIDING.map((part) => {
        const own = curveThrough(heightened(part), false);
        return { line: sampled(own, 0, 0.99999, own.getLength()), ledge: false };
    });
    return [...runs, ...siding];
}

// Where the train goes in or comes out of sight.
export const tunnelEnds = (): readonly (readonly [x: number, z: number])[] =>
    RUNS.filter(({ hidden }) => hidden).flatMap(({ line }) => [
        ...line.slice(0, 1),
        ...line.slice(-1),
    ]);

export const visibleTrack = (): readonly Line[] => visibleRuns().map(({ line }) => line);

// The ledge on the west edge, B6: rock up to the ties, spreading a little towards its foot.
function addLedge(put: Put, line: Line): void {
    const top = raise(line, -0.05);
    const [left, right] = [beside(top, 0.125), beside(top, -0.125)];
    const foot = (offset: number) => beside(line, offset).map(([x, , z]): Point => [x, -0.02, z]);
    put(band(right, left), '#d9b48f', [0, 0, 0]);
    put(band(left, foot(0.19)), '#c98f69', [0, 0, 0]);
    put(band(foot(-0.19), right), '#c98f69', [0, 0, 0]);
}

// Whether a leg would stand clear of every lower run that passes beneath.
function clearOf(lines: readonly Line[], own: Line) {
    const others = lines.filter((line) => line !== own).flat();
    return (x: number, z: number): boolean =>
        others.every(([ox, , oz]) => Math.hypot(ox - x, oz - z) > 0.19);
}

// The dark way in under the ground, beside the station.
function addWayIn(put: Put): void {
    put(new BoxGeometry(0.04, 0.26, 0.17), '#17110d', [-14.06, 0.13, -40.52]);
    for (const side of [-0.1, 0.1]) {
        put(new BoxGeometry(0.06, 0.29, 0.03), TIMBER, [-14.05, 0.145, -40.52 + side]);
    }
    put(new BoxGeometry(0.07, 0.04, 0.24), TIMBER, [-14.05, 0.29, -40.52]);
}

export function addThunderTrack(put: Put): void {
    addWayIn(put);
    const runs = visibleRuns();
    const lines = runs.map(({ line }) => line);
    for (const { line, ledge } of runs) {
        const strip = (centre: number, width: number, up: number, colour: string) => {
            const lifted = raise(line, up);
            const sides = [beside(lifted, centre + width / 2), beside(lifted, centre - width / 2)];
            const [left = [], right = []] = sides;
            put(band(right, left), colour, [0, 0, 0]);
        };
        strip(0, 0.13, 0, TIES);
        for (const side of [-1, 1]) {
            strip((side * GAUGE) / 2, 0.02, 0.014, RAIL);
            // The sides of the timbers that carry the ties
            const edge = beside(line, side * 0.055);
            const under = raise(edge, -0.05);
            put(side > 0 ? band(under, edge) : band(edge, under), TIMBER, [0, 0, 0]);
        }
        const free = clearOf(lines, line);
        const stands = (x: number, z: number) =>
            free(x, z) && WAYS_OUT.every(([wx, wz, clear]) => Math.hypot(x - wx, z - wz) > clear);
        if (ledge) {
            addLedge(put, line);
            continue;
        }
        addBents(put, raise(line, -0.04), {
            colour: TIMBER,
            width: 0.11,
            gap: 0.36,
            thick: 0.026,
            stands,
        });
    }
}
