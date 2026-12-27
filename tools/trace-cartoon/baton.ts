import type { Point } from '../../page/scene/mickey/reel';
import type { Ear } from './ears';

type Outline = readonly Point[];
// How much of the baton is redrawn, and half its width at the point and where the redrawing ends.
const REACH = 44;
const [FINE, FULL] = [1.3, 2.4];
const STEP = 4;
const WIDEST = 13;
const HANDS = 60;
const CLEAR = 7;

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Points at even steps along the outline from one of its corners, going one way round.
function walk(outline: Outline, from: number, way: 1 | -1): Outline {
    const at = (i: number) =>
        outline[(((from + i * way) % outline.length) + outline.length) % outline.length];
    const points: Point[] = [];
    let [gone, next] = [0, STEP];
    for (let i = 0; i < outline.length && next <= REACH; i++) {
        const [a, b] = [at(i), at(i + 1)];
        if (!a || !b) break;
        const length = distance(a, b);
        while (length > 0 && next <= gone + length && next <= REACH) {
            const share = (next - gone) / length;
            points.push([a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share]);
            next += STEP;
        }
        gone += length;
    }
    return points;
}

// The baton's point is the highest ink that is not one of his ears.
function tipOf(outline: Outline, ears: readonly Ear[]): number {
    let tip = -1;
    outline.forEach((point, i) => {
        if (point[1] > HANDS || ears.some(([x, y, r]) => distance(point, [x, y]) < r + CLEAR))
            return;
        if (tip < 0 || point[1] < (outline[tip]?.[1] ?? 0)) tip = i;
    });
    return tip;
}

const between = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

// A blunt end's highest point is one of its corners, so the tip is moved to the middle of the end.
function centred(tip: Point, near: Point, end: Point): Point {
    const length = distance(near, end) || 1;
    const [ux, uy] = [(near[0] - end[0]) / length, (near[1] - end[1]) / length];
    const reach = (tip[0] - end[0]) * ux + (tip[1] - end[1]) * uy;
    return [end[0] + ux * reach, end[1] + uy * reach];
}

// Both sides of a taper that bends through the middle, as a baton in motion does.
function taper(tip: Point, middle: Point, end: Point, left: Point): [Point[], Point[]] {
    const [halfX, halfY] = between(tip, end);
    const pull: Point = [middle[0] * 2 - halfX, middle[1] * 2 - halfY];
    const sides: [Point[], Point[]] = [[], []];
    for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const at = (axis: 0 | 1) =>
            (1 - t) ** 2 * tip[axis] + 2 * t * (1 - t) * pull[axis] + t * t * end[axis];
        const slope = (axis: 0 | 1) =>
            (1 - t) * (pull[axis] - tip[axis]) + t * (end[axis] - pull[axis]);
        const [dx, dy] = [slope(0), slope(1)];
        const towards = (left[0] - end[0]) * -dy + (left[1] - end[1]) * dx > 0 ? 1 : -1;
        const half = ((FINE + (FULL - FINE) * t) * towards) / (Math.hypot(dx, dy) || 1);
        sides[0].push([at(0) - dy * half, at(1) + dx * half]);
        sides[1].push([at(0) + dy * half, at(1) - dx * half]);
    }
    return sides;
}

// The first point further than this along the outline.
function past(points: Outline, from: Point, reach: number): number {
    let [gone, last] = [0, from];
    return points.findIndex((point) => {
        gone += distance(last, point);
        last = point;
        return gone > reach;
    });
}

// Redraws the end of the baton as a clean taper along the line that it already follows.
export function tapered(outline: Outline, ears: readonly Ear[]): Outline {
    const at = tipOf(outline, ears);
    const tip = outline[at];
    if (!tip) return outline;
    const [left, right] = [walk(outline, at, -1), walk(outline, at, 1)];
    const wide = left.findIndex((point, i) => distance(point, right[i] ?? point) > WIDEST);
    const count = wide < 0 ? left.length : wide - 1;
    if (count < 4) return outline;
    const pair = (i: number) => [left[i] ?? tip, right[i] ?? tip] as const;
    const [near, middle, end] = [0, count >> 1, count - 1].map((i) => between(...pair(i)));
    if (!near || !middle || !end) return outline;
    const sides = taper(centred(tip, near, end), middle, end, pair(count - 1)[0]);
    const kept = [...outline.slice(at + 1), ...outline.slice(0, at)];
    const ahead = past(kept, tip, count * STEP);
    const behind = past([...kept].reverse(), tip, count * STEP);
    if (ahead < 0 || behind < 0 || ahead + behind >= kept.length) return outline;
    return [...sides[1], ...kept.slice(ahead, kept.length - behind), ...sides[0].reverse()];
}
