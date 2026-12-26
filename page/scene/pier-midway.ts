import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle, placed } from './outline';
import { around, type Pieces } from './pieces';
import { wedge } from './shapes';
import { addRow, rowFootprint, type Front, type Row } from './storefronts';
import { addTimber } from './timber';

const [CREAM, TRIM, TEAL] = ['#eadfc0', '#f4efe2', '#3e9ab8'];
const [RED, GOLD, YELLOW] = ['#c23a44', '#d9a83c', '#e8b230'];

const front = (name: string, change: Partial<Front> = {}): Front => ({
    name,
    width: 1,
    storeys: 2,
    wall: CREAM,
    trim: TRIM,
    roof: { kind: 'mansard', colour: TEAL },
    awning: [RED, '#f4efe2'],
    ...change,
});

// The seaside fronts of Toy Story Midway Mania! and the games beside it, seen from the pier.
export const ROWS: readonly Row[] = [
    {
        from: [-31.55, 47.18],
        to: [-29.08, 48.56],
        side: 'right',
        depth: 0.34,
        fronts: [
            front('Arcade by the wheel', { bays: 1, awning: ['#2f7fae', '#f4efe2'] }),
            front('Games', { wall: '#d8e4e0', crown: 'arch' }),
            front('Prizes', { awning: [YELLOW, '#f4efe2'] }),
        ],
    },
    {
        from: [-29, 48.58],
        to: [-27.15, 49.63],
        side: 'right',
        depth: 0.34,
        fronts: [
            front('Midway west', { bays: 1 }),
            front('Midway middle', { wall: '#f1e8cf', crown: 'pediment' }),
        ],
    },
    {
        from: [-25.62, 49.12],
        to: [-23.05, 49.62],
        side: 'right',
        depth: 0.4,
        fronts: [
            front('Midway entrance', {
                roof: { kind: 'mansard', colour: RED },
                crown: 'arch',
                width: 1.2,
                trim: GOLD,
            }),
            front('Midway east', { bays: 2, crown: 'pediment' }),
            front('Corner', {
                width: 0.8,
                turret: { at: 'end', top: 'dome', colour: TEAL },
                awning: ['#2f7fae', '#f4efe2'],
            }),
        ],
    },
];

export const CAROUSEL = { x: -20.1, z: 50.6, radius: 0.78 } as const;

// Jessie's Critter Carousel, under a yellow roof and a pointed crown of bare red ribs.
function addCarousel(pieces: Pieces): void {
    const put = pieces.group(CAROUSEL.x, CAROUSEL.z);
    const { radius } = CAROUSEL;
    put(new CylinderGeometry(radius, radius, 0.07, 20), '#a8764a', [0, 0.035, 0]);
    put(new CylinderGeometry(0.15, 0.15, 0.7, 10), '#f2f0ea', [0, 0.4, 0]);
    put(new CylinderGeometry(radius * 0.98, radius, 0.13, 20, 1, true), '#f2f0ea', [0, 0.66, 0]);
    put(new CylinderGeometry(radius, radius * 1.03, 0.05, 20, 1, true), YELLOW, [0, 0.575, 0]);
    put(new CylinderGeometry(radius * 0.88, radius * 0.99, 0.05, 20), '#2f6fae', [0, 0.75, 0]);
    put(new CylinderGeometry(0.06, radius * 0.88, 0.2, 20), YELLOW, [0, 0.87, 0]);
    around(10, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        // Dark patches on the white boards, like a cow's
        put(new BoxGeometry(0.16, 0.08, 0.02), '#1e1e1e', [x * 0.78, 0.67, z * 0.78], (patch) => {
            patch.rotation.y = angle;
        });
        if (i % 2 === 0) {
            const [low, high] = [
                [x * radius, 0.74, z * radius],
                [x * 0.36, 1.12, z * 0.36],
            ] as const;
            addTimber(put, RED, low, high, 0.035);
            addTimber(put, RED, high, [0, 1.42, 0], 0.03);
        }
        put(
            new BoxGeometry(0.06, 0.09, 0.15),
            i % 2 ? '#8a5a34' : '#c9a070',
            [x * 0.56, 0.24, z * 0.56],
            (critter) => {
                critter.rotation.y = angle + Math.PI / 2;
            },
        );
        put(new CylinderGeometry(0.008, 0.008, 0.56, 4, 1, true), GOLD, [x * 0.56, 0.34, z * 0.56]);
    });
    put(new SphereGeometry(0.06, 8, 6), RED, [0, 1.45, 0]);
}

export const WHIRLWIND = { x: -35.9, z: 42.9, radius: 0.8 } as const;

// Inside Out: Emotional Whirlwind, whose coloured balls hang round a purple mast.
function addWhirlwind(pieces: Pieces): void {
    const put = pieces.group(WHIRLWIND.x, WHIRLWIND.z);
    put(new CylinderGeometry(0.8, 0.84, 0.08, 20), '#6a4a9c', [0, 0.04, 0]);
    put(new CylinderGeometry(0.8, 0.8, 0.09, 20, 1, true), '#d86aa8', [0, 0.13, 0]);
    put(new CylinderGeometry(0.5, 0.5, 0.02, 16), '#8a6abc', [0, 0.09, 0]);
    put(new CylinderGeometry(0.06, 0.13, 0.9, 10), '#6a4a9c', [0, 0.5, 0]);
    put(new SphereGeometry(0.12, 10, 7), '#e8c84a', [0, 1, 0]);
    const balls = ['#f2cf3a', '#c8403a', '#8fc8e8', '#e88ab8'];
    around(8, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        addTimber(put, '#8a6abc', [x * 0.05, 0.92, z * 0.05], [x * 0.56, 0.7, z * 0.56], 0.025);
        put(new CylinderGeometry(0.05, 0.13, 0.06, 8), '#6a4a9c', [x * 0.56, 0.66, z * 0.56]);
        put(new SphereGeometry(0.11, 8, 6), balls[i % balls.length] ?? '#f2cf3a', [
            x * 0.56,
            0.56,
            z * 0.56,
        ]);
    });
}

const POULTRY = { x: -22.62, z: 48.05, turn: Math.PI } as const;

// Poultry Palace, which is a giant box from a drive-through.
function addPoultryPalace(pieces: Pieces): void {
    const put = pieces.group(POULTRY.x, POULTRY.z, 1, { turn: POULTRY.turn });
    put(new BoxGeometry(0.5, 0.46, 0.38), '#4e2e7a', [0, 0.23, 0]);
    put(new BoxGeometry(0.4, 0.2, 0.39), '#f2b81e', [0, 0.24, 0]);
    put(wedge(0.6, 0.34, 0.44), '#f29a38', [0, 0.46, 0]);
    put(new BoxGeometry(0.09, 0.12, 0.3), '#4e2e7a', [0, 0.82, 0]);
    put(new BoxGeometry(0.56, 0.02, 0.18), '#f2b81e', [0, 0.38, 0.25], (awning) => {
        awning.rotation.x = 0.35;
    });
}

const STAND = { x: -27.45, z: 47.55 } as const;

function addAngryStand(pieces: Pieces): void {
    const put = pieces.group(STAND.x, STAND.z, 1, { turn: -0.35 });
    put(new BoxGeometry(0.62, 0.42, 0.34), '#d8453a', [0, 0.21, 0]);
    put(new BoxGeometry(0.72, 0.05, 0.44), YELLOW, [0, 0.44, 0]);
    put(new ConeGeometry(0.24, 0.42, 6), RED, [0, 0.66, 0]);
    put(new SphereGeometry(0.04, 6, 4), GOLD, [0, 0.89, 0]);
}

export function addPierMidway(pieces: Pieces): void {
    ROWS.forEach((row) => addRow(pieces, row));
    addCarousel(pieces);
    addWhirlwind(pieces);
    addPoultryPalace(pieces);
    addAngryStand(pieces);
}

const square = (x: number, z: number, wide: number, deep: number, turn = 0): Flat =>
    placed({ x, z, turn }, [
        [-wide / 2, -deep / 2],
        [wide / 2, -deep / 2],
        [wide / 2, deep / 2],
        [-wide / 2, deep / 2],
    ]);

export const midwayFootprints = (): readonly Flat[] => [
    ...ROWS.map(rowFootprint),
    // The awnings and steps in front of them
    ...ROWS.map((row) => rowFootprint({ ...row, side: 'left', depth: 0.08 })),
    circle(CAROUSEL.x, CAROUSEL.z, CAROUSEL.radius + 0.06),
    circle(WHIRLWIND.x, WHIRLWIND.z, WHIRLWIND.radius + 0.07),
    square(POULTRY.x, POULTRY.z, 0.62, 0.6),
    square(STAND.x, STAND.z, 0.74, 0.46, -0.35),
];
