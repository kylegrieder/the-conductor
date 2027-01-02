import { BoxGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBlockHouse } from './flat-roofs';
import type { Pieces } from './pieces';

// The west corner of the block, and how far it runs along the street and back from it.
const CORNER = [-8.42, -35.02] as const;
const [LONG, DEEP, VERANDA] = [1.9, 1.5, 0.34];
const TURN = -Math.atan2(0.638, 0.77);
const [COS, SIN] = [Math.cos(TURN), Math.sin(TURN)];
const at = (along: number, back: number): readonly [x: number, z: number] => [
    CORNER[0] + along * COS - back * SIN,
    CORNER[1] - along * SIN - back * COS,
];
// Set back at the gallery's end, whose desert town stands open to the street.
const OPEN = { to: 1.24, back: 0.54 } as const;
const HALL = [
    at(0.05, OPEN.back),
    at(OPEN.to, OPEN.back),
    at(OPEN.to, VERANDA),
    at(LONG, VERANDA),
    at(LONG, DEEP),
    at(0.05, DEEP),
];

export const shootingFootprint = (): Flat => HALL.flat();

// The Shootin' Exposition and its neighbour under one weathered flat roof, with a tin veranda.
export function addShootingBlock(pieces: Pieces): void {
    addBlockHouse(pieces.group(0, 0), {
        ...{ outline: HALL, high: 0.58, windows: WALL.planks },
        ...{ wall: '#7d5f45', roof: '#7f858b', rim: '#9a9890' },
    });
    const [x, z] = at(LONG / 2, VERANDA / 2);
    const front = pieces.group(x, z, 1, { turn: TURN });
    front(new BoxGeometry(LONG + 0.1, 0.02, VERANDA + 0.12), '#a9adae', [0, 0.5, 0], (roof) => {
        roof.rotation.x = 0.3;
    });
    const [openX, openZ] = at((0.05 + OPEN.to) / 2, (VERANDA + OPEN.back) / 2);
    pieces.group(openX, openZ, 1, { turn: TURN })(
        new BoxGeometry(OPEN.to - 0.05, 0.05, OPEN.back - VERANDA),
        '#7f858b',
        [0, 0.57, 0],
    );
    const [sideX, sideZ] = at(-0.08, DEEP / 2);
    const side = pieces.group(sideX, sideZ, 1, { turn: TURN });
    side(new BoxGeometry(0.34, 0.02, DEEP + 0.1), '#a9adae', [0, 0.5, 0], (roof) => {
        roof.rotation.z = 0.3;
    });
}
