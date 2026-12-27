import { cel, closed, flat, hose, INK, oval, stick, type Point } from './cel';
import type { Pose } from './conductor';
import { drawHead } from './head';

export const SHEET = { width: 312, height: 400 } as const;
const [RED, YELLOW, WHITE, GOLD, WINE] = ['#e2231a', '#f2b522', '#ffffff', '#f2b522', '#a31d1d'];
const MIDDLE = 158;
const FLOOR = 350;

function drawPodium(ctx: CanvasRenderingContext2D): void {
    const box = (left: number, top: number, wide: number, high: number) =>
        closed((path) => path.rect(left, top, wide, high));
    cel(ctx, WINE, box(MIDDLE - 74, FLOOR + 8, 148, 36));
    cel(ctx, RED, box(MIDDLE - 84, FLOOR - 2, 168, 13));
    flat(ctx, GOLD, box(MIDDLE - 74, FLOOR + 20, 148, 4), box(MIDDLE - 74, FLOOR + 34, 148, 3));
}

function drawShoe(ctx: CanvasRenderingContext2D, side: 1 | -1, lift: number): void {
    ctx.save();
    ctx.translate(MIDDLE + side * 30, FLOOR - 4 - lift * 60);
    ctx.rotate(side * lift * -1.4);
    cel(
        ctx,
        YELLOW,
        oval([side * 16, -14], 28, 17, side * 0.05),
        oval([side * -5, -14], 15, 15),
        oval([side * -4, -29], 12, 6),
    );
    flat(ctx, INK, stick([side * -15, -2], [side * 38, -2], 3));
    ctx.restore();
}

function drawLegs(ctx: CanvasRenderingContext2D, { steps, sway }: Pose): void {
    for (const side of [-1, 1] as const) {
        const lift = steps[side < 0 ? 0 : 1];
        const foot: Point = [MIDDLE + side * 27, FLOOR - 32 - lift * 60];
        const hip: Point = [MIDDLE + side * 17 + sway, 268];
        const knee: Point = [MIDDLE + side * (22 + lift * 60), (hip[1] + foot[1]) / 2];
        flat(ctx, INK, hose(hip, knee, knee, foot, 11));
        drawShoe(ctx, side, lift);
    }
}

function drawTail(ctx: CanvasRenderingContext2D, tail: number): void {
    const end: Point = [MIDDLE - 88 + tail * 14, 222 - tail * 18];
    const bend: Point = [MIDDLE - 96, 300 + tail * 10];
    flat(ctx, INK, hose([MIDDLE - 18, 250], [MIDDLE - 58, 286], bend, end, 4.5));
}

function drawBody(ctx: CanvasRenderingContext2D): void {
    const shorts = closed((path) => {
        path.moveTo(-30, 56);
        path.bezierCurveTo(-16, 62, 16, 62, 30, 56);
        path.bezierCurveTo(40, 72, 43, 86, 42, 102);
        path.quadraticCurveTo(24, 110, 6, 103);
        path.quadraticCurveTo(0, 96, -6, 103);
        path.quadraticCurveTo(-24, 110, -42, 102);
        path.bezierCurveTo(-43, 86, -40, 72, -30, 56);
    });
    const chest = closed((path) => {
        path.moveTo(-15, 0);
        path.bezierCurveTo(-28, 14, -34, 40, -32, 64);
        path.lineTo(32, 64);
        path.bezierCurveTo(34, 40, 28, 14, 15, 0);
    });
    cel(ctx, INK, chest);
    cel(ctx, RED, shorts);
    cel(ctx, WHITE, oval([-14, 76], 6, 8.5), oval([14, 76], 6, 8.5));
}

// Drawn with the wrist at the origin and the fingers pointing up.
function drawGlove(ctx: CanvasRenderingContext2D, side: 1 | -1, holding: boolean): void {
    if (holding) {
        cel(ctx, WHITE, stick([0, -18], [-6, -92], 2.4));
        cel(ctx, WHITE, oval([0, -16], 16, 14), stick([side * 9, -20], [side * -7, -25], 9));
        cel(ctx, WHITE, stick([-9, -17], [-5, -13], 9), stick([0, -18], [3, -13], 9));
    } else {
        const fingers = [-1, 0, 1].map((i) => {
            return stick([i * 7, -20], [i * 15, -38 + Math.abs(i) * 4], 11.5);
        });
        const thumb = stick([side * -8, -12], [side * -23, -19], 11);
        cel(ctx, WHITE, oval([0, -15], 15, 14), ...fingers, thumb);
        flat(ctx, INK, ...[-5, 0, 5].map((x) => stick([x, -19], [x * 0.8, -11], 1.9)));
    }
    cel(ctx, WHITE, stick([-8, 0], [8, 0], 9));
}

function drawArm(ctx: CanvasRenderingContext2D, side: 1 | -1, [x, y]: Point): void {
    const shoulder: Point = [MIDDLE + side * 21, 186];
    // A lowered arm hangs from the shoulder, and a raised one swings up from below the hand.
    const elbow: Point = [x + side * 6, y > 200 ? y - 24 : Math.max(y + 58, 176)];
    flat(ctx, INK, hose(shoulder, [MIDDLE + side * 52, 202], elbow, [x, y], 10));
}

function drawHand(ctx: CanvasRenderingContext2D, side: 1 | -1, [x, y]: Point, wrist: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(wrist);
    drawGlove(ctx, side, side < 0);
    ctx.restore();
}

export function drawMickey(ctx: CanvasRenderingContext2D, pose: Pose): void {
    drawPodium(ctx);
    ctx.save();
    // Squashing him from the floor up keeps his feet where they stand.
    ctx.translate(MIDDLE, FLOOR);
    ctx.scale(1 / Math.sqrt(pose.squash), pose.squash);
    ctx.translate(-MIDDLE, -FLOOR);
    drawTail(ctx, pose.tail);
    drawLegs(ctx, pose);
    ctx.save();
    ctx.translate(MIDDLE + pose.sway, 168);
    ctx.rotate(pose.lean);
    drawBody(ctx);
    ctx.restore();
    drawArm(ctx, -1, pose.right);
    drawArm(ctx, 1, pose.left);
    ctx.save();
    ctx.translate(MIDDLE + pose.sway * 1.6, 128 + pose.nod);
    ctx.rotate(pose.roll);
    drawHead(ctx, pose);
    ctx.restore();
    drawHand(ctx, -1, pose.right, pose.wrists[0]);
    drawHand(ctx, 1, pose.left, pose.wrists[1]);
    ctx.restore();
}
