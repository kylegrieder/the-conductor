import { findAreas, largest, maskOfAreas, nearestArea, type Area, type Areas } from './areas';
import { filmX, GRID, SCALE } from './film';
import { maskOf, type Mask } from './grid';
import { OUTSIDE } from './hints';
import type { Frame } from './ink';
import { grow, open, spread } from './masks';

export type Lines = Readonly<{ ink: Mask; shoes: Mask; soles: Mask }>;

// Whether a patch that does not reach the edge of the frame is still background.
function isBackground({ gray, plate, table }: Frame, areas: Areas, area: Area): boolean {
    let [light, behind, change, onTable] = [0, 0, 0, 0];
    for (let y = area.y0; y <= area.y1; y++)
        for (let x = area.x0; x <= area.x1; x++) {
            const k = y * GRID.width + x;
            if (areas.ids[k] !== area.id) continue;
            light += gray[k] ?? 0;
            behind += plate[k] ?? 0;
            change += Math.abs((gray[k] ?? 0) - (plate[k] ?? 0));
            onTable += table[k] ?? 0;
        }
    const [value, difference, y] = [light / area.size, change / area.size, area.cy / SCALE];
    return (
        onTable / area.size > 0.4 ||
        (difference < 6 && value < 187) ||
        (y > 252 && value < Math.min(behind / area.size + 7, 200)) ||
        (y < 82 && area.size < 900)
    );
}

// What can be reached from the edge without squeezing through a gap in a line.
function findOutside(
    frame: Frame,
    { ink, shoes, soles }: Lines,
    free: Mask,
    drawing: number,
    gap: number,
): Uint8Array {
    const fat = grow(ink, GRID, gap);
    const open = maskOf(GRID, (k) => !fat[k] && !shoes[k] && !soles[k]);
    const areas = findAreas(open, GRID);
    const outside = new Set(
        areas.list
            .filter((a) => a.edge || (a.size >= 40 && isBackground(frame, areas, a)))
            .map((a) => a.id),
    );
    const hint = OUTSIDE[drawing];
    if (hint) {
        const id = nearestArea(areas, GRID, [hint[0] * SCALE, hint[1] * SCALE], 9000);
        if (id) outside.add(id);
    }
    const seeds = Uint8Array.from(areas.ids, (id) => (outside.has(id) ? 1 : 0));
    return spread(seeds, free, GRID, gap + 2);
}

// The patches his lines close in.
function findInside(frame: Frame, lines: Lines, drawing: number, gap: number): Uint8Array {
    const { ink, shoes, soles } = lines;
    const free = maskOf(GRID, (k) => !ink[k] && !shoes[k] && !soles[k]);
    const outside = findOutside(frame, lines, free, drawing, gap);
    const closed = findAreas(
        maskOf(GRID, (k) => free[k] && !outside[k] && !frame.table[k]),
        GRID,
    );
    const inner = maskOfAreas(
        closed,
        ({ size, cx, edge }) => size > 30 && cx / SCALE > 175 && cx / SCALE < 440 && !edge,
    );
    const solid = open(inner, GRID, 2);
    return spread(solid, inner, GRID, 6);
}

// The pieces of ink that are his and not the room's.
function hisInk({ table }: Frame, ink: Mask, inner: Mask): Uint8Array {
    const nearInner = grow(inner, GRID, 3);
    const areas = findAreas(ink, GRID);
    const main = largest(areas);
    const touches = new Map<number, number>();
    for (let k = 0; k < ink.length; k++) {
        const id = areas.ids[k] ?? 0;
        if (ink[k] && nearInner[k]) touches.set(id, (touches.get(id) ?? 0) + 1);
    }
    // Strokes on their own to his right are part of him too.
    const loose = ({ size, x0, x1, y0, y1, cx, cy }: Area) =>
        !table[Math.round(cy) * GRID.width + Math.round(cx)] &&
        size > 40 &&
        Math.max(x1 - x0, y1 - y0) > 14 &&
        cy > 90 * SCALE &&
        cy < 372 * SCALE &&
        cx > 330 * SCALE &&
        x1 < GRID.width - 1 &&
        y1 < 374 * SCALE;
    return maskOfAreas(areas, (a) => a === main || (touches.get(a.id) ?? 0) > 6 || loose(a));
}

// His whole silhouette before its stray pieces are joined, and the patches within it.
export function findBody(frame: Frame, lines: Lines, drawing: number, gap: number) {
    const inner = findInside(frame, lines, drawing, gap);
    const mine = hisInk(frame, lines.ink, inner);
    const nearShoe = grow(lines.shoes, GRID, 3);
    const nearSole = grow(lines.soles, GRID, 3);
    const body = maskOf(
        GRID,
        (k) => (lines.ink[k] && mine[k]) || inner[k] || nearShoe[k] || nearSole[k],
    );
    return { inner, body };
}

// The dark inside of his mouth is grey where his tongue is.
export function findTongue({ gray }: Frame, ink: Mask): Uint8Array {
    const grey = maskOf(GRID, (k) => {
        const value = gray[k] ?? 0;
        const y = k / GRID.width / SCALE;
        return ink[k] && value > 62 && value < 140 && y > 138 && y < 205 && filmX(k) < 330;
    });
    return maskOfAreas(findAreas(open(grey, GRID, 3), GRID), ({ size }) => size > 200);
}
