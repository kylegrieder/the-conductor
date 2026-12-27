import { mickeyParts, type Part } from './figure';
import type { Pose } from './pose';

// Room for his baton above, and for the box he stands on below.
export const SHEET = { width: 400, height: 440 } as const;
const INK = '#14110f';
const [RED, DARK_RED, GOLD] = ['#df1f26', '#9d1a20', '#f3b71f'];
// A thin pale edge keeps black ink clear of a dark park at night.
const [EDGE, EDGE_WIDTH] = ['#fff6e6', 3.2];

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
    face(GOLD, 'M80 370H360V384H80Z');
    ctx.fillStyle = GOLD;
    ctx.fillRect(90, 404, 260, 4);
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
