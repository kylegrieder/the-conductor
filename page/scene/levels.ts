import { BufferGeometry, Float32BufferAttribute } from 'three';

import type { Flat } from '../map/types';
import { rectangle } from './boxes';
import { placed } from './outline';
import type { Pieces } from './pieces';
import { band } from './shapes';

const ROOFS = {
    white: '#e9ebe7',
    pale: '#dbe2de',
    mint: '#c3cfcb',
    grey: '#b7bbb5',
    steel: '#93a4ab',
    slate: '#6b7a86',
    tan: '#cdc19b',
    stone: '#a79d8f',
    teal: '#8fc9b8',
    berry: '#b34a58',
    red: '#cf4f55',
    clay: '#a96a5a',
    olive: '#77745f',
} as const;

// One level of a roof by where its sides lie and how high the height survey found it in metres,
// at both its west and its east side where it slopes.
export type Level = readonly [
    roof: keyof typeof ROOFS,
    west: number,
    east: number,
    north: number,
    south: number,
    high: number,
    highEast?: number,
];

export interface Hall {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    readonly wall: string;
    readonly windows?: number;
    readonly levels: readonly Level[];
}

// How tall a metre is drawn.
export const METRE = 0.115;

type Corner = readonly [x: number, y: number, z: number];

function quad([a, b, c, d]: readonly [Corner, Corner, Corner, Corner]): BufferGeometry {
    const geometry = new BufferGeometry();
    const corners = [a, d, c, a, c, b].flat();
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
    geometry.computeVertexNormals();
    return geometry;
}

// A building of many roofs, each at the height and slope that it really has.
export function addHall(pieces: Pieces, { x, z, turn, wall, windows, levels }: Hall): void {
    const put = pieces.group(x, z, 1, { turn });
    for (const [roof, west, east, north, south, high, highEast = high] of levels) {
        const [low, top] = [high * METRE, highEast * METRE];
        const corners = [
            [west, low, north],
            [east, top, north],
            [east, top, south],
            [west, low, south],
        ] as const;
        const loop = [...corners, corners[0]];
        const foot = loop.map(([cx, , cz]) => [cx, 0, cz]);
        put(band(foot, loop), wall, [0, 0, 0], undefined, windows);
        put(quad(corners), ROOFS[roof], [0, 0, 0]);
    }
}

export const hallFootprints = ({ levels, ...place }: Hall): readonly Flat[] =>
    levels.map(([, west, east, north, south]) =>
        placed(place, rectangle([west, east], [north, south])),
    );
