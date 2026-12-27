import { neighbours, type Grid, type Mask } from './grid';

// One joined-up patch of a mask, with its box and middle.
export type Area = {
    id: number;
    size: number;
    x0: number;
    x1: number;
    y0: number;
    y1: number;
    cx: number;
    cy: number;
    edge: boolean;
};
export type Areas = Readonly<{ ids: Int32Array; list: readonly Area[] }>;
type Pixel = readonly [x: number, y: number];

function flood(mask: Mask, grid: Grid, ids: Int32Array, start: number, id: number): Area {
    const { width, height } = grid;
    const area = { id, size: 0, x0: width, x1: 0, y0: height, y1: 0, cx: 0, cy: 0, edge: false };
    const stack = [start];
    ids[start] = id;
    for (let k = stack.pop(); k !== undefined; k = stack.pop()) {
        const [x, y] = [k % width, Math.floor(k / width)];
        area.size++;
        area.cx += x;
        area.cy += y;
        area.x0 = Math.min(area.x0, x);
        area.x1 = Math.max(area.x1, x);
        area.y0 = Math.min(area.y0, y);
        area.y1 = Math.max(area.y1, y);
        if (!x || !y || x === width - 1 || y === height - 1) area.edge = true;
        for (const q of neighbours(grid, k))
            if (mask[q] && !ids[q]) {
                ids[q] = id;
                stack.push(q);
            }
    }
    area.cx /= area.size;
    area.cy /= area.size;
    return area;
}

export function findAreas(mask: Mask, grid: Grid): Areas {
    const ids = new Int32Array(grid.width * grid.height);
    const list: Area[] = [];
    for (let k = 0; k < ids.length; k++)
        if (mask[k] && !ids[k]) list.push(flood(mask, grid, ids, k, list.length + 1));
    return { ids, list };
}

// A mask of the pixels belonging to the areas that pass.
export function maskOfAreas(areas: Areas, keep: (area: Area) => boolean): Uint8Array {
    const kept = new Set(areas.list.filter(keep).map((area) => area.id));
    return Uint8Array.from(areas.ids, (id) => (kept.has(id) ? 1 : 0));
}

export function largest(areas: Areas): Area | undefined {
    return areas.list.reduce<Area | undefined>(
        (best, area) => (best && area.size <= best.size ? best : area),
        undefined,
    );
}

// The smallish area nearest to a point, for hints that name one by where it is.
export function nearestArea(
    areas: Areas,
    grid: Grid,
    [x, y]: Pixel,
    largestSize: number,
): number | undefined {
    let [closest, found]: [number, number | undefined] = [Infinity, undefined];
    for (let dx = -14; dx <= 14; dx++)
        for (let dy = -14; dy <= 14; dy++) {
            const id = areas.ids[(y + dy) * grid.width + x + dx];
            const area = id ? areas.list[id - 1] : undefined;
            const distance = dx * dx + dy * dy;
            if (area && area.size < largestSize && distance < closest)
                [closest, found] = [distance, area.id];
        }
    return found;
}

function pixelsOf(areas: Areas, grid: Grid, area: Area): Pixel[] {
    const pixels: Pixel[] = [];
    for (let y = area.y0; y <= area.y1; y++)
        for (let x = area.x0; x <= area.x1; x++)
            if (areas.ids[y * grid.width + x] === area.id) pixels.push([x, y]);
    return pixels;
}

function closestPair(loose: readonly Pixel[][], joined: readonly Pixel[]) {
    let best: { gap: number; index: number; from: Pixel; to: Pixel } | undefined;
    loose.forEach((pixels, index) => {
        // Every third pixel is near enough, and much quicker.
        for (let a = 0; a < pixels.length; a += 3)
            for (let b = 0; b < joined.length; b += 3) {
                const [from, to] = [pixels[a], joined[b]];
                if (!from || !to) continue;
                const gap = Math.hypot(from[0] - to[0], from[1] - to[1]);
                if (!best || gap < best.gap) best = { gap, index, from, to };
            }
    });
    return best;
}

function drawBridge(mask: Mask, grid: Grid, from: Pixel, to: Pixel, length: number): void {
    const steps = length * 2;
    for (let s = 0; s <= steps; s++) {
        const x = from[0] + ((to[0] - from[0]) * s) / (steps || 1);
        const y = from[1] + ((to[1] - from[1]) * s) / (steps || 1);
        for (let e = -1; e <= 1; e++)
            for (let f = -1; f <= 1; f++)
                mask[Math.round(y + e) * grid.width + Math.round(x + f)] = 1;
    }
}

export type Joining = Readonly<{
    // Which pixels of the largest area the others may be joined to.
    anchor: (x: number, y: number) => boolean;
    // Which other areas are pieces that have come apart from it.
    piece: (area: Area) => boolean;
    widestGap: number;
}>;

// Draws a line to each stray piece, nearest first, and rubs out those that are too far off.
export function joinAreas(mask: Mask, grid: Grid, { anchor, piece, widestGap }: Joining): void {
    const areas = findAreas(mask, grid);
    const main = largest(areas);
    if (!main) return;
    let joined = pixelsOf(areas, grid, main).filter(([x, y]) => anchor(x, y));
    const loose = areas.list
        .filter((area) => area !== main && piece(area))
        .map((area) => pixelsOf(areas, grid, area));
    while (loose.length && joined.length) {
        const pair = closestPair(loose, joined);
        if (!pair || pair.gap > widestGap) break;
        drawBridge(mask, grid, pair.from, pair.to, pair.gap);
        joined = joined.concat(loose[pair.index] ?? []);
        loose.splice(pair.index, 1);
    }
    for (const pixels of loose) for (const [x, y] of pixels) mask[y * grid.width + x] = 0;
}
