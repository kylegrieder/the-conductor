import { WALL } from './architecture';
import type { Span } from './boxes';
import type { Put } from './pieces';
import { band } from './shapes';
import { addTimber, mitred, type Line, type Point } from './timber';

const BULB = '#ffe0a8';

// Eight sides round a middle, whose corners a turn of an eighth part moves to where its sides were.
export const ringAt = (x: number, y: number, z: number, radius: number, turn = 0): Line =>
    Array.from({ length: 9 }, (_, i): Point => {
        const angle = (i / 8) * Math.PI * 2 + turn;
        return [x - Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
    });

export const squareAt = (y: number, [w, e]: Span, [n, s]: Span): Line => [
    [w, y, n],
    [e, y, n],
    [e, y, s],
    [w, y, s],
    [w, y, n],
];

// A string of bulbs along the eaves, which must run clockwise for its ribbon to lean outwards.
export function addBulbs(put: Put, line: Line): void {
    const outer = mitred(line, 0.024).map(([x, y, z]) => [x, y - 0.014, z] as const);
    const inner = line.map(([x, y, z]) => [x, y + 0.014, z] as const);
    put(band(outer, inner), BULB, [0, 0, 0], undefined, WALL.neon);
}

// A string of bulbs up a slope or over an arch.
export function addBulbRib(put: Put, line: Line): void {
    line.slice(1).forEach((to, i) => {
        const from = line[i];
        if (from) addTimber(put, BULB, from, to, 0.012, 0.012, WALL.neon);
    });
}
