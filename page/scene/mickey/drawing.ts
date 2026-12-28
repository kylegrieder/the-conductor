import type { Pose } from './conductor';
import { restPose } from './idle';
import type { Drawing, Point } from './reel';

// The film's own units, with room for his baton above and his box below.
export const SHEET = { width: 400, height: 440 } as const;
// The film is 537 units wide, and he fills all but its last few.
const [RIGHT_EDGE, TOP] = [517, -6];
const INK = '#14110f';
const [RED, DARK_RED, GOLD] = ['#df1f26', '#9d1a20', '#f3b71f'];
// Ink, face and gloves, shorts, buttons, shoes, tongue and the soles of his shoes.
const COLOURS = [INK, '#fff6e6', RED, '#fff6e6', GOLD, '#dd4a41', '#b9791b'] as const;
// A thin pale edge keeps black ink clear of a dark park at night.
const EDGE = '#fff6e6';

const between = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

// Curves through the middle of every side, which rounds the corners as a brush would.
export function traceOutline(path: Path2D, outline: readonly Point[]): void {
    const last = outline.at(-1);
    const [first] = outline;
    if (!last || !first) return;
    path.moveTo(...between(last, first));
    outline.forEach((point, i) => {
        path.quadraticCurveTo(...point, ...between(point, outline[i + 1] ?? first));
    });
    path.closePath();
}

const traced = (drawing: Drawing): readonly Path2D[] =>
    drawing.map((outlines) => {
        const path = new Path2D();
        for (const outline of outlines) traceOutline(path, outline);
        return path;
    });

export function createPictures(drawings: readonly Drawing[]): (pose: Pose) => readonly Path2D[] {
    const made = new Map<number, readonly Path2D[]>();
    return ({ drawing: index, rested }) => {
        const drawing = drawings[index] ?? [];
        if (rested !== undefined) return traced(restPose(drawing, rested));
        const known = made.get(index);
        if (known) return known;
        const picture = traced(drawing);
        made.set(index, picture);
        return picture;
    };
}

function drawBox(ctx: CanvasRenderingContext2D): void {
    const face = (colour: string, shape: string) => {
        const path = new Path2D(shape);
        ctx.fillStyle = colour;
        ctx.fill(path);
        ctx.stroke(path);
    };
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    face(DARK_RED, 'M88 384 H352 V432 H88 Z');
    face(RED, 'M116 322 H324 L360 370 H80 Z');
    face(GOLD, 'M80 370 H360 V384 H80 Z');
    ctx.fillStyle = GOLD;
    ctx.fillRect(90, 404, 260, 4);
}

export function drawMickey(ctx: CanvasRenderingContext2D, picture: readonly Path2D[]): void {
    ctx.save();
    ctx.translate(0, -TOP);
    drawBox(ctx);
    // He faced left in the film, and here the park is to his right.
    ctx.translate(RIGHT_EDGE, 0);
    ctx.scale(-1, 1);
    const [ink] = picture;
    const behind = picture[COLOURS.length];
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 3;
    for (const layer of [behind, ink]) if (layer) ctx.stroke(layer);
    ctx.fillStyle = INK;
    // The two ears cross in some drawings, and must not cancel out there.
    if (behind) ctx.fill(behind, 'nonzero');
    COLOURS.forEach((colour, i) => {
        const layer = picture[i];
        if (!layer) return;
        ctx.fillStyle = colour;
        ctx.fill(layer, 'evenodd');
    });
    ctx.restore();
}
