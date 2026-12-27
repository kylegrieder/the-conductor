import { findAreas, nearestArea, type Area, type Areas } from './areas';
import { GRID, SCALE } from './film';
import { maskOf, type Mask } from './grid';
import { BUTTONS, SHORTS } from './hints';
import { grow, spread } from './masks';

// What a patch is painted as.
export const CREAM = 1;
export const RED = 2;
export const BUTTON = 3;
export const SHOE = 4;

function shoeShare(areas: Areas, area: Area, shoes: Mask): number {
    let shoe = 0;
    for (let y = area.y0; y <= area.y1; y++)
        for (let x = area.x0; x <= area.x1; x++) {
            const k = y * GRID.width + x;
            if (areas.ids[k] === area.id) shoe += shoes[k] ?? 0;
        }
    return shoe / area.size;
}

// His shorts are the largest patch at his middle.
function findShorts(areas: Areas): Area | undefined {
    return areas.list
        .filter(({ cy, size }) => cy / SCALE > 196 && cy / SCALE < 256 && size > 5000)
        .sort((a, b) => b.size - a.size)[0];
}

// Colours a patch by where it sits and how it is shaped, relative to his shorts.
function colourOf(area: Area, shorts: Area | undefined, inShoe: boolean): number {
    const y = area.cy / SCALE;
    if (inShoe || y > 280) return SHOE;
    if (area === shorts) return RED;
    if (!shorts) return CREAM;
    const { size, x0, x1, y0, y1, cx } = area;
    const fill = size / ((x1 - x0 + 1) * (y1 - y0 + 1));
    const tall = y1 - y0 > (x1 - x0) * 1.05;
    if (fill > 0.6 && size > 300 && size < 3000 && tall && y > 208 && y < 250) return BUTTON;
    const within = x0 > shorts.x0 - 4 && x1 < shorts.x1 + 4 && y > 226;
    const low = y > 224 || (size > 2600 && y > 206 && !(fill < 0.55));
    return within || (low && cx > shorts.x0 - 60 && cx < shorts.x1 + 24) ? RED : CREAM;
}

// Gives every pixel of his patches and shoes the number of its colour.
export function paint(inner: Mask, shoes: Mask, ink: Mask, drawing: number): Uint8Array {
    const fills = maskOf(GRID, (k) => inner[k] || shoes[k]);
    // Patches are named with their edges trimmed, so that a broken line does not join two.
    const nearInk = grow(ink, GRID, 2);
    const areas = findAreas(
        maskOf(GRID, (k) => fills[k] && !nearInk[k]),
        GRID,
    );
    const shorts = findShorts(areas);
    const colours = new Map<number, number>();
    for (const area of areas.list) {
        const inShoe = shoeShare(areas, area, shoes) > 0.25;
        if (area.size > 25) colours.set(area.id, colourOf(area, shorts, inShoe));
    }
    const hint = (at: readonly [number, number] | undefined, most: number, colour: number) => {
        if (!at) return;
        const id = nearestArea(areas, GRID, [at[0] * SCALE, at[1] * SCALE], most);
        if (id) colours.set(id, colour);
    };
    hint(SHORTS[drawing], 14000, RED);
    hint(BUTTONS[drawing], 4000, BUTTON);
    const seeds = Uint8Array.from(areas.ids, (id) => colours.get(id) ?? 0);
    const painted = spread(seeds, fills, GRID, 7);
    for (let k = 0; k < painted.length; k++)
        if (fills[k] && !painted[k]) painted[k] = shoes[k] ? SHOE : 0;
    return painted;
}
