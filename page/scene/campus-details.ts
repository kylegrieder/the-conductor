import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { LOW_ROOF } from './web-workshop';
import { WALL } from './architecture';
import { addBox, addPipe, rectangle, type Span } from './boxes';
import { flatOf } from './flat-roofs';
import { addNeon } from './neon';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

const [CHARCOAL, BLACK, AMBER, ORANGE] = ['#3a3f45', '#1d2023', '#e8a020', '#e07a1f'];
const [STEEL, SILVER, BLUE, RED] = ['#8e979c', '#cfd4d6', '#2e5aa8', '#c0202c'];

const PANELS: readonly Span[] = [
    [10.12, 11.42],
    [12.62, 13.92],
];
const FRONT = 26.3;

// An amber honeycomb behind black clamps, like a piece of giant laboratory equipment.
function addHoneycomb(put: Put, [west, east]: Span): void {
    addBox(put, BLACK, [west, east], [0.05, 0.53], [FRONT - 0.02, FRONT + 0.012]);
    const inside: Span = [west + 0.05, east - 0.05];
    addBox(put, AMBER, inside, [0.09, 0.49], [FRONT, FRONT + 0.016], WALL.neon);
    const cell = 0.088;
    for (let row = 0; row < 3; row++) {
        const shift = row % 2 ? cell * 0.87 : 0;
        for (let x = inside[0] + cell + shift; x < inside[1] - cell * 0.8; x += cell * 1.74) {
            const hexagon = new TorusGeometry(cell, 0.009, 3, 6).rotateZ(Math.PI / 6);
            put(hexagon, CHARCOAL, [x, 0.16 + row * cell * 1.5, FRONT + 0.018]);
        }
    }
    for (const x of [west + 0.02, east - 0.02])
        addBox(put, BLACK, [x - 0.05, x + 0.05], [0.18, 0.4], [FRONT - 0.02, FRONT + 0.03]);
}

export function addTestKitchenFront(put: Put): void {
    addBox(put, CHARCOAL, [9.95, 14.07], [0, 0.6], [FRONT - 0.1, FRONT - 0.005]);
    PANELS.forEach((panel) => addHoneycomb(put, panel));
    addBox(put, '#33505c', [11.68, 12.36], [0.02, 0.36], [FRONT - 0.02, FRONT + 0.004]);
    for (const x of [10.02, 11.52, 12.52, 14])
        addBox(put, '#c9ccca', [x - 0.035, x + 0.035], [0, 0.6], [FRONT - 0.03, FRONT + 0.022]);
    // The dark band over the doors, whose lettering is left as a bright stripe
    addBox(put, BLACK, [11.5, 12.54], [0.44, 0.66], [FRONT - 0.03, FRONT + 0.2]);
    addNeon(
        put,
        ORANGE,
        [
            [11.6, 0.51, FRONT + 0.205],
            [12.44, 0.51, FRONT + 0.205],
        ],
        0.022,
    );
    addBox(put, '#f2f0ea', [11.7, 12.34], [0.56, 0.61], [FRONT + 0.19, FRONT + 0.208], WALL.neon);
    for (const x of [11.54, 12.5])
        addBox(put, BLACK, [x - 0.02, x + 0.02], [0, 0.46], [FRONT + 0.15, FRONT + 0.19]);
}

// Beside the kitchen, where guides put it, though no plan of it shows exactly how it stands.
const LAB = { x: [9.06, 9.84], z: [26.02, 26.62], high: 0.46 } as const;
const LAB_POSTS = LAB.x.flatMap((x) => LAB.z.map((z) => [x, z] as const));

// An open bar under steel beams, round one enormous drinks can.
export function addTastingLab(put: Put): void {
    const {
        x: [west, east],
        z: [north, south],
        high,
    } = LAB;
    const [x, z] = [(west + east) / 2, (north + south) / 2];
    for (const [px, pz] of LAB_POSTS)
        addBox(put, STEEL, [px - 0.02, px + 0.02], [0, high], [pz - 0.02, pz + 0.02]);
    for (let i = 0; i <= 5; i++) {
        const at = west + ((east - west) * i) / 5;
        addTimber(put, STEEL, [at, high, north - 0.05], [at, high, south + 0.05], 0.03);
    }
    for (const at of [north, z, south])
        addTimber(
            put,
            '#a4acb0',
            [west - 0.05, high + 0.02, at],
            [east + 0.05, high + 0.02, at],
            0.03,
        );
    put(new CylinderGeometry(0.13, 0.13, high + 0.02, 14), SILVER, [x, high / 2 + 0.01, z]);
    put(new CylinderGeometry(0.1, 0.13, 0.05, 14), '#eef1f1', [x, high + 0.045, z]);
    put(new CylinderGeometry(0.133, 0.133, 0.12, 14), ORANGE, [x, 0.27, z]);
    addBox(put, '#e8e6e0', [x - 0.26, x + 0.26], [0, 0.1], [z - 0.19, z + 0.19]);
    const tube = [
        [x, high + 0.07, z],
        [x + 0.2, high + 0.1, z - 0.12],
        [east - 0.04, high + 0.06, z + 0.1],
        [east - 0.04, 0.12, z + 0.1],
    ] as const;
    addPipe(put, '#5fc46a', tube, 0.018);
    addPipe(
        put,
        '#5fc46a',
        [
            [x, high + 0.07, z],
            [x - 0.22, high + 0.1, z + 0.14],
            [west + 0.04, 0.12, z - 0.06],
        ],
        0.018,
    );
}

const MAST = { x: 4.96, z: 27.68, half: 0.075, low: 0.94, high: 1.9 } as const;

// A blue lattice over the red corner of the workshop, with a masked climber on its side.
export function addWebMast(put: Put): void {
    const { x, z, half, low, high } = MAST;
    const legs = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ] as const;
    const steps = 5;
    legs.forEach(([ax, az], i) => {
        const [bx, bz] = legs[(i + 1) % legs.length] ?? [ax, az];
        addTimber(
            put,
            BLUE,
            [x + ax * half, low, z + az * half],
            [x + ax * half, high, z + az * half],
            0.022,
        );
        for (let step = 0; step < steps; step++) {
            const [y0, y1] = [step, step + 1].map((n) => low + ((high - low) * n) / steps);
            if (y0 === undefined || y1 === undefined) continue;
            addTimber(
                put,
                BLUE,
                [x + ax * half, y0, z + az * half],
                [x + bx * half, y1, z + bz * half],
                0.014,
            );
        }
    });
    addNeon(
        put,
        '#3f8cff',
        [
            [x + half + 0.014, low, z + half + 0.014],
            [x + half + 0.014, high, z + half + 0.014],
        ],
        0.018,
    );
    const rim = half + 0.012;
    addBox(put, BLUE, [x - rim, x + rim], [high - 0.012, high + 0.02], [z - rim, z + rim]);
    for (const [dx, up] of [
        [-0.05, 0.26],
        [0.05, 0.16],
    ] as const)
        addTimber(put, STEEL, [x + dx, high, z], [x + dx, high + up, z], 0.012);
    put(new CylinderGeometry(0.07, 0.03, 0.03, 10), SILVER, [x, high + 0.03, z]);
    addClimber(put, x, 1.62, z + half + 0.03);
}

function addClimber(put: Put, x: number, y: number, z: number): void {
    put(new SphereGeometry(0.03, 7, 5), RED, [x, y + 0.1, z + 0.01]);
    addBox(put, RED, [x - 0.03, x + 0.03], [y, y + 0.08], [z - 0.02, z + 0.02]);
    for (const side of [-1, 1]) {
        addTimber(put, RED, [x + side * 0.03, y + 0.07, z], [x + side * 0.09, y + 0.13, z], 0.018);
        addTimber(put, '#24467f', [x + side * 0.02, y, z], [x + side * 0.08, y - 0.03, z], 0.02);
        addTimber(
            put,
            '#24467f',
            [x + side * 0.08, y - 0.03, z],
            [x + side * 0.05, y - 0.1, z],
            0.018,
        );
    }
}

// A plain white hexagon crossed by rays, on the corner's southern face.
export function addWebEmblem(put: Put): void {
    const [x, y, z, reach] = [4.99, 0.6, 28.01, 0.19];
    const turned = (piece: { rotation: { y: number } }) => {
        piece.rotation.y = 0.13;
    };
    const plate = new CylinderGeometry(reach, reach, 0.03, 6).rotateX(Math.PI / 2);
    put(plate, '#a01a24', [x, y, z], turned);
    put(new TorusGeometry(reach, 0.017, 4, 6), '#f2f4f4', [x, y, z + 0.015], turned, WALL.neon);
    for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI) / 3;
        const [dx, dy] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
        addNeon(
            put,
            '#f2f4f4',
            [
                [x - dx, y - dy, z + 0.022 + dx * 0.13],
                [x + dx, y + dy, z + 0.022 - dx * 0.13],
            ],
            0.012,
        );
    }
}

// Silver ducts that run along the raised hall of the ride, over the lower roof beside it.
export function addRoofDucts(put: Put): void {
    const y = LOW_ROOF + 0.045;
    const long = [
        [1.02, y, 23.85],
        [2.5, y, 25.42],
    ] as const;
    const short = [
        [0.62, y, 24.1],
        [1.75, y, 25.3],
    ] as const;
    addPipe(put, '#a4acb0', long, 0.05);
    addPipe(put, '#b9c0c3', short, 0.05);
}

export function addCampusDetails(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addTestKitchenFront(put);
    addTastingLab(put);
    addWebMast(put);
    addWebEmblem(put);
    addRoofDucts(put);
}

export const campusDetailFootprints = (): readonly Flat[] => [
    flatOf(rectangle([9.95, 14.07], [26.2, 26.34])),
    ...[11.54, 12.5].map((x) => flatOf(rectangle([x - 0.03, x + 0.03], [26.44, 26.5]))),
    ...LAB_POSTS.map(([x, z]) => flatOf(rectangle([x - 0.03, x + 0.03], [z - 0.03, z + 0.03]))),
    flatOf(rectangle([9.18, 9.72], [26.12, 26.52])),
];
export const campusDetailRoofs = (): readonly Flat[] => [
    flatOf(rectangle([9, 9.9], [25.96, 26.68])),
    flatOf(rectangle([11.5, 12.54], [26.2, 26.51])),
];
