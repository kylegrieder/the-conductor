import type { ResortMap } from '../map/types';
import { TRAM, tramLine } from './tram-line';

type Spot = readonly [x: number, z: number];

const CLEAR = TRAM.width / 2 + 0.08;
const CELL = 1;
const STEP = 0.15;
const cellOf = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;

// Tells whether a straight walk stays off the trams' road altogether.
export function keepsOffTramway(
    map: Pick<ResortMap, 'surroundings'>,
): (from: Spot, to: Spot) => boolean {
    const { curve, length } = tramLine(map);
    const filed = new Map<string, Spot[]>();
    for (const { x, z } of curve.getSpacedPoints(Math.ceil(length / 0.12))) {
        for (const dx of [-CLEAR, CLEAR]) {
            for (const dz of [-CLEAR, CLEAR]) {
                const cell = cellOf(x + dx, z + dz);
                filed.set(cell, [...(filed.get(cell) ?? []), [x, z]]);
            }
        }
    }
    return ([x0, z0], [x1, z1]) => {
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / STEP));
        for (let i = 0; i <= steps; i++) {
            const [x, z] = [x0 + ((x1 - x0) * i) / steps, z0 + ((z1 - z0) * i) / steps];
            const near = filed.get(cellOf(x, z));
            if (near?.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < CLEAR)) return false;
        }
        return true;
    };
}
