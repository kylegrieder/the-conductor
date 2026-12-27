import { brush, cel, flat, INK, inside, filled, oval, turned, type Point } from './cel';
import type { Pose } from './conductor';

const [FACE, MOUTH, TONGUE] = ['#fff3e0', '#2a0b0d', '#d8232f'];
const SKULL: Point = [370, 340];
const NECK: Point = [400, 500];

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

interface Eye {
    readonly at: Point;
    readonly across: number;
    readonly long: number;
    readonly tilt: number;
}
const EYES: readonly Eye[] = [
    { at: [400, 283], across: 31, long: 54, tilt: -0.5 },
    { at: [474, 268], across: 24, long: 52, tilt: -0.6 },
];

function drawEye(ctx: CanvasRenderingContext2D, eye: Eye, { blink, look }: Pose): void {
    const { at, across, long, tilt } = eye;
    const place: Point = [at[0] + look[0] * 12, at[1] + look[1] * 10];
    if (blink < 0.2) {
        const [x, y] = [at[0], at[1] + 16];
        const ends = [x + 16, y + 20, x + across + 4, y + 4] as const;
        return flat(ctx, INK, brush([x - across - 4, y - 10, x - 14, y + 18, ...ends], 16));
    }
    turned(ctx, place, tilt, () => {
        const pupil = oval([0, 0], across, long * blink);
        flat(ctx, INK, pupil);
        // The slice cut from each eye is how cartoons of the time showed a gleam.
        const cut = filled(`M${across * 0.25} 2 L${-across - 9} ${long * 0.02} V${long * 0.62} Z`);
        inside(ctx, oval([0, 0], across + 1.5, long * blink + 1.5), () => flat(ctx, FACE, cut));
    });
}

function drawMouth(ctx: CanvasRenderingContext2D, drop: number): void {
    const lip = 482 + drop * 0.52;
    const mouth = filled(
        `M300 368 C312 420 330 ${452 + drop * 0.36} 362 ${468 + drop * 0.48} C388 ${lip + 6} 442 ${lip + 6} 464 ${474 + drop * 0.42} C474 ${472 + drop * 0.24} 482 471 486 468 C404 466 342 424 300 368 Z`,
    );
    flat(ctx, MOUTH, mouth);
    inside(ctx, mouth, () =>
        flat(
            ctx,
            TONGUE,
            oval([388, lip + 8], 42, 30 + drop * 0.12, -0.2),
            oval([444, lip + 6], 36, 28 + drop * 0.1, 0.25),
        ),
    );
    flat(
        ctx,
        INK,
        brush([296, 362, 340, 424, 404, 470, 512, 469], 11),
        brush([266, 390, 266, 356, 292, 344, 322, 354], 10),
    );
}

function drawMask(ctx: CanvasRenderingContext2D, drop: number): void {
    const chin = 506 + drop * 0.56;
    const jaw = filled(
        `M322 480 C340 ${chin - 8} 378 ${chin} 416 ${chin} C462 ${chin} 494 ${500 + drop * 0.2} 514 462 C450 440 380 440 322 480 Z`,
    );
    const face = filled(
        'M396 190 C340 178 283 214 283 264 C283 290 292 308 304 318 C276 306 240 322 233 356 C222 424 262 486 326 494 C390 474 440 470 512 470 C590 462 640 420 640 364 C640 320 600 290 546 291 C514 236 462 190 396 190 Z',
    );
    cel(ctx, FACE, jaw, face);
}

function drawCreases(ctx: CanvasRenderingContext2D): void {
    flat(
        ctx,
        INK,
        // The near side of the brow, which tells the two eyes apart
        brush([356, 360, 306, 318, 286, 280, 292, 246], 8),
        brush([290, 252, 300, 200, 366, 180, 413, 216], 8),
        brush([486, 350, 504, 318, 522, 292, 566, 291], 10),
        brush([405, 344, 420, 326, 440, 323, 455, 329], 8),
    );
}

function drawNose(ctx: CanvasRenderingContext2D): void {
    turned(ctx, [628, 302], 0.62, () => {
        flat(ctx, INK, oval([0, 0], 42, 58));
        flat(ctx, FACE, oval([-8, -33], 14, 6, -0.3));
    });
}

// Drawn from the side and a little in front, as he nearly always was: never face on.
export function drawHead(ctx: CanvasRenderingContext2D, pose: Pose): void {
    const { nod, roll, sway, mouth } = pose;
    const drop = mix(0, 78, mouth);
    ctx.save();
    ctx.translate(NECK[0] + sway, NECK[1] + nod);
    ctx.rotate(roll);
    ctx.translate(-NECK[0], -NECK[1]);
    turned(ctx, SKULL, pose.ears, () => {
        flat(ctx, INK, oval([297 - SKULL[0], 112 - SKULL[1]], 126, 109));
        flat(ctx, INK, oval([113 - SKULL[0], 325 - SKULL[1]], 105, 117));
    });
    flat(ctx, INK, oval(SKULL, 172, 161));
    drawMask(ctx, drop);
    drawMouth(ctx, drop);
    drawCreases(ctx);
    for (const eye of EYES) drawEye(ctx, eye, pose);
    drawNose(ctx);
    ctx.restore();
}
