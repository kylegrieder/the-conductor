import { BufferGeometry, Vector3 } from 'three';

import type { Put } from './pieces';
import { noise, paintRock, type RockPaint } from './rock-shapes';
import { mitred, spaced, type Line, type Point } from './timber';

// How far in from its mouth a tunnel is pitch dark, which hides whatever rock crosses it further on.
export const DARK_FROM = 0.2;

const DARK = '#120d0a';
type Profile = readonly (readonly [aside: number, up: number])[];
// Half of the rock, from its foot up to the middle of its roof, and half of the hollow in it.
const ROCK: Profile = [
    [0.3, -0.5],
    [0.47, -0.2],
    [0.45, 0.16],
    [0.3, 0.4],
    [0, 0.48],
];
const HOLLOW: Profile = [
    [0.21, -0.06],
    [0.21, 0.1],
    [0.2, 0.2],
    [0.13, 0.29],
    [0, 0.32],
];

// The stretch of a line between two distances along it.
export function stretch(line: Line, from: number, to: number): Line {
    let along = 0;
    const inner = line.flatMap((point, i): readonly Point[] => {
        const last = line[i - 1];
        if (!last) return from <= 0 ? [point] : [];
        const length = Math.hypot(point[0] - last[0], point[2] - last[2]);
        const start = along;
        along += length;
        const cut = (at: number): readonly Point[] => {
            if (at <= start || at >= along) return [];
            const share = (at - start) / length;
            const mix = (axis: 0 | 1 | 2) => last[axis] + (point[axis] - last[axis]) * share;
            return [[mix(0), mix(1), mix(2)]];
        };
        return [...cut(from), ...(along >= from && along <= to ? [point] : []), ...cut(to)];
    });
    return inner;
}

interface RockTunnel {
    readonly line: Line;
    readonly paint: RockPaint;
    readonly swell?: number;
    // As high as its roof may reach, for one that passes under something.
    readonly below?: number;
}
type Ring = readonly Vector3[];

// The whole profile round each place on the line, from its left foot over to its right one.
function rings(line: Line, half: Profile, worn: (i: number, corner: number) => number) {
    const whole = [...half.map((at, i) => [...at, i] as const)];
    const mirrored = whole.slice(0, -1).toReversed();
    const corners = [
        ...whole,
        ...mirrored.map(([aside, up, i]) => [-aside, up, half.length * 2 - 2 - i] as const),
    ];
    return line.map((_, i): Ring => {
        return corners.flatMap(([aside, up, corner]) => {
            const size = worn(i, corner);
            const at = mitred(line, aside * size)[i];
            return at ? [new Vector3(at[0], at[1] + (up > 0 ? up * size : up), at[2])] : [];
        });
    });
}

const between = (near: Ring, far: Ring): Vector3[] =>
    near.slice(1).flatMap((b, i) => {
        const [a, c, d] = [near[i], far[i + 1], far[i]];
        return a && c && d ? [a, b, c, a, c, d] : [];
    });
const sheet = (all: readonly Ring[]) =>
    all.slice(1).flatMap((ring, i) => between(all[i] ?? ring, ring));

// Rock that covers a river from one mouth to another, and swells between them into the hill it is part of.
export function addRockTunnel(put: Put, { line, paint, swell = 0, below = 99 }: RockTunnel): void {
    const fine = spaced(line, 0.3);
    const seed = (line[0]?.[0] ?? 0) * 3.1;
    const last = fine.length - 1;
    const outer = rings(fine, ROCK, (i, corner) => {
        const middle = Math.sin((Math.PI * i) / last);
        return 0.96 + 0.2 * noise(seed + i, corner) + swell * middle;
    }).map((ring) => ring.map((at) => at.setY(Math.min(at.y, below))));
    const inner = rings(fine, HOLLOW, () => 1);
    const [front, back] = [outer[0], outer.at(-1)];
    const [entry, exit] = [inner[0], inner.at(-1)];
    if (!front || !back || !entry || !exit) return;
    const faces = [...sheet(outer), ...between(entry, front), ...between(back, exit)];
    put(paintRock(faces, ROCK.length * 2 - 2, seed, paint), 'painted', [0, 0, 0]);
    const hollow = new BufferGeometry().setFromPoints(
        sheet(inner.map((ring) => ring.toReversed())),
    );
    hollow.computeVertexNormals();
    put(hollow, DARK, [0, 0, 0]);
    addDarkness(put, line);
}

// A black sheet a little way inside each mouth.
function addDarkness(put: Put, line: Line): void {
    for (const way of [line, line.toReversed()]) {
        const [ring] = rings(stretch(way, DARK_FROM, DARK_FROM + 0.1), HOLLOW, () => 1);
        const [foot] = ring ?? [];
        if (!ring || !foot) return;
        const fan = ring.slice(2).flatMap((b, i) => {
            const a = ring[i + 1];
            return a ? [foot, b, a] : [];
        });
        const dark = new BufferGeometry().setFromPoints(fan);
        dark.computeVertexNormals();
        put(dark, DARK, [0, 0, 0]);
    }
}
