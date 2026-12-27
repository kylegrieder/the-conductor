import type { Drawing } from '../../page/scene/mickey/reel';
import { findAreas, joinAreas, maskOfAreas } from './areas';
import { BUTTON, CREAM, paint, RED, SHOE } from './colours';
import { filmX, GRID, SCALE, SOURCE } from './film';
import { maskOf, type Gray, type Mask } from './grid';
import { findBody, findTongue, type Lines } from './inside';
import { findInk, type Frame } from './ink';
import { blur, grow, shrink } from './masks';
import { contours, signedArea, simplify } from './outlines';
import { upscale } from './plate';
import { retouch } from './retouch';
import { findShoes, findSoles } from './shoes';

// A drawing this much short of paint has most likely leaked through a gap in its lines.
const SPARSE = 66000;
const FLOOR = 374;
// Specks of wall this small, about his feet, are flaws in the tracing.
const PINHOLE = 260;

function paintWithGap(frame: Frame, lines: Lines, drawing: number, gap: number) {
    const { inner, body } = findBody(frame, lines, drawing, gap);
    const painted = paint(inner, lines.shoes, lines.ink, drawing);
    const total = painted.reduce((sum, colour) => sum + (colour ? 1 : 0), 0);
    return { body, painted, total };
}

// Closes wider gaps in the lines when that wins back enough paint.
function paintFigure(frame: Frame, lines: Lines, drawing: number) {
    const first = paintWithGap(frame, lines, drawing, 2);
    if (first.total >= SPARSE) return first;
    const best = [3, 4, 5]
        .map((gap) => paintWithGap(frame, lines, drawing, gap))
        .reduce((a, b) => (b.total > a.total ? b : a));
    return best.total > first.total * 1.04 ? best : first;
}

function closeBody(body: Uint8Array): void {
    joinAreas(body, GRID, {
        anchor: (x, y) => x > 330 * SCALE && y > 180 * SCALE,
        piece: ({ y1, cx, cy }) => y1 < 374 * SCALE && cx > 320 * SCALE && cy > 170 * SCALE,
        widestGap: 150,
    });
    // Scratches on the film, and the table's own planks, lie below his feet.
    body.fill(0, FLOOR * SCALE * GRID.width);
    const wide = shrink(grow(body, GRID, 4), GRID, 4);
    for (let k = 250 * SCALE * GRID.width; k < body.length; k++)
        if (wide[k] && filmX(k) < 370) body[k] = 1;
    // His tail is so fine a line that smoothing would break it.
    const stout = grow(body, GRID, 1);
    for (let k = 180 * SCALE * GRID.width; k < body.length; k++)
        if (stout[k] && filmX(k) > 372) body[k] = 1;
    const narrow = shrink(grow(body, GRID, 2), GRID, 2);
    for (let k = 0; k < body.length; k++) body[k] = (body[k] ?? 0) | (narrow[k] ?? 0);
    const gaps = findAreas(
        maskOf(GRID, (k) => !body[k]),
        GRID,
    );
    const pinholes = maskOfAreas(gaps, ({ size, cy }) => size < PINHOLE && cy > 240 * SCALE);
    for (let k = 0; k < body.length; k++) if (pinholes[k]) body[k] = 1;
}

export function outlinesOf(mask: Mask, sigma: number, smallest: number) {
    return contours(blur(mask, GRID, sigma), GRID, 0.5)
        .filter((line) => Math.abs(signedArea(line)) > smallest)
        .map((line) =>
            simplify(line, 0.75).map(([x, y]) => [(x + 0.5) / SCALE, (y + 0.5) / SCALE] as const),
        );
}

// The layers of one frame of the clip, in the order the page fills them.
export function traceFrame(
    gray: ArrayLike<number>,
    plate: Gray,
    table: Mask,
    drawing: number,
): Drawing {
    const frame = { gray: retouch(upscale(gray, SOURCE), plate, drawing), plate, table };
    const ink = findInk(frame);
    const shoes = findShoes(frame, ink);
    const soles = findSoles(frame, shoes);
    const { body, painted } = paintFigure(frame, { ink, shoes, soles }, drawing);
    const tongue = findTongue(frame, ink);
    closeBody(body);
    const layers = [CREAM, RED, BUTTON, SHOE].map((colour) =>
        maskOf(GRID, (k) => painted[k] === colour),
    );
    return [
        outlinesOf(body, 1, 40),
        ...[...layers, tongue, soles].map((mask) => outlinesOf(mask, 0.9, 26)),
    ];
}
