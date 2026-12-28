import { BoxGeometry, IcosahedronGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, type Span } from './boxes';
import { boxFootprint } from './downtown-fronts';

import type { Pieces, Put } from './pieces';
import { CUTTING, RAMPS, UNDERPASS } from './underpass';

const [STONE, CAP, FLOOR, HEDGE] = ['#c3b7a4', '#a99c88', '#8b877f', '#4d7a3a'];
const { x, north, south, roads, depth } = UNDERPASS;
const FOOT = -depth - 0.05;
const DECK: Span = [north[0], south[1]];
const [WEST, EAST] = CUTTING.x;
const MEDIAN: Span = [-46.74, -46.52];

// The planted walls at either edge of the deck, whose outer faces hang down over the road.
function addPlantedWall(put: Put, [near, far]: Span): void {
    addBox(put, STONE, x, [-0.13, 0.42], [near, far]);
    addBox(put, CAP, [x[0] - 0.03, x[1] + 0.03], [0.4, 0.45], [near - 0.03, far + 0.03]);
    addBox(put, HEDGE, [x[0] + 0.06, x[1] - 0.06], [0.44, 0.52], [near + 0.06, far - 0.06]);
    for (let i = 0; i < 7; i++) {
        const bloom = i % 2 ? '#c95a86' : '#6b9a48';
        const at = [x[0] + 0.3 + i * 0.27, 0.53, (near + far) / 2] as const;
        put(new IcosahedronGeometry(0.1, 0), bloom, at);
    }
}

// A slab that follows the road down a ramp, with its top a little above the bed of the road.
function addSlope(put: Put, colour: string, [west, east]: Span, top: number): void {
    for (const { z, falls } of RAMPS) {
        const run = z[1] - z[0];
        const slab = new BoxGeometry(east - west, 0.06, Math.hypot(run, depth));
        put(
            slab,
            colour,
            [(west + east) / 2, top - 0.03 - depth / 2, (z[0] + z[1]) / 2],
            (part) => (part.rotation.x = falls * Math.atan(depth / run)),
        );
    }
}

function addRetainingWalls(put: Put): void {
    for (const edge of [WEST, EAST]) {
        const wall: Span = [edge - 0.04, edge + 0.04];
        addBox(put, STONE, wall, [FOOT, -0.02], [DECK[0], DECK[1]]);
        for (const { z } of RAMPS) {
            addBox(put, STONE, wall, [FOOT, 0.09], z);
            addBox(put, CAP, [edge - 0.055, edge + 0.055], [0.08, 0.11], z);
        }
    }
}

function addBelowDeck(put: Put): void {
    addBox(put, '#6f6b64', [WEST, EAST], [-0.12, -0.03], [DECK[0] + 0.02, DECK[1] - 0.02]);
    addBox(put, FLOOR, [WEST, EAST], [FOOT, -depth], DECK);
    addBox(put, '#a39884', MEDIAN, [FOOT, -0.1], [DECK[0] + 0.03, DECK[1] - 0.03]);
    for (const road of roads) {
        for (const z of [-1.5, 0, 1.4]) {
            const [lamp, up]: readonly [Span, Span] = [
                [road - 0.12, road + 0.12],
                [-0.13, -0.115],
            ];
            addBox(put, '#ffe2a0', lamp, up, [z - 0.03, z + 0.03], WALL.neon);
        }
    }
}

// The street stays level on its deck while the avenue dips beneath it.
export function addUnderpass(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addPlantedWall(put, north);
    addPlantedWall(put, south);
    addRetainingWalls(put);
    addSlope(put, FLOOR, [WEST, EAST], 0);
    addSlope(put, HEDGE, MEDIAN, 0.09);
    addBelowDeck(put);
}

export const underpassFootprints = (): readonly Flat[] => [
    boxFootprint(x, north),
    boxFootprint(x, south),
    ...RAMPS.map(({ z }) => boxFootprint([WEST - 0.06, EAST + 0.06], z)),
];
