import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';

import type { Flat } from '../map/types';
import { HOURS } from './architecture';
import { addBox } from './boxes';
import { addFront, addOval, alongWall, type Spot } from './downtown-fronts';
import { addBlockHouse } from './flat-roofs';
import { circle } from './outline';
import { lightsOut, type Pieces, type Put } from './pieces';
import { addTrellis, trellisCover, type Trellis } from './roof-units';
import { band } from './shapes';

const [RED, MAROON, TEAL, BEIGE] = ['#c93a40', '#8e3f46', '#5aa79f', '#b4b29b'];
const [WHITE, TIMBER, STONE] = ['#eeede7', '#6b4a37', '#b7b1a4'];

type GroundBox = readonly [
    ...at: readonly [x: number, z: number],
    ...size: readonly [wide: number, deep: number, high: number],
    colour: string,
];

// Kiosks, crates, trailers and walls that stand on the ground, where the aerial photograph shows them.
const GROUND_BOXES: readonly GroundBox[] = [
    // The bar and the kiosk on the bowling alley's lawn, and its white loungers
    [-41.12, -6.2, 0.5, 0.26, 0.3, RED],
    [-40.14, -4.85, 0.22, 0.2, 0.26, RED],
    ...[-40.95, -40.75, -40.55].map((x): GroundBox => [x, -5.3, 0.1, 0.22, 0.05, WHITE]),
    // The yard behind the Creole restaurant
    [-43.2, 3.32, 0.55, 0.26, 0.2, TEAL],
    [-42.72, 3.32, 0.2, 0.22, 0.18, WHITE],
    [-41.85, 3.3, 0.9, 0.1, 0.1, STONE],
    [-42.2, 3.66, 2.3, 0.05, 0.24, WHITE],
    // The store room behind the curved shops
    [-34.62, -2.92, 0.44, 0.34, 0.36, WHITE],
    // Crates in the yard of the brick shop
    [-50, 3.75, 0.5, 0.24, 0.12, STONE],
    [-49.75, 4.25, 0.6, 0.16, 0.08, WHITE],
    // Trailers behind the food hall and the pub
    ...[-53.55, -53.12, -52.72].map((x): GroundBox => [x, 9.85, 0.24, 0.2, 0.18, BEIGE]),
    [-53.2, 10.5, 0.44, 0.28, 0.24, BEIGE],
    [-52.68, 10.6, 0.24, 0.2, 0.2, BEIGE],
    [-54.22, 10.82, 0.44, 0.24, 0.2, WHITE],
    [-54.2, 11.4, 0.28, 0.34, 0.24, BEIGE],
    [-53.3, 11.08, 0.24, 0.22, 0.2, WHITE],
    [-51.38, 10.45, 0.26, 0.66, 0.26, TEAL],
];

// The shops at the foot of the hotel's northern wing, whose roof is a terrace of clay.
const TERRACE: readonly Spot[] = [
    [-31.82, 4.56],
    [-31, 4.82],
    [-28.6, 5.02],
    [-28.6, 5.18],
    [-31.98, 5.18],
];
const TERRACE_HIGH = 0.6;

const TRELLISES: readonly Trellis[] = [
    // Over that terrace, over the store's arch, and over the sweet shop's front
    {
        line: [
            [-28.7, 5.14],
            [-30.95, 5.14],
        ],
        ...{ reach: 0.16, base: TERRACE_HIGH - 0.02, high: 0.9, colour: TIMBER },
    },
    {
        line: [
            [-30.95, 5.14],
            [-31.8, 5.12],
        ],
        ...{ reach: 0.34, base: TERRACE_HIGH - 0.02, high: 0.93, colour: TIMBER },
    },
    {
        line: [
            [-19.3, 4.46],
            [-20.55, 4.62],
        ],
        ...{ reach: 0.42, high: 0.68, colour: '#7a4350' },
    },
    {
        line: [
            [-33.05, 3.94],
            [-34.35, 2.82],
        ],
        ...{ reach: 0.34, high: 0.52, colour: TIMBER },
    },
    // The gateway to the passage between the two, on posts of its own
    {
        line: [
            [-31.86, 4.4],
            [-32.72, 4.02],
        ],
        ...{ reach: 0.3, high: 0.56, colour: TIMBER, gap: 0.11, free: true },
    },
];

function addHotelShops(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const [high, rail] = [TERRACE_HIGH, '#e3d9a8'];
    addBlockHouse(put, { outline: TERRACE, high, wall: '#7b5a44', roof: '#b97f5e', rim: rail });
    for (const [from, to] of [
        [TERRACE[1], TERRACE[0]],
        [TERRACE[2], TERRACE[1]],
    ]) {
        if (!from || !to) continue;
        addFront(pieces, {
            from: to,
            to: from,
            posts: '#4a3c44',
            sign: '#efe9dc',
            shade: TIMBER,
            high: 0.38,
        });
    }
}

// Square cloths over the tables at the restaurants' terraces.
const SAILS: readonly (readonly [x: number, z: number, colour: string])[] = [
    ...(
        [
            [-27.45, 1.62],
            [-27.1, 1.85],
            [-27.5, 2.75],
            [-27.1, 2.85],
            [-26.8, 3.2],
            [-27.3, 3.3],
            [-26.88, 3.9],
        ] as const
    ).map(([x, z]) => [x, z, '#52b4da'] as const),
    ...[3.62, 4.45].map((z) => [-55.36, z, RED] as const),
];

function addSails(put: Put): void {
    for (const [x, z, colour] of SAILS) {
        put(new CylinderGeometry(0.01, 0.01, 0.34, 4), '#4a4a48', [x, 0.17, z]);
        const cloth = new ConeGeometry(0.29, 0.06, 4).rotateY(Math.PI / 4 + 0.25);
        put(cloth, colour, [x, 0.36, z]);
    }
}

// A white awning that curves round the restaurant's garden, towards the street.
const AWNING: readonly Spot[] = [
    [-26.86, 1.98],
    [-26.74, 2.4],
    [-26.56, 2.8],
    [-26.3, 3.14],
];

function addAwning(put: Put): void {
    const edge = (out: number, y: number) => AWNING.map(([x, z]) => [x + out, y, z - out * 0.4]);
    put(band(edge(-0.14, 0.44), edge(0.14, 0.4)), WHITE, [0, 0, 0]);
    for (const [x, z] of AWNING)
        addBox(put, WHITE, [x - 0.012, x + 0.012], [0, 0.42], [z - 0.012, z + 0.012]);
}

const POND = { x: -54.9, z: 0.02, wide: 0.42, deep: 0.2, turn: 0.25 } as const;
const LEAF_BED = { x: -57.5, z: 0.48, wide: 0.26, deep: 0.54, turn: 0.2 } as const;
const MAROON_POSTS: readonly Spot[] = [
    [-55.72, -0.98],
    [-55.28, -0.98],
    [-55.72, -0.56],
    [-55.28, -0.56],
];

// The trading post's garden: a pool, a dark red canopy, and boards round the doors being rebuilt.
function addTradingPostYard(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addOval(put, [POND.x, 0.035, POND.z], [POND.wide, POND.deep], '#a08d72', POND.turn);
    addOval(put, [POND.x, 0.05, POND.z], [POND.wide * 0.8, POND.deep * 0.74], '#27434a', POND.turn);
    for (const [x, z] of MAROON_POSTS) {
        addBox(put, TIMBER, [x - 0.015, x + 0.015], [0, 0.42], [z - 0.015, z + 0.015]);
    }
    addBox(put, MAROON, [-55.8, -55.2], [0.42, 0.45], [-1.04, -0.5]);
    const wall = alongWall(pieces, [-55.65, -1.5], [-52.95, -1.5]);
    for (const at of [-0.62, 0.62]) {
        addBox(wall.put, '#8a4a34', [at - 0.36, at + 0.36], [0, 0.31], [0, 0.07]);
        addBox(wall.put, '#96b2ba', [at - 0.09, at + 0.09], [0, 0.29], [0.02, 0.085]);
    }
}

// A leaf-shaped bed of red leaves that divides the square from the walk to the hotel.
function addLeafBed(put: Put): void {
    const { x, z, wide, deep, turn } = LEAF_BED;
    addOval(put, [x, 0.035, z], [wide, deep], '#c4bfb2', turn);
    addOval(put, [x, 0.055, z], [wide * 0.82, deep * 0.86], '#5a4a34', turn);
    for (let i = 0; i < 9; i++) {
        const [across, along] = [((i % 3) - 1) * 0.12, (Math.floor(i / 3) - 1) * 0.27];
        const bush = new IcosahedronGeometry(0.075, 0);
        put(bush, i % 2 ? '#8d3f3b' : '#5c7a3c', [x + across, 0.12, z + along]);
    }
}

// Timbers that fan out over the clay terrace on the corner of the big store.
function addStoreTerrace(pieces: Pieces): void {
    const { put } = alongWall(pieces, [-23.35, 5.62], [-24.35, 6.3]);
    addBox(put, TIMBER, [-0.56, 0.56], [1.13, 1.16], [-0.17, -0.14]);
    for (let i = 0; i < 8; i++) {
        const x = -0.525 + i * 0.15;
        const post = [x - 0.014, x + 0.014] as const;
        addBox(put, TIMBER, post, [0.9, 1.14], [-0.17, -0.142]);
        const beam = new BoxGeometry(0.028, 0.03, 0.62);
        put(beam, TIMBER, [x * 1.1, 1.172, 0], (piece) => (piece.rotation.y = x * 0.5));
    }
}

export function addDowntownYards(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z, wide, deep, high, colour] of GROUND_BOXES) {
        addBox(put, colour, [x - wide / 2, x + wide / 2], [0, high], [z - deep / 2, z + deep / 2]);
    }
    TRELLISES.forEach((trellis) => addTrellis(pieces, trellis));
    addHotelShops(lightsOut(pieces, HOURS.untilTen));
    addSails(put);
    addAwning(put);
    addTradingPostYard(pieces);
    addLeafBed(put);
    addStoreTerrace(pieces);
}

const ovalFootprint = ({ x, z, wide, deep, turn }: typeof POND | typeof LEAF_BED): Flat =>
    Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const [across, along] = [Math.cos(angle) * wide, Math.sin(angle) * deep];
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        return [x + across * cos + along * sin, z - across * sin + along * cos];
    }).flat();

const boxAround = (x: number, z: number, wide: number, deep: number): Flat => [
    ...[x - wide / 2, z - deep / 2, x + wide / 2, z - deep / 2],
    ...[x + wide / 2, z + deep / 2, x - wide / 2, z + deep / 2],
];

export const downtownYardFootprints = (): readonly Flat[] => [
    ...GROUND_BOXES.map(([x, z, wide, deep]) => boxAround(x, z, wide + 0.04, deep + 0.04)),
    ...[...SAILS, ...AWNING, ...MAROON_POSTS].map(([x, z]) => circle(x, z, 0.04)),
    TERRACE.flat(),
    ...TRELLISES.filter(({ base }) => !base).flatMap(trellisPosts),
    ...[POND, LEAF_BED].map(ovalFootprint),
    boxAround(-54.9, -1.45, 0.78, 0.2),
    boxAround(-53.68, -1.45, 0.78, 0.2),
];

const trellisPosts = (trellis: Trellis): readonly Flat[] =>
    trellisCover(trellis).flatMap(
        ([cx = 0, cz = 0, dx = 0, dz = 0, bx = 0, bz = 0, ax = 0, az = 0]) => {
            const outer = [circle(ax, az, 0.05), circle(bx, bz, 0.05)];
            return trellis.free ? [...outer, circle(cx, cz, 0.05), circle(dx, dz, 0.05)] : outer;
        },
    );

// What the cloths and beams cover, where guests can walk but nothing should grow.
export const downtownYardCovers = (): readonly Flat[] => [
    // The slats reach a little further than their beam
    ...TRELLISES.flatMap(({ line, reach }) => trellisCover({ line, reach: reach + 0.09 })),
    ...SAILS.map(([x, z]) => circle(x, z, 0.3)),
    ...AWNING.map(([x, z]) => circle(x, z, 0.24)),
    boxAround(-55.5, -0.77, 0.7, 0.64),
];
