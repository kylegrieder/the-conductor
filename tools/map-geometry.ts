import type { Flat } from '../page/map/types';

export type Point = readonly [x: number, z: number];
export interface GeoPoint {
    readonly lon: number;
    readonly lat: number;
}

export const isPoint = (point: GeoPoint | null): point is GeoPoint => point !== null;
const TOUCHING = 0.03;

export const round1 = (value: number): number => Math.round(value * 10) / 10 || 0;
export const project = ({ lon, lat }: GeoPoint): Point => [
    (lon + 117.919) * 9249,
    -(lat - 33.8091) * 11095,
];
export const flat = (points: readonly Point[]): Flat => points.flat().map(round1);
export const fine = (points: readonly Point[]): Flat =>
    points.flat().map((value) => Math.round(value * 100) / 100 || 0);

// Whether two sides of a closed outline cross, which leaves no sure inside to fill.
export function crossesItself(outline: Flat): boolean {
    const corners = Array.from({ length: outline.length / 2 }, (_, i): Point => [
        outline[i * 2] ?? 0,
        outline[i * 2 + 1] ?? 0,
    ]);
    const sides = corners.map(
        (from, i) => [from, corners[(i + 1) % corners.length] ?? from] as const,
    );
    const turn = (a: Point, b: Point, c: Point) =>
        Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    return sides.some(([a, b], i) =>
        sides
            .slice(i + 2, i ? undefined : -1)
            .some(
                ([c, d]) =>
                    turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0,
            ),
    );
}

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function touching(a: Point | undefined, b: Point | undefined): boolean {
    return a !== undefined && b !== undefined && distance(a, b) < TOUCHING;
}

export function lineLength(points: readonly Point[]): number {
    return points.reduce((sum, point, i) => {
        const previous = points[i - 1];
        return previous ? sum + distance(previous, point) : 0;
    }, 0);
}

export function area(points: readonly Point[]): number {
    const doubled = points.reduce((sum, [x, z], i) => {
        const [nextX, nextZ] = points[(i + 1) % points.length] ?? [x, z];
        return sum + x * nextZ - nextX * z;
    }, 0);
    return Math.abs(doubled / 2);
}

export function bounds(points: readonly Point[]) {
    const xs = points.map(([x]) => x);
    const zs = points.map(([, z]) => z);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
    return {
        x: (x0 + x1) / 2,
        z: (z0 + z1) / 2,
        halfWidth: (x1 - x0) / 2,
        halfDepth: (z1 - z0) / 2,
    };
}

function offLine([x, z]: Point, from: Point, to: Point): number {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dz);
    if (length < 1e-6) return distance([x, z], from);
    return Math.abs(dz * (x - from[0]) - dx * (z - from[1])) / length;
}

// Douglas-Peucker: drops points that sit within `tolerance` of the line around them.
export function simplify(points: readonly Point[], tolerance: number): readonly Point[] {
    const [first, last] = [points[0], points.at(-1)];
    if (!first || !last || points.length < 3) return points;
    const offsets = points.map((point) => offLine(point, first, last));
    const furthest = Math.max(...offsets.slice(1, -1));
    if (furthest <= tolerance) return [first, last];
    const split = offsets.indexOf(furthest, 1);
    return [
        ...simplify(points.slice(0, split + 1), tolerance).slice(0, -1),
        ...simplify(points.slice(split), tolerance),
    ];
}

function joined(a: readonly Point[], b: readonly Point[]): readonly Point[] | null {
    if (touching(a.at(-1), b[0])) return [...a, ...b.slice(1)];
    if (touching(a.at(-1), b.at(-1))) return [...a, ...b.toReversed().slice(1)];
    if (touching(a[0], b.at(-1))) return [...b, ...a.slice(1)];
    if (touching(a[0], b[0])) return [...b.toReversed(), ...a.slice(1)];
    return null;
}

export function stitch(lines: readonly (readonly Point[])[]): readonly (readonly Point[])[] {
    const left = [...lines];
    const done: (readonly Point[])[] = [];
    let current = left.shift();
    while (current) {
        const line: readonly Point[] = current;
        const next = left.findIndex((other) => joined(line, other) !== null);
        const [other] = next < 0 ? [] : left.splice(next, 1);
        const longer = other && joined(line, other);
        if (!longer) done.push(line);
        current = longer || left.shift();
    }
    return done;
}
