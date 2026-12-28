import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    DodecahedronGeometry,
    SphereGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { slopes, wedge } from './shapes';
import { addTimber } from './timber';

const SIDES = [-1, 1] as const;
const DARK = '#3b2f33';

// Where the aerial photograph shows their roofs.
export const MICKEYS = { x: -1.43, z: -70.65, turn: 1, scale: 0.64 } as const;
export const MINNIES = { x: -0.12, z: -71.78, turn: 0.35 } as const;
export const GOOFYS = { x: 0.98, z: -67.58, turn: Math.PI + 0.5 } as const;

// A fat baluster, as every porch in the land has.
function addColumn(put: Put, colour: string, [x, z]: readonly [number, number], tall: number) {
    put(new CylinderGeometry(0.045, 0.075, tall * 0.62, 9), colour, [x, tall * 0.33, z]);
    put(new CylinderGeometry(0.05, 0.045, tall * 0.34, 9), colour, [x, tall * 0.8, z]);
    put(new CylinderGeometry(0.075, 0.055, tall * 0.08, 9), colour, [x, tall * 0.96, z]);
    put(new CylinderGeometry(0.085, 0.09, tall * 0.08, 9), colour, [x, tall * 0.04, z]);
}

// A steep gabled roof with pale boards along its front edges.
function addGable(
    put: Put,
    { roof, wall, trim }: { readonly roof: string; readonly wall: string; readonly trim: string },
    [x, y, z]: readonly [number, number, number],
    [width, height, depth]: readonly [number, number, number],
): void {
    put(wedge(width, height, depth), roof, [x, y, z]);
    const front = z + depth / 2;
    put(wedge(width * 0.86, height * 0.86, 0.03), wall, [x, y, front]);
    for (const side of SIDES) {
        const foot = [x + (side * width) / 2, y, front + 0.01] as const;
        addTimber(put, trim, foot, [x, y + height, front + 0.01], 0.05, 0.06);
    }
}

const MICKEY = { wall: '#d8934a', trim: '#f1e3c0', roof: '#b04a50', green: '#2f6b50' } as const;

// The entry gable: a round arch on fat columns, under a lantern on a curled bracket.
function addMickeysPorch(put: Put): void {
    const { wall, trim, green } = MICKEY;
    put(new BoxGeometry(0.72, 0.5, 0.5), wall, [0, 0.25, -0.12]);
    addGable(put, MICKEY, [0, 0.46, -0.1], [1.08, 0.86, 0.62]);
    const arch = (radius: number) =>
        new CylinderGeometry(radius, radius, 0.03, 14, 1, false, 0, Math.PI)
            .rotateX(Math.PI / 2)
            .rotateZ(Math.PI / 2);
    put(arch(0.25), trim, [0, 0.42, 0.225]);
    put(arch(0.19), DARK, [0, 0.42, 0.24]);
    put(new BoxGeometry(0.38, 0.42, 0.03), DARK, [0, 0.21, 0.13]);
    for (const x of [-0.42, -0.26, 0.26, 0.42]) addColumn(put, trim, [x, 0.2], 0.42);
    put(new BoxGeometry(0.3, 0.05, 0.14), trim, [-0.34, 0.44, 0.2]);
    put(new BoxGeometry(0.3, 0.05, 0.14), trim, [0.34, 0.44, 0.2]);
    addTimber(put, green, [0, 1.28, 0.2], [0, 1.24, 0.34], 0.06, 0.09);
    put(new CylinderGeometry(0.06, 0.06, 0.06, 10).rotateZ(Math.PI / 2), green, [0, 1.3, 0.34]);
    put(new SphereGeometry(0.055, 8, 6), '#fbf6e6', [0, 1.08, 0.33]);
    put(new BoxGeometry(0.012, 0.12, 0.012), DARK, [0, 1.18, 0.33]);
}

function addMickeys(put: Put): void {
    const { wall, trim, roof, green } = MICKEY;
    // The long front room, whose ridge runs away from the porch on both sides
    put(new BoxGeometry(2.5, 0.12, 0.92), '#6b7c92', [0.12, 0.06, -0.68]);
    put(new BoxGeometry(2.42, 0.46, 0.84), wall, [0.12, 0.27, -0.68]);
    put(wedge(1.14, 0.72, 2.66).rotateY(Math.PI / 2), roof, [0.12, 0.47, -0.68]);
    for (const [y, tint] of [
        [0.2, '#c98838'],
        [0.32, '#c98838'],
    ] as const) {
        put(new BoxGeometry(2.43, 0.014, 0.85), tint, [0.12, y, -0.68]);
    }
    put(new BoxGeometry(2.68, 0.045, 0.05), trim, [0.12, 0.46, -0.1]);
    addMickeysPorch(put);
    // The dormer and its green window
    put(new BoxGeometry(0.3, 0.26, 0.4), wall, [0.72, 0.78, -0.42]);
    addGable(put, MICKEY, [0.72, 0.88, -0.44], [0.46, 0.32, 0.5]);
    put(new BoxGeometry(0.17, 0.2, 0.03), green, [0.72, 0.8, -0.21]);
    put(new BoxGeometry(0.1, 0.13, 0.035), DARK, [0.72, 0.8, -0.205]);
    put(new BoxGeometry(0.24, 0.04, 0.06), green, [0.72, 0.68, -0.2]);
    for (const x of [-0.78, 0.68, 1.08]) {
        put(new BoxGeometry(0.24, 0.2, 0.03), green, [x, 0.31, -0.25]);
        put(new BoxGeometry(0.12, 0.17, 0.035), '#7fa8b8', [x, 0.31, -0.245]);
    }
    for (const x of [0.62, 0.95, 1.3]) addColumn(put, trim, [x, -0.13], 0.42);
    // The wing that runs on towards the garden
    put(new BoxGeometry(0.44, 0.44, 0.7), wall, [-1.42, 0.22, -0.72]);
    put(wedge(0.62, 0.46, 0.86), roof, [-1.42, 0.42, -0.72]);
}

const FENCE = '#f6f4ec';
const FENCES = [
    [-2.6, -70.02, -1.85, -69.72],
    [-0.73, -71.32, -0.64, -71.02],
] as const;

function addPicketFence(put: Put): void {
    for (const [x0, z0, x1, z1] of FENCES) {
        const count = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.05);
        const turn = Math.atan2(-(z1 - z0), x1 - x0);
        for (let i = 0; i <= count; i++) {
            const share = i / count;
            const [x, z] = [x0 + (x1 - x0) * share, z0 + (z1 - z0) * share];
            if (i % 6 === 0) {
                put(new CylinderGeometry(0.022, 0.03, 0.16, 7), FENCE, [x, 0.08, z]);
                put(new SphereGeometry(0.03, 7, 5), FENCE, [x, 0.19, z]);
                continue;
            }
            put(new BoxGeometry(0.028, 0.11, 0.012), FENCE, [x, 0.07, z], (picket) => {
                picket.rotation.y = turn;
            });
        }
        addTimber(put, FENCE, [x0, 0.08, z0], [x1, 0.08, z1], 0.012, 0.02);
    }
}

const SCALES = ['#9d7fb0', '#c397b6', '#b48fc0', '#8a76ac'] as const;

// A four-sided tier of roof with rows of big scalloped shingles, longer than it is deep.
function addScales(put: Put, y: number, [low, high]: readonly [number, number], tall: number) {
    const tier = new CylinderGeometry(high * Math.SQRT2, low * Math.SQRT2, tall, 4, 1);
    put(tier.rotateY(Math.PI / 4), '#8a76ac', [0, y + tall / 2, 0]);
    const lean = Math.atan2(low - high, tall);
    const rows = Math.max(2, Math.round(Math.hypot(tall, low - high) / 0.11));
    for (let row = 0; row < rows; row++) {
        const share = (row + 0.3) / rows;
        const reach = low + (high - low) * share;
        const across = Math.max(1, Math.round((reach * 2) / 0.13));
        around(4, (angle, side) => {
            for (let k = 0; k < across; k++) {
                const x = ((k + 0.5) / across - 0.5) * reach * 2;
                const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
                const out = reach + 0.008;
                const at = [x * cos + out * sin, y + tall * share, out * cos - x * sin] as const;
                const scale = new CylinderGeometry(0.07, 0.07, 0.018, 6).rotateX(Math.PI / 2);
                put(scale, SCALES[(k * 3 + row + side) % 4] ?? SCALES[0], at, (piece) => {
                    piece.rotation.set(-lean, angle, 0, 'YXZ');
                });
            }
        });
    }
}

// Her weathervane, which is a heart on an arrow, and the chimney of grey stones beside it.
function addMinniesRidge(put: Put): void {
    put(new CylinderGeometry(0.008, 0.012, 0.24, 5), DARK, [0, 1.06, 0]);
    for (const side of SIDES) put(new SphereGeometry(0.03, 7, 5), '#5b4a6a', [side * 0.02, 1.2, 0]);
    put(new ConeGeometry(0.045, 0.07, 6).rotateX(Math.PI), '#5b4a6a', [0, 1.16, 0]);
    for (let i = 0; i < 6; i++) {
        const at = [-0.36, 0.52 + i * 0.1, -0.22] as const;
        put(new DodecahedronGeometry(0.085 - i * 0.004), i % 2 ? '#8f9aa0' : '#a3adb2', at);
    }
}

function addMinnies(put: Put): void {
    const [wall, pink, stone] = ['#efdfb4', '#e08fb4', '#9fb0b8'];
    put(new BoxGeometry(0.82, 0.4, 0.74), wall, [0, 0.2, -0.04]);
    put(new BoxGeometry(0.88, 0.07, 0.8), stone, [0, 0.035, -0.04]);
    // The swooping roof over the porch, the upper room and its peak
    addScales(put, 0.38, [0.54, 0.34], 0.2);
    put(new BoxGeometry(0.6, 0.2, 0.6), wall, [0, 0.64, 0]);
    addScales(put, 0.73, [0.38, 0.04], 0.24);
    // The wing on her garden side
    put(new BoxGeometry(0.36, 0.34, 0.4), wall, [0.5, 0.17, -0.02]);
    put(wedge(0.5, 0.26, 0.5).rotateY(Math.PI / 2), SCALES[1], [0.52, 0.33, -0.02]);
    for (const side of SIDES) {
        const lobe = new CylinderGeometry(0.052, 0.052, 0.03, 10).rotateX(Math.PI / 2);
        put(lobe, '#c8566e', [side * 0.04, 0.68, 0.3]);
    }
    const point = new ConeGeometry(0.088, 0.12, 4, 1, false, Math.PI / 4).scale(1, 1, 0.2);
    put(point.rotateX(Math.PI), '#c8566e', [0, 0.61, 0.3]);
    for (const x of [-0.36, -0.22, 0.22, 0.36]) addColumn(put, pink, [x, 0.47], 0.4);
    put(new BoxGeometry(0.22, 0.31, 0.03), '#6a4a5a', [0, 0.155, 0.335]);
    for (const x of [-0.27, 0.27]) put(new BoxGeometry(0.14, 0.17, 0.03), DARK, [x, 0.24, 0.335]);
    addMinniesRidge(put);
}

const GOOFY = { wall: '#2f6a9e', trim: '#e8d2a8', roof: '#c8683a' } as const;

// The green hat, the chimney of rough stones and the barrel that stand on the ridge.
function addGoofysRidge(put: Put): void {
    const [lime, stone] = ['#7fd028', '#6b7c92'];
    put(new CylinderGeometry(0.13, 0.12, 0.05, 10), lime, [0.1, 1.24, -0.1]);
    put(new CylinderGeometry(0.075, 0.085, 0.15, 10), lime, [0.1, 1.32, -0.1]);
    put(new CylinderGeometry(0.086, 0.086, 0.03, 10), '#2f5a30', [0.1, 1.28, -0.1]);
    for (const side of SIDES) {
        put(new SphereGeometry(0.055, 7, 5), lime, [0.1 + side * 0.045, 1.42, -0.1]);
    }
    for (let i = 0; i < 9; i++) {
        const y = 0.38 + i * 0.09;
        for (const side of SIDES) {
            const at = [0.4 + side * 0.05 + 0.02 * Math.sin(i), y, 0.12] as const;
            put(new DodecahedronGeometry(0.075), (i + side) % 3 ? stone : '#7f90a6', at);
        }
    }
    put(new CylinderGeometry(0.12, 0.08, 0.06, 9), '#8a6a48', [0.4, 1.2, 0.12]);
    const barrel = new CylinderGeometry(0.045, 0.045, 0.14, 8);
    put(barrel, '#c0392b', [-0.14, 1.28, -0.02], (piece) => {
        piece.rotation.z = 0.3;
    });
}

function addGoofys(put: Put): void {
    const { wall, trim, roof } = GOOFY;
    put(new BoxGeometry(1.02, 0.44, 0.56), trim, [0, 0.22, -0.12]);
    put(slopes(1.3, 0.34, 0.98, 0.5), roof, [0, 0.55, -0.04]);
    put(new BoxGeometry(0.56, 0.5, 0.46), trim, [-0.02, 0.76, -0.14]);
    put(wedge(0.7, 0.32, 0.76).rotateY(Math.PI / 2), roof, [-0.02, 0.96, -0.14]);
    put(new BoxGeometry(0.2, 0.2, 0.03), DARK, [-0.02, 0.8, -0.37]);
    // The tall blue gable over the door, between leaning posts
    put(new BoxGeometry(0.38, 0.86, 0.22), wall, [0, 0.43, 0.32]);
    addGable(put, GOOFY, [0, 0.82, 0.24], [0.62, 0.44, 0.44]);
    put(new BoxGeometry(0.2, 0.22, 0.03), '#5a3f30', [0, 0.72, 0.435]);
    put(new CylinderGeometry(0.1, 0.1, 0.03, 10).rotateX(Math.PI / 2), '#5a3f30', [0, 0.83, 0.435]);
    put(new BoxGeometry(0.18, 0.34, 0.03), DARK, [0, 0.17, 0.435]);
    for (const side of SIDES) {
        const foot = [side * 0.26, 0, 0.45] as const;
        addTimber(put, trim, foot, [side * 0.17, 0.9, 0.45], 0.055);
        for (const x of [0.4, 0.58]) {
            put(new BoxGeometry(0.045, 0.4, 0.045), '#d8b98a', [side * x, 0.2, 0.36]);
        }
        put(new BoxGeometry(0.26, 0.02, 0.03), trim, [side * 0.46, 0.13, 0.37]);
        put(new BoxGeometry(0.2, 0.2, 0.03), '#4a5f70', [side * 0.38, 0.25, 0.165]);
    }
    addGoofysRidge(put);
}

export function addToontownHouses(pieces: Pieces): void {
    addMickeys(pieces.group(MICKEYS.x, MICKEYS.z, MICKEYS.scale, { turn: MICKEYS.turn }));
    addMinnies(pieces.group(MINNIES.x, MINNIES.z, 1, { turn: MINNIES.turn }));
    addGoofys(pieces.group(GOOFYS.x, GOOFYS.z, 1, { turn: GOOFYS.turn }));
    addPicketFence(pieces.group(0, 0));
}

const box = (x0: number, z0: number, x1: number, z1: number) =>
    [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
    ] as const;

// Mickey's house is measured at the size it was modelled, not the size it stands.
const scaled = (corners: ReturnType<typeof box>) =>
    corners.map(([x, z]) => [x * MICKEYS.scale, z * MICKEYS.scale] as const);

export const houseFootprints = (): readonly Flat[] => [
    placed(MICKEYS, scaled(box(-1.7, -1.14, 1.4, -0.05))),
    placed(MICKEYS, scaled(box(-0.5, -0.1, 0.5, 0.3))),
    placed(MINNIES, box(-0.46, -0.44, 0.7, 0.53)),
    placed(GOOFYS, box(-0.65, -0.44, 0.65, 0.48)),
    ...FENCES.map(([x0, z0, x1, z1]) => [
        x0,
        z0 + 0.03,
        x1,
        z1 + 0.03,
        x1,
        z1 - 0.03,
        x0,
        z0 - 0.03,
    ]),
];
