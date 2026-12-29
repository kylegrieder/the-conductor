import survey from '../map/matterhorn.json';
import { drawnAt, trackSpots, type TrackSpot } from './matterhorn-track';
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
// Wide enough that the rock beside open track starts to rise only past the sleds.
const OPEN = 0.2;
const ROOF = 0.21;
const FLOOR = 0.05;

// The survey measured from the earth heaped inside the mountain, which is higher than the paths round it.
const HEAPED = 2.2;
const abovePaths = (metres: number): number =>
    metres + HEAPED * Math.min(1, Math.max(0, (metres - 7) / 9));

const surveyed = Float32Array.from(HEIGHTS, (letter, i) => {
    const digit = DIGITS.indexOf(letter);
    if (digit < 0) return NOTHING;
    const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)];
    return drawnAt(abovePaths(digit * unit)) + (noise(column * 1.7, row) - 0.5) * 0.06;
});
const heightAt = (column: number, row: number): number =>
    column < 0 || column >= COLUMNS || row < 0 || row >= ROWS
        ? NOTHING
        : (surveyed[row * COLUMNS + column] ?? NOTHING);

export function smoothRock(x: number, z: number): number {
    const [column, row] = [(x - WEST) / step, (z - NORTH) / step];
    const [c, r] = [Math.floor(column), Math.floor(row)];
    const [right, down] = [column - c, row - r];
    const across = (at: number) => heightAt(c, at) * (1 - right) + heightAt(c + 1, at) * right;
    return across(r) * (1 - down) + across(r + 1) * down;
}

interface Near {
    readonly spot: TrackSpot;
    readonly away: number;
}
const CELL = 0.4;
let cells: readonly ReadonlyMap<number, readonly TrackSpot[]>[] | undefined;
function cellsOf(): readonly ReadonlyMap<number, readonly TrackSpot[]>[] {
    cells ??= trackSpots().map((spots) => {
        const found = new Map<number, TrackSpot[]>();
        for (const spot of spots) {
            const key = Math.floor(spot.at.x / CELL) * 1024 + Math.floor(spot.at.z / CELL);
            const list = found.get(key);
            if (list) list.push(spot);
            else found.set(key, [spot]);
        }
        return found;
    });
    return cells;
}

// Every spot of each track within reach.
export function spotsNear(x: number, z: number, reach: number): readonly (readonly Near[])[] {
    const [west, east] = [Math.floor((x - reach) / CELL), Math.floor((x + reach) / CELL)];
    const [north, south] = [Math.floor((z - reach) / CELL), Math.floor((z + reach) / CELL)];
    return cellsOf().map((track) => {
        const near: Near[] = [];
        for (let column = west; column <= east; column++) {
            for (let row = north; row <= south; row++) {
                for (const spot of track.get(column * 1024 + row) ?? []) {
                    const [dx, dz] = [spot.at.x - x, spot.at.z - z];
                    if (dx * dx + dz * dz < reach * reach)
                        near.push({ spot, away: Math.sqrt(dx * dx + dz * dz) });
                }
            }
        }
        return near;
    });
}

// The nearest place of each pass that a track makes within reach.
export function passesBy(x: number, z: number, reach: number): readonly Near[] {
    return spotsNear(x, z, reach).flatMap((track) => {
        if (track.length === 0) return [];
        const near = track.toSorted((a, b) => a.spot.along - b.spot.along);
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
        if (spot.outside && away < OPEN) top = Math.min(top, spot.at.y - FLOOR);
    return top;
}
