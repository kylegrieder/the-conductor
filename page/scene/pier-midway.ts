import { BoxGeometry, ConeGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { METRE } from './levels';
import { circle, placed } from './outline';
import { around, type Pieces } from './pieces';
import { band, prism, slopes, wedge } from './shapes';
import { addRow, rowFootprint, type Front, type Row } from './storefronts';
import { addTimber } from './timber';

const [CREAM, TRIM, TEAL] = ['#eadfc0', '#f4efe2', '#4a90a4'];
const TURQUOISE = '#62a2ae';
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
    put(new CylinderGeometry(radius * 0.98, radius, 0.13, 20, 1, true), '#f2f0ea', [0, 0.66, 0]);
    put(new CylinderGeometry(radius, radius * 1.03, 0.05, 20, 1, true), YELLOW, [0, 0.575, 0]);
    put(
        new CylinderGeometry(radius * 0.88, radius * 0.99, 0.05, 20, 1, true),
        YELLOW,
        [0, 0.75, 0],
    );
    put(new CylinderGeometry(0.06, radius * 0.88, 0.2, 20), YELLOW, [0, 0.87, 0]);
    around(10, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        // Dark patches on the white boards, like a cow's
        put(new PlaneGeometry(0.16, 0.08), '#1e1e1e', [x * 0.79, 0.67, z * 0.79], (patch) => {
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
    });
    put(new SphereGeometry(0.06, 8, 6), RED, [0, 1.45, 0]);
}

// The blue shade that rings the carousel, open to the south-west where the hall behind it stands.
const SHADE = { inner: 0.86, outer: 1.07, from: 0.5, to: 5.1, high: 3.7 * METRE } as const;

const shadeEdge = (radius: number, y: number, steps = 22) =>
    Array.from({ length: steps + 1 }, (_, i) => {
        const angle = SHADE.from + ((SHADE.to - SHADE.from) * i) / steps;
        return [Math.sin(angle) * radius, y, Math.cos(angle) * radius] as const;
    });

function addCarouselShade(pieces: Pieces): void {
    const put = pieces.group(CAROUSEL.x, CAROUSEL.z);
    const { inner, outer, high } = SHADE;
    const [near, far] = [shadeEdge(inner, high + 0.04), shadeEdge(outer, high)];
    put(band(far, near), '#456fae', [0, 0, 0]);
    put(band(near, far), '#e0a040', [0, -0.005, 0]);
    put(band(shadeEdge(outer, high - 0.03), far), RED, [0, 0, 0]);
    for (const [x, , z] of shadeEdge(outer - 0.03, 0, 11))
        put(new CylinderGeometry(0.013, 0.013, high, 4, 1, true), YELLOW, [x, high / 2, z]);
}

export const WHIRLWIND = { x: -35.9, z: 42.9, radius: 0.8 } as const;

// The purple stage of Inside Out: Emotional Whirlwind.
function addWhirlwind(pieces: Pieces): void {
    const put = pieces.group(WHIRLWIND.x, WHIRLWIND.z);
    put(new CylinderGeometry(0.8, 0.84, 0.08, 20), '#6a4a9c', [0, 0.04, 0]);
    put(new CylinderGeometry(0.8, 0.8, 0.09, 20, 1, true), '#d86aa8', [0, 0.13, 0]);
    put(new CylinderGeometry(0.5, 0.5, 0.02, 16), '#8a6abc', [0, 0.09, 0]);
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

// The rounded corner of Bing Bong's, by Inside Out: Emotional Whirlwind.
const CORNER = [
    [-33.3, 45],
    [-33.08, 45.1],
    [-32.6, 45.8],
    [-32.5, 46.2],
] as const;

function addSweetShop(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const line = (out: number, y: number) =>
        CORNER.map(([x, z]) => [x + out, y, z - out * 0.6] as const);
    const [eaves, top] = [line(0.05, 0.8), line(-0.1, 1)];
    put(band(line(0.03, 0), eaves), CREAM, [0, 0, 0], undefined, WALL.victorian);
    put(band(eaves, top), TURQUOISE, [0, 0, 0]);
    put(band(top, line(-0.26, 0.82)), TURQUOISE, [0, 0, 0]);
    for (const [x, z] of [
        [-32.42, 46.42],
        [-31.36, 47.14],
    ] as const) {
        put(new CylinderGeometry(0.15, 0.15, 1.1, 8, 1, true), CREAM, [x, 0.55, z]);
        put(new ConeGeometry(0.2, 0.3, 8, 1, true), TURQUOISE, [x, 1.25, z]);
    }
}

// The turquoise roofs that stand over the flat white one of Toy Story Midway Mania!
function addTurquoiseRoofs(pieces: Pieces): void {
    const dome = pieces.group(-22.95, 50.42);
    dome(new CylinderGeometry(0.5, 0.52, 0.3, 8, 1, true), CREAM, [0, 0.88, 0]);
    dome(new CylinderGeometry(0.3, 0.62, 0.22, 8, 1, true), TURQUOISE, [0, 1.13, 0]);
    dome(new CylinderGeometry(0.28, 0.28, 0.16, 8, 1, true), CREAM, [0, 1.3, 0]);
    dome(new ConeGeometry(0.34, 0.26, 8, 1, true), TURQUOISE, [0, 1.5, 0]);
    const lid = [
        [-25.45, 50],
        [-25.25, 49.7],
        [-24.6, 49.62],
        [-23.45, 50.1],
        [-23.45, 51],
        [-24.1, 50.75],
    ] as const;
    pieces.group(0, 0)(prism(lid, [0.72, 0.77]), '#eceeea', [0, 0, 0]);
    // Each gable by its middle, its width and length, how it is turned and where its eaves are
    for (const [x, z, wide, long, turn, eaves] of [
        [-23.27, 51.0, 0.42, 0.9, -0.42, 0.74],
        [-23.75, 51.12, 0.26, 0.8, 1.08, 0.74],
        [-25.66, 49.75, 0.24, 0.72, -0.42, 0.74],
        [-24, 49.5, 0.3, 0.62, 1.08, 0.5],
    ] as const) {
        const put = pieces.group(x, z, 1, { turn });
        put(new BoxGeometry(wide * 0.9, eaves, long * 0.94), CREAM, [0, eaves / 2, 0]);
        put(wedge(wide, 0.18, long), TURQUOISE, [0, eaves, 0]);
    }
    for (const [x, z, wide, eaves] of [
        [-25.2, 49.42, 0.62, 0.78],
        [-22.2, 50.78, 0.34, 0.74],
        [-26.85, 50.3, 0.36, 1.1],
    ] as const) {
        const put = pieces.group(x, z, 1, { turn: -0.45 });
        put(new BoxGeometry(wide * 0.86, eaves, wide * 0.86), CREAM, [0, eaves / 2, 0]);
        put(slopes(wide, 0.28, wide, 0.12), TURQUOISE, [0, eaves + 0.14, 0]);
    }
}

export function addPierMidway(pieces: Pieces): void {
    ROWS.forEach((row) => addRow(pieces, row));
    addCarousel(pieces);
    addCarouselShade(pieces);
    addSweetShop(pieces);
    addTurquoiseRoofs(pieces);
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
    // The front of Bing Bong's
    [
        ...CORNER.map(([x, z]) => [x + 0.07, z - 0.042]),
        ...CORNER.map(([x, z]) => [x, z]).toReversed(),
    ].flat(),
    ...shadeEdge(SHADE.outer - 0.03, 0, 11).map(([x, , z]) =>
        circle(CAROUSEL.x + x, CAROUSEL.z + z, 0.03),
    ),
];

export const midwayRoofs = (): readonly Flat[] => [circle(CAROUSEL.x, CAROUSEL.z, SHADE.outer)];
