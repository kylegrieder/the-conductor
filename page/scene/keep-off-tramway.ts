import type { ResortMap } from '../map/types';
import { keepsOffSpots, type Round } from './keep-off-spots';
import { segments } from './outline';
import { bridges, LANE } from './streets';
import { TRAM, tramLine } from './tram-line';

type Spot = readonly [x: number, z: number];

const CLEAR = TRAM.width / 2 + 0.08;
const STEP = 0.15;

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
    return keepsOffSpots([...road, ...raisedStreets(map)]);
}
