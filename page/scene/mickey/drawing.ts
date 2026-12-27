import { box, brush, cel, flat, hose, INK, filled, oval, turned, type Point } from './cel';
import type { Pose } from './conductor';
import { drawBatonHand, drawOpenHand } from './hands';
import { drawHead } from './head';

export const SHEET = { width: 1092, height: 1400 } as const;
// Where the drawing starts on the sheet, leaving room for the baton above and beside him.
const MARGIN: Point = [96, 124];
const [RED, SHOE, CREAM] = ['#df1f26', '#f3b71f', '#fff6e4'];
const [RIM, DRUM, GOLD] = ['#df1f26', '#9d1a20', '#f3b71f'];
const FLOOR = 1112;
const LIMB = 56;

function drawPodium(ctx: CanvasRenderingContext2D): void {
    cel(ctx, DRUM, box(176, FLOOR + 30, 560, 108));
    flat(ctx, GOLD, box(176, FLOOR + 58, 560, 12), box(176, FLOOR + 110, 560, 10));
    cel(ctx, RIM, box(142, FLOOR, 628, 34));
}

function drawTail(ctx: CanvasRenderingContext2D, { dip, tail }: Pose): void {
    const root: Point = [270, 772 + dip];
    const far: Point = [-20 - tail * 34, 890 - tail * 60];
    const near: Point = [4 + tail * 40, 1078];
    flat(ctx, INK, hose([root, far, near, [176 + tail * 26, 1040 - tail * 22]], 12));
}

function drawShoe(ctx: CanvasRenderingContext2D, [x, y]: Point, toe: number): void {
    // Tapping lifts the toe, and the heel stays where it is.
    turned(ctx, [x - 40, y + 112], -toe, () => {
        ctx.translate(40, -112);
        const upper = filled(
            'M-70 0 C-82 40 -86 80 -80 110 C20 114 150 114 252 110 C262 30 206 -36 146 -38 C96 -38 66 -10 40 6 C0 20 -50 16 -70 0 Z',
        );
        cel(ctx, SHOE, upper);
        cel(ctx, SHOE, oval([-4, 0], 68, 19, 0.06));
        flat(
            ctx,
            INK,
            brush([-82, 84, 0, 96, 160, 94, 256, 84], 9),
            brush([70, 26, 82, 2, 104, -16, 132, -24], 10),
        );
    });
}

function drawLegs(ctx: CanvasRenderingContext2D, { sway, dip, toes }: Pose): void {
    const leg = (hip: Point, ankle: Point, bow: number, toe: number) => {
        drawShoe(ctx, ankle, toe);
        const middle = (hip[1] + ankle[1]) / 2;
        const knee: Point = [(hip[0] + ankle[0]) / 2 + bow, middle];
        flat(ctx, INK, hose([hip, knee, knee, ankle], LIMB));
    };
    leg([314 + sway * 0.6, 800 + dip], [264, 986], -8 + dip * 0.5, toes[0]);
    leg([462 + sway * 0.6, 800 + dip], [488, 1000], 26 + dip * 0.9, toes[1]);
}

function drawBody(ctx: CanvasRenderingContext2D): void {
    const chest = filled(
        'M326 470 C312 560 296 640 330 700 C420 730 520 710 558 668 C556 610 536 550 500 480 C440 460 380 460 326 470 Z',
    );
    flat(ctx, INK, chest);
    const shorts = filled(
        'M322 572 C342 640 400 672 470 670 C512 670 540 662 555 652 C572 708 560 756 522 787 C526 800 530 812 533 826 C492 840 446 849 394 850 C332 846 284 830 246 803 C250 790 254 776 257 762 C236 700 254 632 322 572 Z',
    );
    cel(ctx, RED, shorts);
    cel(ctx, CREAM, oval([411, 727], 26, 39, 0.16), oval([521, 722], 20, 38, 0.2));
    flat(
        ctx,
        INK,
        brush([338, 814, 400, 838, 482, 832, 524, 786], 9),
        brush([253, 756, 262, 776, 280, 789, 302, 796], 9),
        brush([394, 824, 394, 832, 396, 842, 396, 852], 9),
    );
}

function drawArm(ctx: CanvasRenderingContext2D, from: Point, to: Point, bend: Point): void {
    const near = (a: number, b: number) => a + (b - a) * 0.4;
    const start: Point = [near(from[0], bend[0]), near(from[1], bend[1])];
    flat(ctx, INK, hose([from, start, bend, to], LIMB - 6));
}

// Leans and squashes everything above his hips, so his feet stay where they stand.
function aboveHips(ctx: CanvasRenderingContext2D, pose: Pose, draw: () => void): void {
    ctx.save();
    ctx.translate(400 + pose.sway * 0.6, 800 + pose.dip);
    ctx.rotate(pose.lean);
    ctx.scale(1 / Math.sqrt(pose.squash), pose.squash);
    ctx.translate(-400, -800);
    draw();
    ctx.restore();
}

export function drawMickey(ctx: CanvasRenderingContext2D, pose: Pose): void {
    const { baton, free, wrists, elbows, spread, thumb, grip } = pose;
    ctx.save();
    ctx.translate(...MARGIN);
    drawPodium(ctx);
    drawTail(ctx, pose);
    drawLegs(ctx, pose);
    aboveHips(ctx, pose, () => {
        drawArm(ctx, [486, 548], baton, elbows[0]);
        drawBody(ctx);
        drawArm(ctx, [336, 530], free, elbows[1]);
        drawHead(ctx, pose);
        drawOpenHand(ctx, free, wrists[1], spread, thumb);
        drawBatonHand(ctx, baton, wrists[0], grip);
    });
    ctx.restore();
}
