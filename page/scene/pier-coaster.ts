import { CatmullRomCurve3, Vector3 } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { extent, points } from './outline';

// How high the Incredicoaster's track stands at each point of its line on the map, counting from
// the station, with a share of the way to the next point after the decimal point.
const HEIGHTS: readonly (readonly [at: number, height: number])[] = [
    [0, 0.09],
    [6.63, 0.09],
    [6.67, 0.3],
    [6.71, 0.62],
    [6.97, 3.3],
    [9, 3.35],
    [14, 3.25],
    [19, 3],
    [25, 2.85],
    [28, 2.8],
    [30, 2.45],
    [30.15, 2.55],
    [30.5, 4.35],
    [30.62, 4.35],
    [31, 2.7],
    [33, 2.25],
    [40, 2.05],
    [48, 1.95],
    [54, 1.8],
    [55.4, 1.35],
    [55.9, 1.05],
    // The loop stands here, and is laid out below
    [59, 2.25],
    [61, 2.3],
    [66, 2.05],
    [73, 1.75],
    [78, 1.55],
    [78.3, 1.5],
    [79, 1.52],
    [80, 1.44],
    [86, 1.32],
    [92, 1.2],
    [97, 0.9],
    [100, 0.72],
    [106, 0.7],
    [109, 0.55],
    [110.4, 0.2],
    [111, 0.09],
    [114, 0.09],
];
// Goofy's Sky School climbs once, swings to and fro along the top, then dives and rises again on
// each of the long ways back.
const SKY_SCHOOL: typeof HEIGHTS = [
    [0, 0.3],
    [2.05, 0.32],
    [2.97, 1.62],
    [10, 1.6],
    [16, 1.57],
    [22, 1.51],
    [26, 1.36],
    [30, 1.24],
    [35, 1.16],
    [38, 1.08],
    [39.5, 1],
    [40.25, 0.6],
    [40.45, 0.6],
    [41.1, 0.84],
    [42, 0.82],
    [45.1, 0.74],
    [45.45, 0.46],
    [45.6, 0.46],
    [45.95, 0.66],
    [48, 0.62],
    [49.2, 0.58],
    [50.2, 0.36],
    [50.9, 0.36],
    [51.9, 0.48],
    [54, 0.42],
    [56.3, 0.34],
    [57, 0.32],
    [59, 0.3],
];
const STEP = 0.4;
const SMOOTH = 3;
// Its hairpins are tight, so its line is followed and rounded in much smaller steps.
const FINE = 0.04;
const ROUNDED = 4;
const LOOP_FROM = 55;
const LOOP_TO = 59;

export const LOOP = { x: -25.3, z: 52.38, radius: 1.02, foot: 1.02, drift: 0.4 } as const;

function heightAt(table: typeof HEIGHTS, at: number): number {
    const next = table.findIndex(([from]) => from >= at);
    const [above, below] = [table[next], table[Math.max(0, next - 1)]];
    if (!above) return table.at(-1)?.[1] ?? 0;
    if (!below || above[0] === below[0]) return above[1];
    const share = (at - below[0]) / (above[0] - below[0]);
    return below[1] + (above[1] - below[1]) * share;
}

// Points every little way along part of a line, at the heights of a table.
function raised(
    line: Flat,
    table: typeof HEIGHTS,
    from: number,
    to: number,
    step = STEP,
): Vector3[] {
    const corners = points(line);
    return corners.slice(from, to).flatMap((corner, i) => {
        const next = corners[from + i + 1] ?? corner;
        const count = Math.max(1, Math.ceil(corner.distanceTo(next) / step));
        return Array.from({ length: count }, (_, j) => {
            const { x, y } = corner.clone().lerp(next, j / count);
            return new Vector3(x, heightAt(table, from + i + j / count), y);
        });
    });
}

// Rounds off the corners where one slope meets another.
function smoothed(line: readonly Vector3[]): Vector3[] {
    return line.map((at, i) => {
        const near = Array.from(
            { length: 2 * SMOOTH + 1 },
            (_, j) => line[Math.min(line.length - 1, Math.max(0, i + j - SMOOTH))] ?? at,
        );
        const height = near.reduce((sum, { y }) => sum + y, 0) / near.length;
        return at.clone().setY(height);
    });
}

const AHEAD = new Vector3(-0.883, 0, -0.469).normalize();
const ASIDE = new Vector3(AHEAD.z, 0, -AHEAD.x);

// One upright circle that ends a little to the side of where it began.
function loop(): Vector3[] {
    const { x, z, radius, foot, drift } = LOOP;
    const count = 18;
    return Array.from({ length: count + 1 }, (_, i) => {
        const [share, angle] = [i / count, (i / count) * Math.PI * 2];
        return new Vector3(x, foot + radius * (1 - Math.cos(angle)), z)
            .addScaledVector(AHEAD, Math.sin(angle) * radius)
            .addScaledVector(ASIDE, (share - 0.5) * drift);
    });
}

const LONG = 100;
export const isPierCoaster = (line: Flat): boolean => {
    const { x0, x1, z0 } = extent(points(line));
    return z0 > 38 && x0 < -36 && x1 > -14 && line.length > LONG * 2;
};
export const isSkySchool = (line: Flat): boolean => {
    const { x0, x1, z0, z1 } = extent(points(line));
    return x0 > -41 && x1 < -35 && z0 > 29 && z1 < 32 && line.length === 120;
};
// Where the trains of the pier's coaster are kept, out of sight of guests.
export const isPierSiding = (line: Flat): boolean => {
    const { x0, x1, z0 } = extent(points(line));
    return z0 > 48 && x0 > -15 && x1 < -12;
};

export function pierCoasterCurve(line: Flat): CatmullRomCurve3 {
    const last = line.length / 2 - 1;
    const before = raised(line, HEIGHTS, 0, LOOP_FROM);
    const circle = loop();
    const [enter, leave] = [circle[0], circle.at(-1)];
    const between = (from: Vector3 | undefined, to: Vector3 | undefined, low: number) => {
        if (!from || !to) return [];
        const count = Math.ceil(from.distanceTo(to) / STEP);
        // The last stretch before the loop is level, so that the train meets it smoothly.
        const near = 1.1 / from.distanceTo(to);
        return Array.from({ length: count - 1 }, (_, i) => {
            const share = (i + 1) / count;
            const y =
                from.y > to.y
                    ? Math.max(low, from.y + ((low - from.y) * share) / (1 - near))
                    : Math.max(low, low + ((to.y - low) * (share - near)) / (1 - near));
            return from.clone().lerp(to, share).setY(y);
        });
    };
    const after = raised(line, HEIGHTS, LOOP_TO, last);
    const approach = between(before.at(-1), enter, LOOP.foot);
    const way = [
        ...smoothed([...before, ...approach]),
        ...circle,
        ...smoothed([...between(leave, after[0], LOOP.foot), ...after]),
    ];
    const curve = new CatmullRomCurve3(way, true, 'centripetal');
    curve.arcLengthDivisions = way.length * 6;
    return curve;
}

export function skySchoolCurve(line: Flat): CatmullRomCurve3 {
    const fine = raised(line, SKY_SCHOOL, 0, line.length / 2 - 1, FINE);
    const count = fine.length;
    const way = Array.from({ length: Math.floor(count / 3) }, (_, i) => {
        const near = Array.from(
            { length: 2 * ROUNDED + 1 },
            (__, j) => fine[(i * 3 + j - ROUNDED + count) % count],
        );
        const middle = new Vector3();
        for (const at of near) if (at) middle.add(at);
        return middle.divideScalar(near.length);
    });
    const curve = new CatmullRomCurve3(way, true, 'centripetal');
    curve.arcLengthDivisions = way.length * 6;
    return curve;
}

export function pierCoasters({ coasters }: ResortMap) {
    const [pier, sky] = [coasters.find(isPierCoaster), coasters.find(isSkySchool)];
    if (!pier || !sky) throw new Error('The coasters of Paradise Bay are not on the map');
    return { pier: pierCoasterCurve(pier), sky: skySchoolCurve(sky) };
}

const toMiddleOfLoop = (at: Vector3) =>
    new Vector3(LOOP.x, LOOP.foot + LOOP.radius, LOOP.z).sub(at);

// Whether a place on the track is part of the loop itself, and not of the track that passes it.
export function inLoop(at: Vector3): boolean {
    const toMiddle = toMiddleOfLoop(at);
    const far = Math.hypot(toMiddle.y, toMiddle.dot(AHEAD));
    return Math.abs(toMiddle.dot(ASIDE)) < LOOP.drift && Math.abs(far - LOOP.radius) < 0.06;
}

// Which way is up for a train, which hangs upside down at the top of the loop.
export function upright(at: Vector3, ahead: Vector3): Vector3 {
    const toMiddle = toMiddleOfLoop(at);
    const up = inLoop(at)
        ? toMiddle.addScaledVector(ASIDE, -toMiddle.dot(ASIDE))
        : new Vector3(0, 1);
    return up.addScaledVector(ahead, -up.dot(ahead)).normalize();
}
