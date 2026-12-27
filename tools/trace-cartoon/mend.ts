import type { Drawing, Point } from '../../page/scene/mickey/reel';
import { tapered } from './baton';
import { EARS, type Ear } from './ears';
import { GAPS } from './gaps';
import { joinedTongue } from './tongue';

type Outline = readonly Point[];

// Smaller than any mark that was drawn on purpose.
const SPECK = 18;
const PINHOLE = 95;
// Above this only his ears, head and hands are drawn.
const NECK = 150;
const CORNER = Math.cos((50 * Math.PI) / 180);
// A smoothing step and then a slightly larger one back, which together keep a shape's size.
const [IN, OUT] = [0.42, -0.44];

// The film held these for two frames, and tracing each frame made him shimmer.
export const SAME: ReadonlyMap<number, number> = new Map([
    [5, 4],
    [7, 6],
    [13, 12],
    [15, 14],
    [21, 20],
    [23, 22],
    [29, 28],
    [31, 30],
    [48, 47],
    [50, 49],
    [56, 55],
    [58, 57],
]);

export function areaOf(outline: Outline): number {
    const twice = outline.reduce((sum, [x, y], i) => {
        const [nextX, nextY] = outline[(i + 1) % outline.length] ?? [x, y];
        return sum + x * nextY - nextX * y;
    }, 0);
    return Math.abs(twice / 2);
}

function isCorner(before: Point, at: Point, after: Point): boolean {
    const [ax, ay] = [at[0] - before[0], at[1] - before[1]];
    const [bx, by] = [after[0] - at[0], after[1] - at[1]];
    const lengths = Math.hypot(ax, ay) * Math.hypot(bx, by);
    return lengths > 0 && (ax * bx + ay * by) / lengths < CORNER;
}

export function smoothed(outline: Outline): Outline {
    const around = (points: Outline, i: number, at: Point) =>
        [points.at(i - 1) ?? at, points[(i + 1) % points.length] ?? at] as const;
    const held = outline.map((at, i) => {
        const [before, after] = around(outline, i, at);
        return isCorner(before, at, after);
    });
    const step = (points: Outline, by: number): Outline =>
        points.map((at, i) => {
            if (held[i]) return at;
            const [before, after] = around(points, i, at);
            return [
                at[0] + ((before[0] + after[0]) / 2 - at[0]) * by,
                at[1] + ((before[1] + after[1]) / 2 - at[1]) * by,
            ];
        });
    return step(step(step(step(outline, IN), OUT), IN), OUT);
}

// How far past his ear an edge may stray and still be the ear rather than the baton.
const BULGE = 6;
const ON_EAR = 1.5;
export function rounded(outline: Outline, ears: readonly Ear[]): Outline {
    const onEar = ([px, py]: Point) =>
        ears.some(([x, y, radius]) => Math.abs(Math.hypot(px - x, py - y) - radius) < ON_EAR);
    return outline.map((point) => {
        if (onEar(point)) return point;
        for (const [x, y, radius, stray = BULGE] of ears) {
            const [dx, dy] = [point[0] - x, point[1] - y];
            const away = Math.hypot(dx, dy);
            // Below this his ear runs into his head.
            if (dy > radius * 0.25 || away <= radius || away > radius + stray) continue;
            return [x + (dx * radius) / away, y + (dy * radius) / away];
        }
        return point;
    });
}

function circle([x, y, radius]: Ear): Outline {
    return Array.from({ length: 28 }, (_, i): Point => {
        const angle = (i / 28) * Math.PI * 2;
        return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
    });
}

function contains(outline: Outline, [x, y]: Point): boolean {
    return outline.reduce((inside, [ax, ay], i) => {
        const [bx, by] = outline[(i + 1) % outline.length] ?? [ax, ay];
        const crossed = ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax);
        return crossed ? !inside : inside;
    }, false);
}

// Turns patches of paint that stand for the wall behind him into holes.
export function opened(drawing: Drawing, gaps: Outline): Drawing {
    const [ink = [], face = [], ...rest] = drawing;
    const isGap = (outline: Outline) => gaps.some((gap) => contains(outline, gap));
    const holes = face.filter(isGap);
    return [[...ink, ...holes], face.filter((outline) => !isGap(outline)), ...rest];
}

// The last layer lies behind all the others, and gives him whole ears where the film clipped them.
export function mend(drawing: Drawing, ears: readonly Ear[] = [], gaps: Outline = []): Drawing {
    const layers = opened(drawing, gaps)
        .slice(0, 7)
        .map((outlines, layer) =>
            outlines
                .filter((outline) => {
                    const least =
                        layer === 0 && outline.every(([, y]) => y < NECK) ? PINHOLE : SPECK;
                    return areaOf(outline) >= least;
                })
                .map(smoothed),
        );
    const [ink = [], face = [], shorts = [], buttons = [], shoes = [], tongue = [], soles = []] =
        layers;
    const inked = ink.map((outline) => rounded(tapered(outline, ears), ears));
    const whole = joinedTongue(tongue, face);
    return [inked, face, shorts, buttons, shoes, whole, soles, ears.map(circle)];
}

export function mendAll(reel: readonly Drawing[]): readonly Drawing[] {
    const mended = reel.map((drawing, i) => mend(drawing, EARS[i], GAPS.get(i)));
    return mended.map((drawing, i) => mended[SAME.get(i) ?? i] ?? drawing);
}
