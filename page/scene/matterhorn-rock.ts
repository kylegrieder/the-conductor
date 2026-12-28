import survey from '../map/matterhorn.json';
import { METRE, trackSpots, type TrackSpot } from './matterhorn-track';
import { noise } from './rock-shapes';

// The middle of the mountain on the map.
export const FOOT = [10.7, -44.1] as const;

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const { step, unit, x: WEST, z: NORTH, columns: COLUMNS, heights: HEIGHTS } = survey;
const ROWS = HEIGHTS.length / COLUMNS;
export const GRID = { step, west: WEST, north: NORTH, columns: COLUMNS, rows: ROWS } as const;

// Below the ground where there is no rock.
const NOTHING = -0.12;
// How far from its middle a track clears the rock, how much there is over a tunnel and under rails.
const CLEAR = 0.125;
const ROOF = 0.21;
const FLOOR = 0.05;

function surveyed(column: number, row: number): number {
    if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return NOTHING;
    const digit = DIGITS.indexOf(HEIGHTS[row * COLUMNS + column] ?? '.');
    if (digit < 0) return NOTHING;
    return digit * unit * METRE + (noise(column * 1.7, row) - 0.5) * 0.06;
}

export function smoothRock(x: number, z: number): number {
    const [column, row] = [(x - WEST) / step, (z - NORTH) / step];
    const [c, r] = [Math.floor(column), Math.floor(row)];
    const [right, down] = [column - c, row - r];
    const across = (at: number) => surveyed(c, at) * (1 - right) + surveyed(c + 1, at) * right;
    return across(r) * (1 - down) + across(r + 1) * down;
}

interface Near {
    readonly spot: TrackSpot;
    readonly away: number;
}
const CELL = 0.4;
let cells: ReadonlyMap<string, readonly TrackSpot[]>[] | undefined;
function cellsOf(): readonly ReadonlyMap<string, readonly TrackSpot[]>[] {
    cells ??= trackSpots().map((spots) => {
        const found = new Map<string, TrackSpot[]>();
        for (const spot of spots) {
            const key = `${Math.floor(spot.at.x / CELL)},${Math.floor(spot.at.z / CELL)}`;
            const list = found.get(key);
            if (list) list.push(spot);
            else found.set(key, [spot]);
        }
        return found;
    });
    return cells;
}

// The nearest place of each pass that a track makes within reach.
export function passesBy(x: number, z: number, reach: number): readonly Near[] {
    return cellsOf().flatMap((track) => {
        const near: Near[] = [];
        const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
        for (const i of [-1, 0, 1]) {
            for (const j of [-1, 0, 1]) {
                for (const spot of track.get(`${cx + i},${cz + j}`) ?? []) {
                    const away = Math.hypot(spot.at.x - x, spot.at.z - z);
                    if (away < reach) near.push({ spot, away });
                }
            }
        }
        near.sort((a, b) => a.spot.along - b.spot.along);
        const passes: Near[] = [];
        near.forEach((each, i) => {
            const last = near[i - 1];
            if (!last || each.spot.along - last.spot.along > 0.3) passes.push(each);
            else if (each.away < (passes.at(-1)?.away ?? Infinity)) passes.splice(-1, 1, each);
        });
        return passes;
    });
}

// The rock's height, dug out where a track is in the open and built up where one is under cover.
export function rockAt(x: number, z: number): number {
    const passes = passesBy(x, z, CLEAR * 2);
    let top = smoothRock(x, z);
    for (const { spot, away } of passes) {
        if (spot.outside) continue;
        const slack = Math.max(0, away - CLEAR) / CLEAR;
        top = Math.max(top, spot.at.y + ROOF - slack * 0.3);
    }
    for (const { spot, away } of passes)
        if (spot.outside && away < CLEAR) top = Math.min(top, spot.at.y - FLOOR);
    return top;
}
