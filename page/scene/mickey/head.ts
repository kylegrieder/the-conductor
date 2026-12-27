import { cel, closed, flat, hose, INK, oval, type Point } from './cel';
import type { Pose } from './conductor';

const SKIN = '#fff0da';
// Everything here is measured from the middle of the head.
const HEAD = 50;
const EARS: readonly Point[] = [
    [-49, -55],
    [49, -55],
];

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

function drawEye(ctx: CanvasRenderingContext2D, [x, y]: Point, { blink, look }: Pose): void {
    if (blink < 0.35)
        return flat(ctx, INK, hose([x - 7, y], [x - 3, y + 4], [x + 3, y + 4], [x + 7, y], 2.6));
    const at: Point = [x + look[0] * 3, y + look[1] * 4];
    const [across, down] = [6.6, 15 * blink];
    flat(ctx, INK, oval(at, across, down));
    // The slice cut from each eye is how cartoons of the time showed a gleam.
    const slice = closed((path) => {
        path.moveTo(at[0] + 0.6, at[1] - down * 0.12);
        path.lineTo(at[0] + across + 2, at[1] - down * 0.82);
        path.lineTo(at[0] + across + 2, at[1] - down * 0.22);
    });
    ctx.save();
    ctx.clip(oval(at, across + 0.7, down + 0.7).path);
    flat(ctx, SKIN, slice);
    ctx.restore();
}

function drawMouth(ctx: CanvasRenderingContext2D, x: number, open: number): void {
    const [left, right] = [x - 31, x + 31];
    const drop = 8 + open * 46;
    const mouth = closed((path) => {
        path.moveTo(left + 5, 22);
        path.bezierCurveTo(x - 16, 36, x + 16, 36, right - 5, 22);
        path.bezierCurveTo(right - 9, 28 + drop, left + 9, 28 + drop, left + 5, 22);
    });
    cel(ctx, '#5a1016', mouth);
    ctx.save();
    ctx.clip(mouth.path);
    flat(ctx, '#e8604f', oval([x + 1, 33 + drop * 0.72], 15, 4 + drop * 0.28));
    ctx.restore();
    flat(
        ctx,
        INK,
        hose([left, 19], [x - 18, 37], [x + 18, 37], [right, 19], 2.8),
        hose([left - 4, 21], [left - 3, 17], [left + 1, 15], [left + 4, 15.5], 2.6),
        hose([right + 4, 21], [right + 3, 17], [right - 1, 15], [right - 4, 15.5], 2.6),
    );
}

export function drawHead(ctx: CanvasRenderingContext2D, pose: Pose): void {
    const { face, mouth } = pose;
    // The ears stay round and apart whichever way he looks, and only slide a little.
    for (const [x, y] of EARS)
        cel(ctx, INK, oval([x - face * 5, y + face * Math.sign(x) * 2], 33, 33));
    cel(ctx, INK, oval([0, 0], HEAD, HEAD * 0.98));
    const x = face * 11;
    const jaw = 24 + mouth * 32;
    cel(
        ctx,
        SKIN,
        oval([x - 15 + face * 2, -9], mix(18, 16, Math.max(-face, 0)), 27, -0.06),
        oval([x + 15 + face * 2, -9], mix(18, 16, Math.max(face, 0)), 27, 0.06),
        oval([x, 20], 41, 20),
        oval([x, 27], 27, jaw * 0.86),
    );
    drawMouth(ctx, x * 1.15, mouth);
    drawEye(ctx, [x - 11 + face * 3, -13], pose);
    drawEye(ctx, [x + 11 + face * 3, -13], pose);
    flat(
        ctx,
        INK,
        hose([x * 1.3 - 14, 7], [x * 1.3 - 8, 0], [x * 1.3 + 8, 0], [x * 1.3 + 14, 7], 2.2),
    );
    flat(ctx, INK, oval([x * 1.5, 10], 12.5, 8.5));
}
