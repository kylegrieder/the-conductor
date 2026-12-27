export type Point = readonly [x: number, y: number];

export const INK = '#120f14';
const LINE = 2.6;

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

export function closed(draw: (path: Path2D) => void): Shape {
    const path = new Path2D();
    draw(path);
    path.closePath();
    return { path };
}

// Limbs with no elbows or knees, which is how cartoons of the time were drawn.
export function hose(a: Point, b: Point, c: Point, d: Point, width: number): Shape {
    const path = new Path2D();
    path.moveTo(...a);
    path.bezierCurveTo(...b, ...c, ...d);
    return { path, width };
}

export function stick(from: Point, to: Point, width: number): Shape {
    const path = new Path2D();
    path.moveTo(...from);
    path.lineTo(...to);
    return { path, width };
}

function lay(ctx: CanvasRenderingContext2D, colour: string, shape: Shape, extra: number): void {
    ctx.lineWidth = (shape.width ?? 0) + extra;
    ctx.fillStyle = ctx.strokeStyle = colour;
    if (shape.width === undefined) ctx.fill(shape.path);
    if (ctx.lineWidth && (extra || shape.width)) ctx.stroke(shape.path);
}

// Shapes painted together share one ink line round the whole, as on a cel.
export function cel(ctx: CanvasRenderingContext2D, paint: string, ...shapes: Shape[]): void {
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const shape of shapes) lay(ctx, INK, shape, LINE * 2);
    for (const shape of shapes) lay(ctx, paint, shape, 0);
}

// Flat colour with no line round it.
export function flat(ctx: CanvasRenderingContext2D, paint: string, ...shapes: Shape[]): void {
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const shape of shapes) lay(ctx, paint, shape, 0);
}
