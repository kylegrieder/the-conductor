import { Vector3 } from 'three';

import survey from '../map/rocks.json';
import type { Put } from './pieces';
import { noise, paintRock, type RockPaint } from './rock-shapes';

export interface RockPatch {
    readonly name: string;
    // The place of its first height, from which they run east and then south.
    readonly x: number;
    readonly z: number;
    readonly columns: number;
    // One digit for each place, in half metres, or a dot where there is no rock.
    readonly heights: string;
}

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
// Half a metre, stretched as much as the heights of the buildings are.
const RISE = 0.061;
const { step } = survey;
export const ROCK_PATCHES: readonly RockPatch[] = survey.patches;

function heightAt({ columns, heights }: RockPatch, column: number, row: number): number {
    if (column < 0 || column >= columns) return 0;
    return Math.max(0, DIGITS.indexOf(heights[row * columns + column] ?? '.')) * RISE;
}

// How high the surveyed rock stands at a place, or nothing where there is none.
export function rockTop(x: number, z: number): number {
    return Math.max(
        ...ROCK_PATCHES.map((patch) =>
            heightAt(patch, Math.round((x - patch.x) / step), Math.round((z - patch.z) / step)),
        ),
    );
}

// The squares of ground that the rock stands on, as rows of [x, z, width].
export const rockStrips = (): readonly (readonly [x: number, z: number, width: number])[] =>
    ROCK_PATCHES.flatMap((patch) =>
        Array.from({ length: Math.ceil(patch.heights.length / patch.columns) }, (_, row) => {
            const line = patch.heights.slice(row * patch.columns, (row + 1) * patch.columns);
            return [...line.matchAll(/[^.]+/g)].map(
                ({ index, 0: run }) =>
                    [
                        patch.x + index * step,
                        patch.z + row * step,
                        (run.length - 1) * step,
                    ] as const,
            );
        }).flat(),
    );

// The faces over a patch, with cliffs down to the ground all round it.
function facesOf(patch: RockPatch, seed: number): Vector3[] {
    const corner = (column: number, row: number): Vector3 | null => {
        const height = heightAt(patch, column, row);
        if (!height) return null;
        const i = row * 97 + column;
        const shift = (salt: number) => (noise(seed + salt, i) - 0.5) * step * 0.55;
        return new Vector3(
            patch.x + column * step + shift(1),
            height * (0.96 + 0.08 * noise(seed, i)),
            patch.z + row * step + shift(2),
        );
    };
    const rows = Math.ceil(patch.heights.length / patch.columns);
    const tops: (readonly [Vector3, Vector3, Vector3])[] = [];
    for (let row = 0; row < rows - 1; row++) {
        for (let column = 0; column < patch.columns - 1; column++) {
            const around = [
                corner(column, row),
                corner(column, row + 1),
                corner(column + 1, row + 1),
                corner(column + 1, row),
            ].filter((at) => at !== null);
            const [a, b, c, d] = around;
            if (!a || !b || !c) continue;
            tops.push([a, b, c]);
            if (d) tops.push([a, c, d]);
        }
    }
    return [...tops.flat(), ...cliffsUnder(tops)];
}

const NONE = new Vector3();
const key = ({ x, z }: Vector3) => `${x.toFixed(3)},${z.toFixed(3)}`;

// Ledges and hollows down a cliff, by the share of its height and how far they stand out.
const LEDGES = [
    [1, 0],
    [0.8, 0.1],
    [0.74, 0.03],
    [0.5, 0.2],
    [0.44, 0.08],
    [0.2, 0.26],
    [0, 0.2],
] as const;

function cliffsUnder(tops: readonly (readonly [Vector3, Vector3, Vector3])[]): Vector3[] {
    const edges = tops.flatMap(([a, b, c]) => [[a, b] as const, [b, c] as const, [c, a] as const]);
    const shared = new Set(edges.map(([a, b]) => `${key(a)} ${key(b)}`));
    const rim = edges.filter(([a, b]) => !shared.has(`${key(b)} ${key(a)}`));
    // Both edges at a corner lean the same way there, which leaves no gap between their cliffs
    const outward = new Map<string, Vector3>();
    for (const [a, b] of rim) {
        const out = new Vector3(a.z - b.z, 0, b.x - a.x).normalize();
        for (const at of [a, b])
            outward.set(key(at), out.clone().add(outward.get(key(at)) ?? NONE));
    }
    const down = (from: Vector3) =>
        LEDGES.map(([share, spread], level) => {
            const worn = noise(from.x * 3.1 + from.z * 7.7, level);
            const out = (outward.get(key(from)) ?? NONE).clone().normalize();
            const y = from.y * Math.max(0, share + (level % 6 ? (worn - 0.5) * 0.12 : 0));
            return from
                .clone()
                .setY(y)
                .addScaledVector(out, spread * (0.4 + 1.2 * worn));
        });
    return rim.flatMap(([a, b]) => {
        const [left, right] = [down(a), down(b)];
        return left.slice(1).flatMap((la, i) => {
            const [ta, tb, lb] = [left[i], right[i], right[i + 1]];
            return ta && tb && lb ? [ta, la, lb, ta, lb, tb] : [];
        });
    });
}

export function addSurveyedRock(put: Put, low: RockPaint, high: RockPaint, above: number): void {
    ROCK_PATCHES.forEach((patch, i) => {
        const seed = 3.7 + i * 1.9;
        const faces = facesOf(patch, seed);
        const [lower, upper]: [Vector3[], Vector3[]] = [[], []];
        for (let face = 0; face < faces.length; face += 3) {
            const three = faces.slice(face, face + 3);
            const top = Math.max(...three.map(({ y }) => y)) + (noise(seed, face) - 0.5) * 0.5;
            (top > above ? upper : lower).push(...three);
        }
        if (lower.length) put(paintRock(lower, 7, seed, low), 'painted', [0, 0, 0]);
        if (upper.length) put(paintRock(upper, 7, seed, high), 'painted', [0, 0, 0]);
    });
}
