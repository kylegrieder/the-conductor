import type { Point } from '../../page/scene/mickey/reel';
import type { Gray, Grid } from './grid';

type Edge = readonly [name: number, at: Point];
type Sides = Readonly<{ top: Edge; bottom: Edge; left: Edge; right: Edge }>;
type Side = keyof Sides;

// For each way a cell's corners can lie about the level, the sides its outline runs between.
const CROSSINGS: readonly (readonly (readonly [Side, Side])[])[] = [
    [],
    [['left', 'bottom']],
    [['bottom', 'right']],
    [['left', 'right']],
    [['right', 'top']],
    [
        ['left', 'top'],
        ['right', 'bottom'],
    ],
    [['bottom', 'top']],
    [['left', 'top']],
    [['top', 'left']],
    [['top', 'bottom']],
    [
        ['top', 'right'],
        ['bottom', 'left'],
    ],
    [['top', 'right']],
    [['right', 'left']],
    [['right', 'bottom']],
    [['bottom', 'left']],
    [],
];

function sidesOf(field: Gray, { width }: Grid, level: number, x: number, y: number): Sides {
    const k = y * width + x;
    const cross = (ax: number, ay: number, bx: number, by: number): Point => {
        const a = field[ay * width + ax] ?? 0;
        const b = field[by * width + bx] ?? 0;
        const u = (level - a) / (b - a);
        return [ax + (bx - ax) * u, ay + (by - ay) * u];
    };
    // A side is named by its first pixel and direction, so that neighbouring cells share it.
    return {
        top: [k * 2, cross(x, y, x + 1, y)],
        bottom: [(k + width) * 2, cross(x, y + 1, x + 1, y + 1)],
        left: [k * 2 + 1, cross(x, y, x, y + 1)],
        right: [(k + 1) * 2 + 1, cross(x + 1, y, x + 1, y + 1)],
    };
}

// Marching squares, giving for each side crossed the next side and the point crossed.
function segments(field: Gray, grid: Grid, level: number): Map<number, readonly [number, Point]> {
    const { width, height } = grid;
    const found = new Map<number, readonly [number, Point]>();
    const above = (k: number) => (field[k] ?? 0) > level;
    for (let y = 0; y < height - 1; y++)
        for (let x = 0; x < width - 1; x++) {
            const k = y * width + x;
            const corners =
                (above(k) ? 8 : 0) |
                (above(k + 1) ? 4 : 0) |
                (above(k + width + 1) ? 2 : 0) |
                (above(k + width) ? 1 : 0);
            if (!corners || corners === 15) continue;
            const sides = sidesOf(field, grid, level, x, y);
            for (const [from, to] of CROSSINGS[corners] ?? [])
                found.set(sides[from][0], [sides[to][0], sides[from][1]]);
        }
    return found;
}

// The closed outlines around whatever in the field lies above the level.
export function contours(field: Gray, grid: Grid, level: number): Point[][] {
    const links = segments(field, grid, level);
    const outlines: Point[][] = [];
    for (const start of links.keys()) {
        const line: Point[] = [];
        let edge = start;
        for (let link = links.get(edge); link; link = links.get(edge)) {
            links.delete(edge);
            line.push(link[1]);
            edge = link[0];
        }
        // Outlines of a few points are specks.
        if (line.length > 8) outlines.push(line);
    }
    return outlines;
}

// Signed, so that a hole runs the other way from what surrounds it.
export function signedArea(line: readonly Point[]): number {
    let sum = 0;
    line.forEach(([x, y], i) => {
        const [nextX, nextY] = line[(i + 1) % line.length] ?? [x, y];
        sum += x * nextY - nextX * y;
    });
    return sum / 2;
}

function distanceFromChord([px, py]: Point, [x, y]: Point, [endX, endY]: Point): number {
    const length = Math.hypot(endX - x, endY - y) || 1;
    return length < 0.01
        ? Math.hypot(px - x, py - y)
        : Math.abs((endX - x) * (py - y) - (endY - y) * (px - x)) / length;
}

// Ramer-Douglas-Peucker on a closed line, split at the point furthest from its start.
export function simplify(line: readonly Point[], tolerance: number): Point[] {
    const keep = new Uint8Array(line.length);
    const at = (i: number): Point => line[i % line.length] ?? [0, 0];
    const split = (from: number, to: number): void => {
        let [most, furthest] = [0, 0];
        for (let i = from + 1; i < to; i++) {
            const distance = distanceFromChord(at(i), at(from), at(to));
            if (distance > most) [most, furthest] = [distance, i];
        }
        if (most <= tolerance) return;
        keep[furthest] = 1;
        split(from, furthest);
        split(furthest, to);
    };
    let [far, best] = [0, 0];
    line.forEach(([x, y], i) => {
        const distance = Math.hypot(x - at(0)[0], y - at(0)[1]);
        if (distance > best) [best, far] = [distance, i];
    });
    keep[0] = keep[far] = 1;
    split(0, far);
    split(far, line.length);
    return line.filter((_, i) => keep[i]);
}
