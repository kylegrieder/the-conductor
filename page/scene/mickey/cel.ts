export type Point = readonly [x: number, y: number];
type Curve = readonly [from: Point, a: Point, b: Point, to: Point];

export const INK = '#14110f';
const LINE = 11;

// A filled outline, or a line with round ends and a width of its own.
export interface Shape {
    readonly path: Path2D;
    readonly width?: number;
}

export function oval([x, y]: Point, across: number, down: number, tilt = 0): Shape {
    const path = new Path2D();
    path.ellipse(x, y, across, down, tilt, 0, Math.PI * 2);
    return { path };
}

export const filled = (path: string): Shape => ({ path: new Path2D(path) });

export function box(left: number, top: number, wide: number, high: number): Shape {
    const path = new Path2D();
    path.rect(left, top, wide, high);
    return { path };
}

// Limbs have no elbows or knees, which is how cartoons of the time were drawn.
export function hose([from, a, b, to]: Curve, width: number): Shape {
    const path = new Path2D();
    path.moveTo(...from);
    path.bezierCurveTo(...a, ...b, ...to);
    return { path, width };
}

export const stick = (from: Point, to: Point, width: number): Shape =>
    hose([from, from, to, to], width);

// The start, the two handles and the end of a curve, each across and then down.
type Stroke = readonly [number, number, number, number, number, number, number, number];

function along([x0, y0, x1, y1, x2, y2, x3, y3]: Stroke, t: number): Point {
    const u = 1 - t;
    const at = (a: number, b: number, c: number, d: number) =>
        u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
    return [at(x0, x1, x2, x3), at(y0, y1, y2, y3)];
}

const STROKE_STEPS = 14;
// A line that swells in the middle and thins out at its ends, as a brush leaves it.
export function brush(curve: Stroke, width: number): Shape {
    const [there, back]: [Point[], Point[]] = [[], []];
    for (let i = 0; i <= STROKE_STEPS; i++) {
        const t = i / STROKE_STEPS;
        const [x, y] = along(curve, t);
        const [x0, y0] = along(curve, Math.max(t - 0.02, 0));
        const [x1, y1] = along(curve, Math.min(t + 0.02, 1));
        const half = (width / 2) * (0.25 + 0.75 * Math.sin(Math.PI * t));
        const long = Math.hypot(x1 - x0, y1 - y0) || 1;
        const [nx, ny] = [((y0 - y1) / long) * half, ((x1 - x0) / long) * half];
        there.push([x + nx, y + ny]);
        back.unshift([x - nx, y - ny]);
    }
    const path = new Path2D();
    [...there, ...back].forEach((point) => path.lineTo(...point));
    path.closePath();
    return { path };
}

type Brush = CanvasRenderingContext2D;

function lay(ctx: Brush, colour: string, { path, width }: Shape, extra: number): void {
    ctx.fillStyle = ctx.strokeStyle = colour;
    if (width === undefined) ctx.fill(path);
    if (!width && !extra) return;
    ctx.lineWidth = (width ?? 0) + extra;
    ctx.stroke(path);
}

// Shapes painted together share one ink line round the whole, as on a cel.
export function cel(ctx: Brush, paint: string, ...shapes: Shape[]): void {
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const shape of shapes) lay(ctx, INK, shape, LINE * 2);
    for (const shape of shapes) lay(ctx, paint, shape, 0);
}

// Flat colour with no line round it.
export function flat(ctx: Brush, paint: string, ...shapes: Shape[]): void {
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const shape of shapes) lay(ctx, paint, shape, 0);
}

export function inside(ctx: Brush, { path }: Shape, draw: () => void): void {
    ctx.save();
    ctx.clip(path);
    draw();
    ctx.restore();
}

export function turned(ctx: Brush, [x, y]: Point, angle: number, draw: () => void): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    draw();
    ctx.restore();
}
