import { BoxGeometry, CylinderGeometry, Shape, ExtrudeGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { prism } from './shapes';

// The front of the El CapiTOON Theater, which looks a little west of south.
export const THEATER = { x: 5.46, z: -70.56, turn: -0.524 } as const;

const [CREAM, WHITE, TEAL, PALE] = ['#f0e2c4', '#f4f2ea', '#3f8f9a', '#7cc6c4'];
const [YELLOW, RED, LETTERS, SHADE] = ['#f2c13c', '#c8403a', '#1f5f85', '#3b2f33'];

const HALF = 0.8;
const REACH = 0.62;

// The bowed front of the marquee, as a flat shape seen from above.
function bow(half: number, reach: number): Shape {
    const shape = new Shape().moveTo(-half, 0).lineTo(-half, reach * 0.35);
    shape.bezierCurveTo(-half * 0.8, reach * 1.05, half * 0.8, reach * 1.05, half, reach * 0.35);
    return shape.lineTo(half, 0);
}

const slab = (half: number, reach: number, thick: number) =>
    new ExtrudeGeometry(bow(half, reach), {
        depth: thick,
        bevelEnabled: false,
        curveSegments: 14,
    }).rotateX(Math.PI / 2);

function addMarquee(put: Put): void {
    put(slab(HALF, REACH, 0.05), TEAL, [0, 0.47, 0]);
    put(slab(HALF - 0.03, REACH - 0.03, 0.17), WHITE, [0, 0.64, 0]);
    put(slab(HALF, REACH, 0.045), TEAL, [0, 0.685, 0]);
    // Plain blocks along the bow stand for its letters
    for (let i = 0; i < 13; i++) {
        const share = (i + 0.5) / 13;
        const point = bow(HALF + 0.005, REACH - 0.02).getPointAt(0.24 + share * 0.52);
        if (i === 0 || i === 7) continue;
        const ahead = bow(HALF + 0.005, REACH - 0.02).getPointAt(0.24 + share * 0.52 + 0.01);
        put(new BoxGeometry(0.06, 0.09, 0.02), LETTERS, [point.x, 0.555, point.y], (letter) => {
            letter.rotation.y = -Math.atan2(ahead.y - point.y, ahead.x - point.x);
        });
    }
    for (const [x, z] of COLUMNS) {
        put(new CylinderGeometry(0.075, 0.1, 0.38, 12), CREAM, [x, 0.21, z]);
        put(new CylinderGeometry(0.12, 0.08, 0.05, 12), TEAL, [x, 0.4, z]);
        put(new CylinderGeometry(0.115, 0.12, 0.04, 12), CREAM, [x, 0.02, z]);
    }
    for (const x of [-0.3, 0.3]) put(new BoxGeometry(0.3, 0.32, 0.03), SHADE, [x, 0.17, 0.02]);
    put(new CylinderGeometry(0.075, 0.075, 0.2, 10), YELLOW, [0, 0.1, 0.16]);
    put(new SphereGeometry(0.076, 10, 4, 0, 7, 0, Math.PI / 2), YELLOW, [0, 0.2, 0.16]);
}
const COLUMNS = [
    [-0.6, 0.33],
    [0.6, 0.33],
] as const;

function addCrest(put: Put): void {
    const steps = [
        [0.24, 0.17, 1.24, YELLOW],
        [0.4, 0.13, 1.12, RED],
        [0.54, 0.13, 1.05, YELLOW],
        [0.67, 0.11, 0.98, CREAM],
    ] as const;
    for (const side of [-1, 1]) {
        for (const [x, wide, top, colour] of steps) {
            put(new BoxGeometry(wide, top - 0.6, 0.2), colour, [
                side * x,
                0.6 + (top - 0.6) / 2,
                0.02,
            ]);
            const round = new CylinderGeometry(0.1, 0.1, wide, 10, 1, false, 0, Math.PI);
            put(round.rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), colour, [side * x, top, 0.02]);
        }
        put(new BoxGeometry(0.3, 0.9, 0.24), CREAM, [side * 0.92, 0.45, -0.02]);
        put(new BoxGeometry(0.34, 0.05, 0.28), TEAL, [side * 0.92, 0.86, -0.02]);
        put(new BoxGeometry(0.32, 0.03, 0.26), PALE, [side * 0.92, 0.72, -0.02]);
    }
    put(new BoxGeometry(1.64, 0.92, 0.16), CREAM, [0, 0.46, -0.06]);
}

function addBlade(put: Put): void {
    const [low, high] = [0.7, 1.86];
    const middle = (low + high) / 2;
    put(new BoxGeometry(0.2, high - low + 0.1, 0.22), CREAM, [0, middle, 0.04]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.05, 0.86, 0.2), PALE, [side * 0.12, low + 0.43, 0.05]);
        put(new BoxGeometry(0.04, 0.6, 0.16), CREAM, [side * 0.16, low + 0.3, 0.05]);
    }
    put(new BoxGeometry(0.17, high - low, 0.03), YELLOW, [0, middle, 0.16]);
    put(new BoxGeometry(0.12, high - low - 0.06, 0.03), RED, [0, middle, 0.172]);
    for (let i = 0; i < 10; i++) {
        const y = high - 0.11 - i * 0.105;
        put(new BoxGeometry(0.066, 0.07, 0.02), WHITE, [0, y, 0.185]);
    }
    [0.25, 0.21, 0.17].forEach((wide, i) => {
        put(new BoxGeometry(wide, 0.035, wide), PALE, [0, high + 0.08 + i * 0.07, 0.05]);
        put(new BoxGeometry(wide * 0.8, 0.035, wide * 0.8), CREAM, [
            0,
            high + 0.115 + i * 0.07,
            0.05,
        ]);
    });
}

// The green and yellow market at the end of the food hall, west of the fountain.
const MARKET = { x: 2.1, z: -69.92, turn: -0.2 } as const;

function addMarket(put: Put): void {
    const [green, lime] = ['#4e9e3e', '#e8c84a'];
    put(new CylinderGeometry(0.42, 0.44, 0.44, 18), lime, [0, 0.22, 0]);
    for (const [y, radius] of [
        [0.46, 0.5],
        [0.64, 0.46],
        [0.8, 0.4],
    ] as const) {
        put(new CylinderGeometry(radius, radius, 0.06, 18), green, [0, y, 0]);
        put(new CylinderGeometry(radius - 0.05, radius - 0.05, 0.12, 18), lime, [0, y + 0.08, 0]);
    }
    put(new BoxGeometry(0.18, 0.62, 0.34), lime, [-0.12, 1.06, -0.05]);
    for (const y of [0.94, 1.04, 1.14])
        put(new BoxGeometry(0.24, 0.04, 0.42), green, [-0.12, y, -0.03]);
    put(
        new CylinderGeometry(0.13, 0.13, 0.2, 10).rotateZ(Math.PI / 2),
        green,
        [-0.12, 1.36, -0.04],
    );
    put(
        new CylinderGeometry(0.14, 0.14, 0.04, 14).rotateX(Math.PI / 2),
        '#26262a',
        [0.14, 1.03, 0.3],
    );
    put(new CylinderGeometry(0.11, 0.11, 0.05, 14).rotateX(Math.PI / 2), CREAM, [0.14, 1.03, 0.3]);
    for (let i = 0; i < 6; i++) {
        const angle = (i - 2.5) * 0.26;
        const disc = new CylinderGeometry(0.05, 0.05, 0.03, 10).rotateX(Math.PI / 2);
        const at = [Math.sin(angle) * 0.5, 0.56, Math.cos(angle) * 0.5] as const;
        put(disc, '#26262a', at, (letter) => {
            letter.rotation.y = angle;
        });
    }
    put(new BoxGeometry(0.44, 0.2, 0.05), SHADE, [0, 0.24, 0.42]);
}

// The outline of the food hall, clockwise from its north-east corner.
const HALL = [
    [4.9, -72.7],
    [4.9, -72.3],
    [3.8, -72.15],
    [3.1, -72],
    [2.8, -71.7],
    [2.95, -71.5],
    [2.75, -71.2],
    [2.55, -70.6],
    [2.45, -70],
    [2.3, -69.7],
    [1.3, -69.8],
    [1.3, -70.35],
    [1.5, -70.5],
    [1.65, -71.2],
    [1.8, -72.1],
    [2.4, -72.3],
    [3, -72.7],
] as const;

// Low walls in yellow under green bands, with dark counters along the court.
function addHall(put: Put): void {
    const wider = (by: number) =>
        HALL.map(([x, z]) => [x + (x - 2.6) * by, z + (z + 71.2) * by] as const);
    put(prism(HALL, [0, 0.52]), '#e8c84a', [0, 0, 0]);
    put(prism(wider(0.04), [0.32, 0.37]), '#4e9e3e', [0, 0, 0]);
    put(prism(wider(0.05), [0.5, 0.58]), '#4e9e3e', [0, 0, 0]);
    put(prism(wider(-0.02), [0.56, 0.6]), '#dcdad3', [0, 0, 0]);
    for (const [x, z, turn] of [
        [2.68, -70.92, 1.27],
        [2.52, -70.3, 1.41],
        [3.45, -72.06, 0.2],
        [4.35, -72.21, 0.13],
    ] as const) {
        put(new BoxGeometry(0.42, 0.2, 0.05), SHADE, [x, 0.2, z], (counter) => {
            counter.rotation.y = turn;
        });
    }
}

const UMBRELLAS = [
    [2.95, -70.2, '#b8323a'],
    [3.15, -70.85, '#3a7fc0'],
    [3.6, -71.35, '#f0e2c4'],
    [1.35, -69.35, '#2f8f86'],
] as const;

export function addToontownTheater(pieces: Pieces): void {
    const put = pieces.group(THEATER.x, THEATER.z, 1, { turn: THEATER.turn });
    addMarquee(put);
    addCrest(put);
    addBlade(put);
    addMarket(pieces.group(MARKET.x, MARKET.z, 1, { turn: MARKET.turn }));
    const court = pieces.group(0, 0);
    addHall(court);
    for (const [x, z, colour] of UMBRELLAS) {
        court(new CylinderGeometry(0.01, 0.012, 0.3, 4), WHITE, [x, 0.15, z]);
        around(4, (angle, i) => {
            const quarter = new CylinderGeometry(0.01, 0.2, 0.08, 2, 1, true, angle, Math.PI / 2);
            court(quarter, i % 2 ? WHITE : colour, [x, 0.33, z]);
        });
    }
}

export const theaterFootprints = (): readonly Flat[] => [
    placed(THEATER, [
        [-1.05, -0.12],
        [1.05, -0.12],
        [1.05, 0.08],
        [-1.05, 0.08],
    ]),
    ...COLUMNS.map((column) => {
        const [x = 0, z = 0] = placed(THEATER, [column]);
        return circle(x, z, 0.14);
    }),
    circle(MARKET.x, MARKET.z, 0.45),
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.05)),
    HALL.flat(),
];
export const theaterRoofs = (): readonly Flat[] => [
    placed(THEATER, [
        [-0.8, 0],
        [0.8, 0],
        [0.6, 0.6],
        [-0.6, 0.6],
    ]),
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.2)),
];
