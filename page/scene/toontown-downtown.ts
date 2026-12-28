import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { wedge } from './shapes';
import { addTimber } from './timber';

type Spot = readonly [x: number, z: number];

const [BRICK, STONE, BLUE, DARK] = ['#b8442e', '#d9b48c', '#3f77b0', '#2f2628'];
const [TURQUOISE, FLUTES, CONE] = ['#6fb8d0', '#e0c29a', '#8a3a3e'];
const SIDES = [-1, 1] as const;

interface Shop {
    readonly from: Spot;
    readonly to: Spot;
    readonly height: number;
    readonly wall: string;
    readonly trim: string;
    readonly top: 'gable' | 'round' | 'steps';
    readonly awning: string;
}

// Crooked shopfronts, each walked past with the shop on the left.
const SHOPS: readonly Shop[] = [
    {
        from: [7.02, -70.25],
        to: [7.02, -70.95],
        height: 0.98,
        wall: '#e8a04a',
        trim: '#f1e3c0',
        top: 'steps',
        awning: '#c8403a',
    },
    {
        from: [7.24, -69.62],
        to: [7.02, -70.25],
        height: 1.16,
        wall: '#4fa8a8',
        trim: '#f1e3c0',
        top: 'round',
        awning: '#e8c84a',
    },
    {
        from: [7.72, -69.15],
        to: [7.24, -69.62],
        height: 1.02,
        wall: '#e6cf9c',
        trim: '#7a62b0',
        top: 'gable',
        awning: '#4e9e3e',
    },
    {
        from: [7.78, -68.5],
        to: [7.72, -69.15],
        height: 1.12,
        wall: '#a5502f',
        trim: '#e0c29a',
        top: 'steps',
        awning: '#2f6f85',
    },
    {
        from: [9.2, -65.72],
        to: [8.76, -66.1],
        height: 1.02,
        wall: '#7fb8d8',
        trim: '#f1e3c0',
        top: 'round',
        awning: '#c8403a',
    },
    {
        from: [9.66, -65.32],
        to: [9.2, -65.72],
        height: 1.18,
        wall: '#e07a4a',
        trim: '#f1e3c0',
        top: 'gable',
        awning: '#e8c84a',
    },
    {
        from: [10.12, -64.92],
        to: [9.66, -65.32],
        height: 0.96,
        wall: '#e8d2a8',
        trim: '#4e9e3e',
        top: 'steps',
        awning: '#a8485a',
    },
];

const DEEP = 0.2;

function placeOf({ from, to }: Pick<Shop, 'from' | 'to'>) {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    return {
        x: (from[0] + to[0]) / 2,
        z: (from[1] + to[1]) / 2,
        // The street lies on the walker's right, so the front faces that way
        turn: Math.atan2(dz, -dx),
        width: Math.hypot(dx, dz),
    };
}

function addWindow(put: Put, colour: string, [x, y, z]: readonly [number, number, number]): void {
    put(new BoxGeometry(0.15, 0.19, 0.03), colour, [x, y, z]);
    put(new CylinderGeometry(0.075, 0.075, 0.03, 10).rotateX(Math.PI / 2), colour, [
        x,
        y + 0.09,
        z,
    ]);
    put(new BoxGeometry(0.09, 0.15, 0.035), '#3e6e8a', [x, y + 0.01, z + 0.005]);
    put(new BoxGeometry(0.2, 0.035, 0.05), colour, [x, y - 0.11, z + 0.01]);
}

function addShopTop(put: Put, { top, wall, trim, height }: Shop, width: number): void {
    if (top === 'gable') {
        put(wedge(width * 0.96, 0.3, DEEP), wall, [0, height, 0]);
        for (const side of SIDES) {
            const foot = [side * width * 0.5, height, DEEP / 2] as const;
            addTimber(put, trim, foot, [0, height + 0.32, DEEP / 2], 0.05, 0.05);
        }
        return;
    }
    if (top === 'round') {
        const crown = (radius: number, thick: number) =>
            new CylinderGeometry(radius, radius, thick, 16).rotateX(Math.PI / 2);
        put(crown(width * 0.36, DEEP), trim, [0, height, 0]);
        put(crown(width * 0.29, DEEP + 0.02), wall, [0, height, 0]);
        put(new SphereGeometry(0.05, 8, 6), trim, [0, height + width * 0.38, 0]);
        return;
    }
    put(new BoxGeometry(width * 0.62, 0.12, DEEP), wall, [0, height + 0.06, 0]);
    put(new BoxGeometry(width * 0.7, 0.035, DEEP + 0.05), trim, [0, height + 0.13, 0]);
    for (const side of SIDES) {
        put(new SphereGeometry(0.045, 8, 6), trim, [side * width * 0.42, height + 0.05, 0]);
    }
}

function addShop(pieces: Pieces, shop: Shop, i: number): void {
    const { x, z, turn, width } = placeOf(shop);
    const { height, wall, trim, awning } = shop;
    const put = pieces.group(x, z, 1, { turn });
    const lean = i % 2 ? 0.025 : -0.025;
    put(new BoxGeometry(width, height, DEEP), wall, [0, height / 2, 0], (front) => {
        front.rotation.z = lean;
    });
    put(new BoxGeometry(width * 1.05, 0.05, DEEP + 0.07), trim, [0, height, 0], (cornice) => {
        cornice.rotation.z = lean * 2;
    });
    put(new BoxGeometry(width * 1.02, 0.04, DEEP + 0.04), trim, [0, height * 0.5, 0]);
    addShopTop(put, shop, width);
    const face = DEEP / 2 + 0.01;
    for (const side of SIDES) addWindow(put, trim, [side * width * 0.24, height * 0.72, face]);
    put(new BoxGeometry(0.15, 0.3, 0.03), DARK, [-width * 0.2, 0.15, face]);
    put(new BoxGeometry(width * 0.42, 0.2, 0.03), '#39474a', [width * 0.2, 0.2, face]);
    put(
        new BoxGeometry(width * 0.92, 0.02, 0.16),
        awning,
        [0, height * 0.42, face + 0.06],
        (cloth) => {
            cloth.rotation.x = 0.45;
        },
    );
}

// The front of the cab company, where Roger Rabbit's ride begins, facing south-west.
export const CAB_FRONT = { x: 8.45, z: -67.44, turn: -0.71 } as const;
const CAB = { half: 0.72, wall: 0.92, deep: 0.3 } as const;
export const TURRET = [7.72, -68.16] as const;

function addCabWall(put: Put): void {
    const { half, wall, deep } = CAB;
    put(new BoxGeometry(half * 2, wall, deep), BRICK, [0, wall / 2, -deep / 2]);
    put(new BoxGeometry(half * 2 + 0.05, 0.06, deep + 0.05), STONE, [0, wall, -deep / 2]);
    // The pointed gable over the taxi
    put(new BoxGeometry(0.56, 0.3, deep), BRICK, [0.06, wall + 0.12, -deep / 2 + 0.02]);
    put(wedge(0.66, 0.4, deep), BRICK, [0.06, wall + 0.24, -deep / 2 + 0.02]);
    for (const side of SIDES) {
        const foot = [0.06 + side * 0.36, wall + 0.22, 0.03] as const;
        addTimber(put, STONE, foot, [0.06, wall + 0.67, 0.03], 0.06, 0.07);
    }
    put(new ConeGeometry(0.02, 0.2, 6), '#c9a23a', [0.06, wall + 0.77, 0.02]);
    addWindow(put, BLUE, [0.06, wall + 0.3, 0.04]);
    for (const [x, y] of [
        [-0.56, 0.58],
        [0.6, 0.6],
    ] as const) {
        addWindow(put, BLUE, [x, y, 0.01]);
    }
    // Odd stones and bricks that show through the wall
    [-0.68, -0.4, 0.42, 0.69].forEach((x, i) => {
        for (const y of [0.12, 0.3, 0.48, 0.8]) {
            const colour = (i + Math.round(y * 10)) % 2 ? STONE : '#d8683f';
            put(new BoxGeometry(0.075, 0.05, 0.03), colour, [x + y * 0.03, y, 0.005]);
        }
    });
    put(new BoxGeometry(0.34, 0.36, 0.03), DARK, [0.3, 0.18, 0.005]);
    put(new BoxGeometry(0.3, 0.09, 0.03), '#e8c84a', [-0.24, 0.42, 0.01]);
    const clock = new CylinderGeometry(0.09, 0.09, 0.04, 14).rotateX(Math.PI / 2);
    put(clock, '#f4e6b8', [-0.24, 0.27, 0.01], undefined, WALL.neon);
    put(new TorusGeometry(0.09, 0.018, 5, 14), '#26262a', [-0.24, 0.27, 0.03]);
}

// The yellow and blue taxi that has burst out through the wall.
function addTaxi(put: Put): void {
    const [x, y] = [0.14, 0.78];
    put(new CylinderGeometry(0.2, 0.2, 0.03, 9).rotateX(Math.PI / 2), DARK, [x, y + 0.02, 0.008]);
    around(9, (angle) => {
        const at = [x + Math.sin(angle) * 0.21, y + 0.02 + Math.cos(angle) * 0.21, 0.02] as const;
        put(new BoxGeometry(0.07, 0.05, 0.05), '#d8683f', at, (brick) => {
            brick.rotation.z = -angle;
        });
    });
    put(new BoxGeometry(0.2, 0.1, 0.24), '#4f86c0', [x, y - 0.04, 0.1]);
    put(new BoxGeometry(0.18, 0.07, 0.2), '#f0c83a', [x, y + 0.04, 0.12]);
    put(new BoxGeometry(0.14, 0.05, 0.02), '#f4f2ea', [x, y - 0.03, 0.225]);
    for (const side of SIDES) {
        put(new SphereGeometry(0.036, 8, 6), '#f4f2ea', [x + side * 0.055, y + 0.1, 0.18]);
        put(new SphereGeometry(0.015, 5, 4), DARK, [x + side * 0.055, y + 0.1, 0.212]);
        const tyre = new TorusGeometry(0.045, 0.022, 5, 10).rotateY(Math.PI / 2);
        put(tyre, '#26262a', [x + side * 0.12, y - 0.07, 0.14]);
    }
}

function addTyreChimney(put: Put): void {
    put(new CylinderGeometry(0.06, 0.07, 0.62, 9), BRICK, [0.58, CAB.wall + 0.3, -0.16]);
    for (const y of [0.18, 0.25, 0.32, 0.46, 0.53]) {
        const tyre = new TorusGeometry(0.075, 0.03, 5, 11).rotateX(Math.PI / 2);
        put(tyre, '#2c2c30', [0.58, CAB.wall + y, -0.16]);
    }
    put(new CylinderGeometry(0.1, 0.07, 0.06, 9), '#2c2c30', [0.58, CAB.wall + 0.63, -0.16]);
}

function addTurret(put: Put): void {
    put(new CylinderGeometry(0.3, 0.32, 0.42, 16), TURQUOISE, [0, 0.21, 0]);
    put(new CylinderGeometry(0.35, 0.35, 0.1, 16), FLUTES, [0, 0.47, 0]);
    put(new CylinderGeometry(0.29, 0.31, 0.46, 16), TURQUOISE, [0, 0.74, 0]);
    put(new CylinderGeometry(0.4, 0.32, 0.1, 16), FLUTES, [0, 1.0, 0]);
    around(12, (angle) => {
        const at = [Math.sin(angle) * 0.36, 0.93, Math.cos(angle) * 0.36] as const;
        put(new BoxGeometry(0.05, 0.09, 0.05), FLUTES, at, (tooth) => {
            tooth.rotation.y = angle;
        });
    });
    put(new ConeGeometry(0.33, 0.46, 14), CONE, [0, 1.28, 0]);
    put(new SphereGeometry(0.05, 8, 6), '#4a3030', [0, 1.53, 0]);
    // The scalloped stone that stands on its street side
    put(new CylinderGeometry(0.2, 0.2, 0.1, 14).rotateX(Math.PI / 2), FLUTES, [0, 1.08, 0.31]);
    around(9, (angle) => {
        if (Math.cos(angle) < -0.1) return;
        const rib = [Math.sin(angle) * 0.1, 1.08 + Math.cos(angle) * 0.1, 0.365] as const;
        put(new BoxGeometry(0.022, 0.14, 0.012), '#b8966a', rib, (piece) => {
            piece.rotation.z = -angle;
        });
    });
    for (const angle of [-0.75, 0.75]) {
        const at = [Math.sin(angle) * 0.3, 0.75, Math.cos(angle) * 0.3] as const;
        put(new BoxGeometry(0.17, 0.24, 0.04), BLUE, at, (pane) => {
            pane.rotation.y = angle;
        });
        const inner = [Math.sin(angle) * 0.32, 0.75, Math.cos(angle) * 0.32] as const;
        put(new BoxGeometry(0.1, 0.17, 0.03), '#5a2a35', inner, (pane) => {
            pane.rotation.y = angle;
        });
    }
}

const UMBRELLA = [0.42, 0.42] as const;

export function addToontownDowntown(pieces: Pieces): void {
    SHOPS.forEach((shop, i) => addShop(pieces, shop, i));
    const cab = pieces.group(CAB_FRONT.x, CAB_FRONT.z, 1, { turn: CAB_FRONT.turn });
    addCabWall(cab);
    addTaxi(cab);
    addTyreChimney(cab);
    const [x, z] = UMBRELLA;
    cab(new CylinderGeometry(0.012, 0.012, 0.4, 5), DARK, [x, 0.2, z]);
    cab(new ConeGeometry(0.24, 0.09, 8), '#7a2e3a', [x, 0.42, z]);
    addTurret(pieces.group(...TURRET, 1, { turn: CAB_FRONT.turn - 0.3 }));
}

export const downtownFootprints = (): readonly Flat[] => [
    ...SHOPS.map((shop) => {
        const place = placeOf(shop);
        const [half, face] = [place.width / 2, DEEP / 2 + 0.02];
        return placed(place, [
            [-half, -face],
            [half, -face],
            [half, face],
            [-half, face],
        ]);
    }),
    placed(CAB_FRONT, [
        [-CAB.half, -CAB.deep],
        [CAB.half, -CAB.deep],
        [CAB.half, 0.05],
        [-CAB.half, 0.05],
    ]),
    circle(...TURRET, 0.34),
    circle(...umbrellaSpot(), 0.05),
];

function umbrellaSpot(): Spot {
    const [x = 0, z = 0] = placed(CAB_FRONT, [UMBRELLA]);
    return [x, z];
}
export const downtownRoofs = (): readonly Flat[] => [circle(...umbrellaSpot(), 0.26)];
