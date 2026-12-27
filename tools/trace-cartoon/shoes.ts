import { findAreas, maskOfAreas, type Areas } from './areas';
import { filmX, filmY, GRID, SCALE } from './film';
import { maskOf, type Gray, type Mask } from './grid';
import type { Frame } from './ink';
import { grow, open, shrink, spread } from './masks';

// The share of each area's rim that lies by ink or on the table.
function boundedShares(areas: Areas, nearInk: Mask, table: Mask): Map<number, number> {
    const rims = new Map<number, [all: number, bounded: number]>();
    for (let k = GRID.width; k < areas.ids.length - GRID.width; k++) {
        const id = areas.ids[k];
        if (!id || neighbourIds(areas, k).every(Boolean)) continue;
        const rim = rims.get(id) ?? [0, 0];
        rim[0]++;
        if (nearInk[k] || table[k]) rim[1]++;
        rims.set(id, rim);
    }
    return new Map([...rims].map(([id, [all, bounded]]) => [id, bounded / all]));
}

const neighbourIds = (areas: Areas, k: number) =>
    [k - 1, k + 1, k - GRID.width, k + GRID.width].map((q) => areas.ids[q]);

// The pale patches low down that ink or the table closes in.
export function findShoes({ gray, plate, table }: Frame, ink: Mask): Uint8Array {
    const pale = maskOf(GRID, (k) => {
        const x = filmX(k);
        const light = (gray[k] ?? 0) > (table[k] ? 172 : 197);
        return filmY(k) > 256 && !ink[k] && light && x > 160 && x < 465;
    });
    const areas = findAreas(open(pale, GRID, 6), GRID);
    const shares = boundedShares(areas, grow(ink, GRID, 7), table);
    const shoes = maskOfAreas(areas, ({ id, size, cy }) => {
        const y = cy / SCALE;
        return (shares.get(id) ?? 0) > 0.72 && size > 400 && y < 366 && y > 266;
    });
    const whole = spread(shoes, pale, GRID, 9);
    const cuffs = findCuffs(gray, ink, whole);
    // The shaded side of a raised shoe is only a little paler than the wall.
    const shaded = maskOf(GRID, (k) => {
        const past = (gray[k] ?? 0) - Math.max(plate[k] ?? 0, 165);
        return !table[k] && !ink[k] && past > 7 && filmY(k) > 256;
    });
    const shoesAndCuffs = whole.map((shoe, k) => shoe || (cuffs[k] ?? 0));
    return spread(shoesAndCuffs, shaded, GRID, 44);
}

// The small cuffs his legs go into, which are paler than the wall and lie against a shoe.
function findCuffs(gray: Gray, ink: Mask, shoes: Mask): Uint8Array {
    const pale = maskOf(GRID, (k) => {
        const [x, y] = [filmX(k), filmY(k)];
        return (gray[k] ?? 0) > 194 && !ink[k] && !shoes[k] && y > 240 && y < 366 && x > 160;
    });
    const areas = findAreas(open(pale, GRID, 1), GRID);
    const nearShoe = grow(shoes, GRID, 8);
    const shares = boundedShares(areas, grow(ink, GRID, 4), shoes);
    const light = new Map<number, number>();
    areas.ids.forEach((id, k) => id && light.set(id, (light.get(id) ?? 0) + (gray[k] ?? 0)));
    const touching = new Set(areas.ids.filter((id, k) => id && nearShoe[k]));
    const cuffs = maskOfAreas(areas, ({ id, size, x0, x1, y0, y1 }) => {
        const share = shares.get(id) ?? 0;
        const bright = (light.get(id) ?? 0) / size > 203.5;
        const small = size > 40 && size < 2200 && x1 - x0 < 45 * SCALE && y1 - y0 > 7;
        return small && touching.has(id) && share > (bright ? 0.55 : 0.85);
    });
    return spread(cuffs, pale, GRID, 3);
}

function isFlatGray({ gray, table }: Frame, k: number): boolean {
    const [x, y] = [filmX(k), filmY(k)];
    if (!table[k] || y <= 300 || x <= 200 || x >= 370) return false;
    const at = (q: number) => gray[q] ?? 0;
    const here = at(k);
    const { width } = GRID;
    const roughness = [-5, 5, -5 * width, 5 * width].reduce(
        (sum, step) => sum + Math.abs(here - at(k + step)),
        0,
    );
    return here > 98 && here < 158 && roughness < 26;
}

// The grey underside of a shoe with its toe up.
export function findSoles(frame: Frame, shoes: Mask): Uint8Array {
    const { gray, table } = frame;
    const flat = open(
        maskOf(GRID, (k) => isFlatGray(frame, k)),
        GRID,
        4,
    );
    const areas = findAreas(flat, GRID);
    const nearShoe = grow(shoes, GRID, 13);
    const touches = new Map<number, number>();
    for (let k = 0; k < flat.length; k++) {
        const id = areas.ids[k] ?? 0;
        if (flat[k] && nearShoe[k]) touches.set(id, (touches.get(id) ?? 0) + 1);
    }
    const seeds = maskOfAreas(
        areas,
        ({ id, size, cy }) => size > 1500 && cy / SCALE > 311 && (touches.get(id) ?? 0) > 30,
    );
    const within = maskOf(GRID, (k) => {
        const value = gray[k] ?? 0;
        return table[k] && value > 92 && value < 172 && !shoes[k];
    });
    return shrink(grow(spread(seeds, within, GRID, 4), GRID, 3), GRID, 3);
}
