import type { ResortMap } from '../map/types';
import { segments } from './outline';
import { bridges, LANE } from './streets';
import { TRAM, tramLine } from './tram-line';

type Spot = readonly [x: number, z: number];
type Round = readonly [x: number, z: number, radius: number];

const CLEAR = TRAM.width / 2 + 0.08;
const CELL = 1;
const STEP = 0.15;
const cellOf = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;

// The parts of streets that stand on walls to pass over the trams.
function raisedStreets({ streets, surroundings }: ResortMap): readonly Round[] {
    const level = streets.filter(({ kind }) => kind !== 'freeway');
    const rise = bridges({ streets: level, surroundings });
    return level.flatMap(({ line, lanes }) =>
        segments(line).flatMap(([a, b]) => {
            const steps = Math.max(1, Math.ceil(a.distanceTo(b) / STEP));
            return Array.from({ length: steps + 1 }, (_, i) => a.clone().lerp(b, i / steps))
                .filter(({ x, y }) => rise(x, y) > 0.05)
                .map(({ x, y }): Round => [x, y, (lanes * LANE) / 2 + 0.1]);
        }),
    );
}

// Tells whether a straight walk stays off the trams' road, and off the walls of the bridge over it.
export function keepsOffTramway(map: ResortMap): (from: Spot, to: Spot) => boolean {
    const { curve, length } = tramLine(map);
    const road = curve
        .getSpacedPoints(Math.ceil(length / 0.12))
        .map(({ x, z }): Round => [x, z, CLEAR]);
    const filed = new Map<string, Round[]>();
    for (const round of [...road, ...raisedStreets(map)]) {
        const [x, z, radius] = round;
        const corners = [-radius, radius].flatMap((dx) =>
            [-radius, radius].map((dz) => cellOf(x + dx, z + dz)),
        );
        for (const cell of new Set(corners)) {
            const list = filed.get(cell);
            if (list) list.push(round);
            else filed.set(cell, [round]);
        }
    }
    return ([x0, z0], [x1, z1]) => {
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / STEP));
        for (let i = 0; i <= steps; i++) {
            const [x, z] = [x0 + ((x1 - x0) * i) / steps, z0 + ((z1 - z0) * i) / steps];
            const near = filed.get(cellOf(x, z));
            if (near?.some(([tx, tz, radius]) => Math.hypot(tx - x, tz - z) < radius)) return false;
        }
        return true;
    };
}
