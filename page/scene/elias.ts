import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addShops, shopsFootprint, shopsOverhang, type ShopRow } from './buena-fronts';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';

const [STONE, PALE, BRONZE, ROOF] = ['#e4d8bc', '#efe6d0', '#8a6a3e', '#d8d6ce'];
const GLASS = '#36454a';

// Elias & Company, a department store that steps back from the street in three tiers.
const TIERS: readonly Block[] = [
    {
        outline: [
            [1.42, 10.2],
            [4.27, 10.2],
            [4.3, 14.5],
            [4.12, 14.5],
            [2.5, 13],
            [1.9, 12.6],
            [1.42, 12.1],
        ],
        high: 0.96,
        wall: STONE,
        roof: ROOF,
        windows: WALL.deco,
        rim: PALE,
    },
    {
        outline: [
            [1.64, 10.42],
            [3.97, 10.42],
            [3.98, 12.68],
            [3.07, 12.7],
            [1.83, 11.52],
            [1.65, 11.35],
        ],
        from: 0.9,
        high: 1.24,
        wall: '#dccfb2',
        roof: '#cfcdc6',
        windows: WALL.deco,
        rim: PALE,
    },
    {
        outline: [
            [2.1, 10.75],
            [3.65, 10.75],
            [3.65, 12.2],
            [3.1, 12.2],
            [2.1, 11.2],
        ],
        from: 1.2,
        high: 1.42,
        wall: '#cfc2a6',
        roof: '#bdbcb6',
        rim: '#d8cdb4',
    },
];

const ROWS: readonly ShopRow[] = [
    {
        from: [1.13, 10.02],
        to: [1.12, 11.48],
        depth: 0.36,
        shops: [
            // The way in to Big Top Toys
            {
                width: 0.55,
                high: 0.88,
                wall: '#d8c49a',
                trim: '#a8342c',
                awning: ['#b8322c', '#f1e6cf'],
                parapet: 'curved',
            },
            {
                width: 0.95,
                high: 1.02,
                wall: '#cfc9bd',
                trim: BRONZE,
                pattern: WALL.deco,
                board: '#7d7a74',
            },
        ],
    },
    {
        from: [2.2, 13.12],
        to: [3.95, 14.5],
        depth: 0.4,
        shops: [
            {
                width: 0.7,
                high: 1.02,
                wall: STONE,
                trim: BRONZE,
                pattern: WALL.bare,
                ribs: { count: 5, colour: PALE },
            },
            { width: 0.8, high: 0.94, wall: STONE, trim: BRONZE, pattern: WALL.deco },
            {
                width: 0.7,
                high: 1.02,
                wall: STONE,
                trim: BRONZE,
                pattern: WALL.bare,
                ribs: { count: 5, colour: PALE },
            },
        ],
    },
];

const CORNER = { x: 1.58, z: 12.58 } as const;
const DOORS = 0.46;

// The rounded corner: glass doors, a broad bronze marquee, then louvred drums that step back.
function addCorner(pieces: Pieces): void {
    const { x, z } = CORNER;
    // The front faces south-west, towards the circle
    const put = pieces.group(x, z, 1, { turn: -Math.PI / 4 });
    const drum = (radius: number, from: number, to: number, colour: string) =>
        put(new CylinderGeometry(radius, radius, to - from, 32), colour, [0, (from + to) / 2, 0]);
    drum(DOORS, 0, 0.36, GLASS);
    around(14, (angle) => {
        const at = [Math.sin(angle) * DOORS, 0.18, Math.cos(angle) * DOORS] as const;
        put(new BoxGeometry(0.03, 0.36, 0.03), BRONZE, at, (post) => {
            post.rotation.y = angle;
        });
    });
    drum(0.63, 0.36, 0.385, PALE);
    drum(0.61, 0.385, 0.475, '#5d4a38');
    drum(0.63, 0.475, 0.5, PALE);
    drum(0.52, 0.5, 0.84, STONE);
    for (const y of [0.56, 0.635, 0.71, 0.785]) {
        drum(0.545, y, y + 0.022, PALE);
        drum(0.526, y + 0.022, y + 0.06, GLASS);
    }
    drum(0.56, 0.84, 0.87, PALE);
    drum(0.42, 0.87, 0.99, STONE);
    drum(0.445, 0.99, 1.015, PALE);
    addMarqueeLetters(put);
    addPylons(put);
}

// Cream blocks along the marquee stand for the letters of its name.
function addMarqueeLetters(put: Put): void {
    const count = 14;
    for (let i = 0; i < count; i++) {
        if (i === 5 || i === 7) continue;
        const angle = ((i - (count - 1) / 2) / count) * 1.7;
        const at = [Math.sin(angle) * 0.615, 0.43, Math.cos(angle) * 0.615] as const;
        put(
            new BoxGeometry(0.046, 0.064, 0.02),
            '#ffe9c0',
            at,
            (letter) => {
                letter.rotation.y = angle;
            },
            WALL.neon,
        );
    }
}

// Two fluted pylons that hold the corner between them.
function addPylons(put: Put): void {
    for (const side of [-1, 1]) {
        const x = side * 0.7;
        put(new BoxGeometry(0.2, 1.12, 0.34), STONE, [x, 0.56, -0.1]);
        put(new BoxGeometry(0.15, 0.1, 0.28), PALE, [x, 1.17, -0.1]);
        for (const step of [-0.055, 0, 0.055]) {
            put(new BoxGeometry(0.03, 0.98, 0.03), PALE, [x + step, 0.55, 0.075]);
        }
    }
}

export function addElias(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    TIERS.forEach((tier) => addBlockHouse(put, tier));
    ROWS.forEach((row) => addShops(pieces, row));
    addCorner(pieces);
    put(new BoxGeometry(0.42, 0.14, 0.6), '#aab2b4', [2.75, 1.48, 11.25]);
}

const pylon = (side: number): Flat => {
    const [sin, cos] = [Math.SQRT1_2, Math.SQRT1_2];
    const [out, along] = [-0.1, side * 0.7];
    return circle(CORNER.x + along * cos - out * sin, CORNER.z + along * sin + out * cos, 0.17);
};

export const eliasFootprints = (): readonly Flat[] => [
    ...TIERS.slice(0, 1).map(({ outline }) => flatOf(outline)),
    ...ROWS.map(shopsFootprint),
    circle(CORNER.x, CORNER.z, DOORS + 0.05),
    pylon(-1),
    pylon(1),
];
export const eliasRoofs = (): readonly Flat[] => [
    ...ROWS.map(shopsOverhang),
    circle(CORNER.x, CORNER.z, 0.66),
];
