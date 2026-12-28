import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    type BufferGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addBoulder, addButte, type RockPaint } from './rock-shapes';
import { prism, slopes, wedge } from './shapes';
import { addFence, addPlanks, addTimber, alongLine, spaced, type Line } from './timber';

export interface Site {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    // Half of its size across and from front to back.
    readonly half: readonly [across: number, deep: number];
}

export const TAVERN: Site = { x: -20.45, z: -32.62, turn: -0.15, half: [0.52, 0.42] };
export const MILL: Site = { x: -18.72, z: -32.95, turn: 0.2, half: [0.28, 0.24] };
export const FORT: Site = { x: -28.2, z: -42.95, turn: 0.1, half: [0.74, 0.6] };
export const MIKE_FINK: Site = { x: -27.1, z: -48.76, turn: 2.65, half: [0.4, 0.34] };
export const SHACK: Site = { x: -20.98, z: -38.36, turn: 2.6, half: [0.18, 0.16] };
export const TREEHOUSE: Site = { x: -20.72, z: -34.62, turn: 0.5, half: [0.3, 0.3] };
const LOOKOUT = { x: -24.12, z: -38.84, turn: 2.4 } as const;

const SITES: readonly Site[] = [TAVERN, MILL, FORT, MIKE_FINK, SHACK];

const [TEAL, BROWN, SHINGLE, RED] = ['#4e5a52', '#5e4634', '#8a7660', '#8e2e28'];
const DRYSTONE: RockPaint = { side: '#9c8c70', ledge: '#b5a88c', shade: '#6f6350' };
const [LOGS, WOOD, GREY] = ['#7a5738', '#5a4838', '#7a6e5c'];

// Lafitte's Tavern, three crooked storeys stacked up on a stone terrace.
function addTavern(put: Put): void {
    const terrace = [
        [-0.72, -0.44],
        [0.7, -0.44],
        [0.74, 0.62],
        [-0.76, 0.66],
    ] as const;
    put(prism(terrace, [0, 0.16], 1.04), DRYSTONE.side, [0, 0, 0], undefined, WALL.brick);
    for (let i = 0; i < 4; i++) {
        put(new BoxGeometry(0.34, 0.04 * (4 - i), 0.05), '#b0a184', [
            -0.2,
            0.02 * (4 - i),
            0.68 + i * 0.05,
        ]);
    }
    const storey = (
        [x, z]: readonly [number, number],
        [wide, high, deep]: readonly [number, number, number],
        base: number,
        colour: string,
    ) =>
        put(
            new BoxGeometry(wide, high, deep),
            colour,
            [x, base + high / 2, z],
            undefined,
            WALL.planks,
        );
    storey([0, 0], [1, 0.36, 0.8], 0.16, TEAL);
    put(slopes(1.24, 0.14, 1.06, 0.8), SHINGLE, [0, 0.57, 0.02]);
    storey([0.06, -0.04], [0.8, 0.3, 0.62], 0.62, TEAL);
    put(slopes(0.98, 0.13, 0.82, 0.74), SHINGLE, [0.06, 0.96, -0.03]);
    storey([0.12, -0.06], [0.52, 0.2, 0.42], 1, BROWN);
    put(wedge(0.68, 0.2, 0.6), '#7c6a55', [0.12, 1.19, -0.06]);
    put(new BoxGeometry(0.1, 0.5, 0.1), '#8a5444', [-0.24, 1.18, -0.16]);
    for (const [x, y, z] of [
        [-0.24, 0.36, 0.405],
        [0.26, 0.36, 0.405],
        [-0.12, 0.78, 0.275],
        [0.24, 0.78, 0.275],
        [0.12, 1.1, 0.155],
    ] as const) {
        put(new BoxGeometry(0.17, 0.13, 0.015), RED, [x, y, z]);
        put(new BoxGeometry(0.12, 0.09, 0.02), '#2f3b40', [x, y, z]);
    }
    put(new BoxGeometry(0.14, 0.24, 0.02), RED, [0, 0.28, 0.405]);
    for (const x of [-0.52, 0, 0.52]) {
        put(new BoxGeometry(0.03, 0.36, 0.03), WOOD, [x, 0.34, 0.5]);
    }
    // The mast behind it, with a crow's nest
    addTimber(put, WOOD, [-0.42, 0, -0.5], [-0.42, 1.85, -0.5], 0.035);
    put(new CylinderGeometry(0.09, 0.06, 0.1, 7), WOOD, [-0.42, 1.5, -0.5]);
    addTimber(put, WOOD, [-0.62, 1.7, -0.5], [-0.22, 1.7, -0.5], 0.02);
}

// The flat stone apron where Fantasmic plays at night.
function addApron(put: Put): void {
    const apron = [
        [-20.85, -31.75],
        [-19.55, -31.85],
        [-19.45, -31.05],
        [-19.95, -30.72],
        [-20.55, -30.95],
    ] as const;
    put(prism(apron, [0, 0.03]), '#b7ac98', [0, 0, 0]);
    for (const [x, z, size, colour] of [
        [-19.7, -31.72, 0.16, '#8a7a64'],
        [-20.72, -31.62, 0.13, GREY],
        [-19.62, -31.5, 0.1, '#a08c6c'],
    ] as const) {
        put(
            new BoxGeometry(size, size * 0.8, size),
            colour,
            [x, size * 0.4, z],
            undefined,
            WALL.planks,
        );
    }
}

function addMill(put: Put): void {
    put(new BoxGeometry(0.42, 0.34, 0.42), GREY, [-0.06, 0.17, 0], undefined, WALL.planks);
    put(wedge(0.6, 0.2, 0.56).rotateY(Math.PI / 2), SHINGLE, [-0.06, 0.34, 0]);
    const [x, y] = [0.26, 0.24];
    for (const side of [-0.06, 0.06]) {
        const rim = new CylinderGeometry(0.31, 0.31, 0.02, 12, 1, true).rotateZ(Math.PI / 2);
        put(rim, '#5c4c3a', [x + side, y, 0]);
        put(rim.clone().scale(1, 0.9, 0.9), '#7a6650', [x + side, y, 0]);
    }
    around(12, (angle) => {
        const at = [x, y + Math.cos(angle) * 0.3, Math.sin(angle) * 0.3] as const;
        put(new BoxGeometry(0.15, 0.03, 0.06), '#7a6650', at, (bucket) => {
            bucket.rotation.x = angle;
        });
    });
    for (const angle of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        put(new BoxGeometry(0.02, 0.58, 0.025), '#5c4c3a', [x, y, 0], (spoke) => {
            spoke.rotation.x = angle;
        });
    }
    addTimber(put, '#6b5a45', [x, 0.58, -0.7], [x, 0.55, -0.1], 0.09, 0.05);
    addTimber(put, '#6b5a45', [x, 0, -0.66], [x, 0.56, -0.66], 0.03);
}

// Pointed logs side by side, drawn as one wall with teeth along its top.
export function addPalisade(put: Put, line: Line, tall: number, colour: string): void {
    alongLine(line, (from, to) => {
        const [ax, , az] = from;
        const mid = [(ax + to[0]) / 2, tall / 2, (az + to[2]) / 2] as const;
        const long = Math.hypot(to[0] - ax, to[2] - az);
        const turn = Math.atan2(-(to[2] - az), to[0] - ax);
        const wall: BufferGeometry = new BoxGeometry(long, tall, 0.04);
        put(wall, colour, mid, (piece) => {
            piece.rotation.y = turn;
        });
        for (const [x, , z] of spaced([from, to], 0.07)) {
            put(new ConeGeometry(0.03, 0.07, 4), '#9a7a58', [x, tall + 0.03, z]);
        }
    });
}

// A square log tower, wider at the top than at the bottom.
export function addBlockhouse(
    put: Put,
    x: number,
    z: number,
    size: number,
    tall: number,
    colour: string,
): void {
    const low = new BoxGeometry(size, tall * 0.6, size);
    put(low, colour, [x, tall * 0.3, z], undefined, WALL.logs);
    const high = new BoxGeometry(size * 1.22, tall * 0.4, size * 1.22);
    put(high, colour, [x, tall * 0.8, z], undefined, WALL.logs);
    put(slopes(size * 1.45, tall * 0.26, size * 1.45, 0.1), '#75675a', [x, tall * 1.13, z]);
}

function addFort(put: Put): void {
    const [wide, deep, colour] = [0.62, 0.48, '#6a4d38'];
    const wall = (...flat: readonly number[]): Line =>
        flat.flatMap((x, i) => (i % 2 ? [] : [[x, 0, flat[i + 1] ?? 0] as const]));
    addPalisade(
        put,
        wall(-0.16, deep, -wide, deep, -wide, -deep, wide, -deep, wide, deep, 0.16, deep),
        0.46,
        colour,
    );
    for (const [x, z] of [
        [-wide, deep],
        [wide, -deep],
    ] as const) {
        addBlockhouse(put, x, z, 0.24, 0.84, '#5a4130');
    }
    for (const x of [-0.17, 0.17])
        put(new BoxGeometry(0.045, 0.62, 0.045), '#7a6248', [x, 0.31, deep]);
    put(new BoxGeometry(0.42, 0.04, 0.04), '#7a6248', [0, 0.6, deep]);
    put(new BoxGeometry(0.3, 0.08, 0.02), '#3a2a1e', [0, 0.52, deep + 0.01]);
    put(new BoxGeometry(0.24, 0.025, 0.024), '#efe6cc', [0, 0.52, deep + 0.012]);
    put(new BoxGeometry(0.5, 0.26, 0.3), LOGS, [0, 0.13, -0.22], undefined, WALL.logs);
    put(wedge(0.42, 0.18, 0.62).rotateY(Math.PI / 2), SHINGLE, [0, 0.26, -0.22]);
}

function addMikeFink(put: Put): void {
    put(new BoxGeometry(0.68, 0.34, 0.46), LOGS, [0, 0.17, -0.08], undefined, WALL.logs);
    put(wedge(0.86, 0.36, 0.6), '#8e8270', [0, 0.34, -0.08]);
    put(wedge(0.72, 0.3, 0.02), '#6b5a48', [0, 0.34, 0.225], undefined, WALL.planks);
    put(new BoxGeometry(0.1, 0.1, 0.02), '#a9bdc4', [0, 0.46, 0.236]);
    put(new BoxGeometry(0.84, 0.02, 0.24), '#8e8270', [0, 0.345, 0.28], (roof) => {
        roof.rotation.x = 0.22;
    });
    for (const x of [-0.34, 0.34]) {
        put(new BoxGeometry(0.035, 0.32, 0.035), '#8a6a48', [x, 0.16, 0.37]);
        addTimber(put, '#8a6a48', [x, 0.2, 0.37], [x * 0.7, 0.31, 0.37], 0.022);
    }
    put(new BoxGeometry(0.12, 0.24, 0.02), '#a0703c', [0, 0.12, 0.155]);
    for (const x of [-0.22, 0.22]) put(new BoxGeometry(0.1, 0.1, 0.02), '#3a3f3c', [x, 0.2, 0.155]);
    put(new CylinderGeometry(0.04, 0.04, 0.09, 7), '#8a6440', [0.14, 0.045, 0.3]);
}

function addShack(put: Put): void {
    put(new BoxGeometry(0.32, 0.3, 0.3), GREY, [0, 0.15, 0], undefined, WALL.planks);
    put(wedge(0.42, 0.16, 0.4), '#8f8370', [0, 0.3, 0]);
    put(new BoxGeometry(0.13, 0.22, 0.02), '#5c5346', [0, 0.11, 0.155]);
}

// The big tree with its landings, and the crooked cabin over the way through.
function addTreehouse(put: Put): void {
    addTimber(put, '#8a8272', [0, 0, 0], [0.04, 0.9, 0.02], 0.13);
    for (const [x, y, z, size] of [
        [0, 1.45, 0, 0.42],
        [0.34, 1.22, 0.1, 0.32],
        [-0.32, 1.26, -0.08, 0.33],
        [0.04, 1.2, -0.36, 0.3],
        [-0.04, 1.14, 0.34, 0.27],
    ] as const) {
        addTimber(put, '#8a8272', [0.03, 0.7, 0.02], [x * 0.9, y, z * 0.9], 0.045);
        put(
            new IcosahedronGeometry(size, 0).scale(1, 0.72, 1),
            size > 0.32 ? '#6e8a52' : '#5e7a44',
            [x, y, z],
        );
    }
    put(new BoxGeometry(0.6, 0.035, 0.56), GREY, [0, 0.44, 0]);
    for (const x of [-0.27, 0.27]) {
        for (const z of [-0.25, 0.25]) put(new BoxGeometry(0.03, 0.44, 0.03), WOOD, [x, 0.22, z]);
    }
    const rail: Line = [
        [-0.3, 0.45, 0.28],
        [-0.3, 0.45, -0.28],
        [0.3, 0.45, -0.28],
        [0.3, 0.45, 0.28],
        [-0.3, 0.45, 0.28],
    ];
    addFence(put, rail, { colour: '#8a7a60', height: 0.12, gap: 0.15 });
    put(
        new BoxGeometry(0.3, 0.26, 0.24),
        GREY,
        [0.08, 0.58, 0.12],
        (cabin) => {
            cabin.rotation.z = 0.08;
        },
        WALL.planks,
    );
    for (const x of [0.02, 0.14])
        put(new BoxGeometry(0.07, 0.12, 0.02), '#c9b26a', [x, 0.6, 0.246]);
}

// The timber lookout on top of Castle Rock.
function addLookout(put: Put): void {
    const top = 0.88;
    put(new BoxGeometry(0.66, 0.04, 0.5), WOOD, [0, top, 0]);
    for (const x of [-0.29, 0.29]) {
        for (const z of [-0.21, 0.21])
            put(new BoxGeometry(0.035, top, 0.035), WOOD, [x, top / 2, z]);
    }
    const rail: Line = [
        [0.02, top, 0.24],
        [0.32, top, 0.24],
        [0.32, top, -0.24],
    ];
    addFence(put, rail, { colour: '#edebe2', height: 0.12, gap: 0.1, thick: 0.011, braced: true });
    put(new BoxGeometry(0.26, 0.24, 0.02), GREY, [-0.18, top + 0.14, 0.24], undefined, WALL.planks);
    for (const x of [-0.24, -0.12])
        put(new BoxGeometry(0.07, 0.13, 0.026), '#b9c4bc', [x, top + 0.16, 0.24]);
    addTimber(put, WOOD, [0, top, -0.05], [0, top + 0.62, -0.05], 0.03);
    addTimber(put, WOOD, [0.29, top, 0.2], [0.29, top + 0.42, 0.2], 0.022);
    addTimber(put, WOOD, [-0.16, top + 0.5, -0.05], [0.2, top + 0.5, -0.05], 0.018);
    put(new BoxGeometry(0.16, 0.1, 0.01), '#1c1c1e', [0.09, top + 0.57, -0.05]);
    for (const x of [-0.27, 0.12])
        put(new CylinderGeometry(0.045, 0.045, 0.1, 7), '#8f8a80', [x, top + 0.07, -0.12]);
}

// The dark ways in to the caves, and the wreck in Smuggler's Cove.
function addCove(put: Put): void {
    for (const [x, z, turn] of [
        [-24.62, -39.42, 2.5],
        [-24.36, -38.5, -0.75],
        [-25.6, -39.52, -0.7],
    ] as const) {
        put(new BoxGeometry(0.17, 0.2, 0.12), '#1c1613', [x, 0.1, z], (mouth) => {
            mouth.rotation.y = turn;
        });
    }
    for (const [x, z] of [
        [-21.74, -34.85],
        [-20.1, -34.7],
    ] as const) {
        addButte(put, [x, z], [0.46, 0.42], [0, 0.34], {
            side: '#c9b089',
            ledge: '#dcc7a4',
            shade: '#8f7a5a',
        });
        put(new BoxGeometry(0.12, 0.17, 0.42), '#1c1613', [x, 0.085, z]);
    }
    const wreck = prism(
        [
            [-0.09, -0.2],
            [0.09, -0.2],
            [0.02, 0.24],
        ],
        [-0.02, 0.13],
        0.7,
    );
    put(wreck, '#6a625a', [-20.95, 0.02, -37.32], (piece) => {
        piece.rotation.set(0.2, 0.7, 0.3);
    });
    put(new BoxGeometry(0.03, 0.05, 0.16), '#8e3a30', [-20.92, 0.12, -37.3]);
    const steps: Line = [
        [-25.5, 0.06, -39.72],
        [-25.12, 0.42, -39.4],
        [-24.5, 0.84, -38.98],
    ];
    addPlanks(put, '#b39a7c', steps, 0.18, 0.05);
}

// Rounded rocks round the island's edge, where no path or bridge meets the water.
const EDGE = [
    [-30.18, -44.6, 0.14],
    [-30.25, -46.1, 0.16],
    [-30.1, -47.4, 0.13],
    [-29.6, -48.65, 0.17],
    [-28.6, -49.35, 0.15],
    [-25.75, -48.6, 0.17],
    [-25.6, -47.4, 0.14],
    [-26.1, -45.9, 0.15],
    [-26.05, -44.2, 0.12],
    [-19.4, -38.3, 0.13],
    [-18.35, -37.55, 0.13],
    [-18.42, -34.2, 0.11],
    [-20.25, -30.4, 0.14],
    [-22.85, -34.6, 0.12],
    [-23.9, -36.95, 0.12],
    [-26.2, -39.1, 0.13],
] as const;

const at =
    (pieces: Pieces) =>
    ({ x, z, turn }: Omit<Site, 'half'>): Put =>
        pieces.group(x, z, 1, { turn });

// What stands behind the stage of Fantasmic!, which throws its light on them.
export function addStageHouses(pieces: Pieces): void {
    addTavern(at(pieces)(TAVERN));
    addMill(at(pieces)(MILL));
}

export function addIsland(pieces: Pieces): void {
    const on = at(pieces);
    const put = pieces.group(0, 0);
    addStageHouses(pieces);
    addApron(put);
    addFort(on(FORT));
    addMikeFink(on(MIKE_FINK));
    addShack(on(SHACK));
    addTreehouse(on(TREEHOUSE));
    addLookout(on(LOOKOUT));
    addCove(put);
    EDGE.forEach(([x, z, size]) => addBoulder(put, [x, z], size));
}

function outlineOf(site: Site): Flat {
    const [w, d] = site.half;
    return placed(site, [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
    ]);
}

// The treehouse's landing, whose way through is open below.
export const islandRoofs = (): readonly Flat[] => [outlineOf(TREEHOUSE)];

export function islandFootprints(): readonly Flat[] {
    return [
        ...SITES.map(outlineOf),
        circle(TREEHOUSE.x, TREEHOUSE.z, 0.12),
        circle(-21.74, -34.85, 0.24),
        circle(-20.1, -34.7, 0.24),
    ];
}
