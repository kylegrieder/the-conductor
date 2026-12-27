import { brush, cel, flat, INK, filled, oval, stick, turned, type Point } from './cel';

const WHITE = '#ffffff';

const cuff = () => stick([-26, -4], [26, -4], 32);

// Both hands are drawn with the wrist at the origin and the fingers pointing up.
export function drawOpenHand(
    ctx: CanvasRenderingContext2D,
    at: Point,
    angle: number,
    spread: number,
    thumb: number,
): void {
    turned(ctx, at, angle, () => {
        const finger = (i: number) =>
            stick([i * 27, -84], [i * (32 + spread * 22), -164 + Math.abs(i) * 12], 48);
        cel(ctx, WHITE, stick([thumb * 34, -46], [thumb * (84 + spread * 10), -84], 44));
        cel(ctx, WHITE, finger(1));
        cel(ctx, WHITE, finger(-1));
        cel(ctx, WHITE, finger(0));
        cel(ctx, WHITE, oval([0, -58], 58, 52));
        // Hides the ink between the palm and the fingers that grow from it
        flat(
            ctx,
            WHITE,
            stick([-26, -88], [26, -88], 34),
            stick([thumb * 30, -52], [thumb * 54, -66], 34),
        );
        const dart = (x: number) => brush([x, -92, x * 0.96, -80, x * 0.92, -70, x * 0.88, -56], 9);
        flat(ctx, INK, dart(-26), dart(0), dart(26));
        cel(ctx, WHITE, cuff());
    });
}

// The baton is held between the thumb and the first finger, with the little finger in the air.
export function drawBatonHand(
    ctx: CanvasRenderingContext2D,
    at: Point,
    angle: number,
    baton: number,
): void {
    turned(ctx, at, angle, () => {
        cel(ctx, WHITE, stick([-24, -64], [-76, -96], 38));
        turned(ctx, [14, -92], baton, () => {
            cel(ctx, '#fff8e8', stick([0, 46], [0, -232], 7));
            cel(ctx, '#c98a3c', oval([0, 46], 11, 15));
        });
        cel(ctx, WHITE, oval([0, -62], 60, 54));
        cel(ctx, WHITE, stick([-22, -100], [8, -84], 40));
        cel(ctx, WHITE, stick([2, -118], [34, -96], 42));
        cel(ctx, WHITE, stick([44, -50], [38, -92], 38));
        flat(ctx, WHITE, oval([4, -58], 48, 34));
        const fold = filled('M-30 -52 C-18 -40 -4 -38 10 -42 C-4 -32 -22 -34 -30 -52 Z');
        flat(ctx, INK, fold);
        cel(ctx, WHITE, cuff());
    });
}
