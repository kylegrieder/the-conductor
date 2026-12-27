import { mickeyParts, type Part } from './figure';
import type { Pose } from './pose';

// Room for his baton above, and for the box he stands on below.
export const SHEET = { width: 400, height: 440 } as const;
const INK = '#14110f';
const [RED, DARK_RED, GOLD] = ['#df1f26', '#9d1a20', '#f3b71f'];
// A thin pale edge keeps black ink clear of a dark park at night.
const [EDGE, EDGE_WIDTH] = ['#fff6e6', 2.5];

function drawBox(ctx: CanvasRenderingContext2D): void {
    const face = (colour: string, shape: string) => {
        ctx.fillStyle = colour;
        const path = new Path2D(shape);
        ctx.fill(path);
        ctx.stroke(path);
    };
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    face(DARK_RED, 'M88 384H352V432H88Z');
    face(RED, 'M116 322H324L360 370H80Z');
    ctx.fillStyle = '#992125';
    ctx.beginPath();
    ctx.ellipse(220, 350, 108, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    face(GOLD, 'M80 370H360V384H80Z');
    ctx.fillStyle = GOLD;
    ctx.fillRect(90, 403, 260, 3);
    ctx.fillRect(90, 411, 260, 2);
    ctx.fillStyle = '#ffe69d';
    ctx.fillRect(83, 372, 274, 3);
    face(GOLD, 'M194 408L220 388L246 408L220 428Z');
    face(RED, 'M207 408L220 398L233 408L220 418Z');
}

function drawParts(ctx: CanvasRenderingContext2D, parts: readonly Part[], edge: boolean): void {
    for (const { at, angle, strokes } of parts) {
        ctx.save();
        ctx.translate(...at);
        ctx.rotate(angle);
        for (const { path: shape, fill, line, width = 0 } of strokes) {
            const path = new Path2D(shape);
            if (edge) {
                ctx.strokeStyle = EDGE;
                ctx.lineWidth = width + EDGE_WIDTH * 2;
                ctx.stroke(path);
                continue;
            }
            if (fill) {
                ctx.fillStyle = fill;
                ctx.fill(path);
            }
            if (line) {
                ctx.strokeStyle = line;
                ctx.lineWidth = width;
                ctx.stroke(path);
            }
        }
        ctx.restore();
    }
}

export function drawMickey(ctx: CanvasRenderingContext2D, pose: Pose): void {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    drawBox(ctx);
    const parts = mickeyParts(pose);
    ctx.save();
    ctx.translate(20, 0);
    drawParts(ctx, parts, true);
    drawParts(ctx, parts, false);
    ctx.restore();
}
