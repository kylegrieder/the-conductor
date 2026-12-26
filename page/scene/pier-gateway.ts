import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';
import { addFence, addPlanks, type Line } from './timber';
import { PIER_BRIDGE } from './waterfront-ways';

const [CREAM, TRIM, BLUE] = ['#ede6d6', '#f4f1ea', '#2c86b8'];
const [BERRY, GILT, RED] = ['#a83a52', '#c9a24a', '#c8303c'];
const LAKE_GLASS = '#3e6e8a';

const ARCH = { x: -16.87, z: 39.95, half: 0.51 } as const;
// The two towers with great onion domes, one on each side of the way in.
const TOWERS = [
    { x: -18.45, z: 41.35, pennant: '#2c6fb0' },
    { x: -15.82, z: 40.58, pennant: '#e8b830' },
] as const;
const TOWER_REACH = 0.36;
const TENT = { x: -17.72, z: 44.72 } as const;

// An onion dome, wider than its neck and drawn up to a point.
function addOnion(put: Put, [x, y, z]: readonly [number, number, number], size: number): void {
    const dome = new SphereGeometry(size, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.72);
    put(dome, BERRY, [x, y, z]);
    put(new ConeGeometry(size * 0.62, size * 0.95, 10, 1, true), BERRY, [x, y + size * 1.24, z]);
    put(new CylinderGeometry(size * 1.005, size * 1.005, size * 0.08, 10, 1, true), GILT, [
        x,
        y + size * 0.05,
        z,
    ]);
}

function addTower(pieces: Pieces, { x, z, pennant }: (typeof TOWERS)[number]): void {
    const put = pieces.group(x, z);
    put(new CylinderGeometry(0.3, 0.32, 0.5, 8), CREAM, [0, 0.25, 0], undefined, WALL.grid);
    put(new CylinderGeometry(0.3, 0.42, 0.12, 8, 1, true), BLUE, [0, 0.52, 0]);
    put(new CylinderGeometry(0.3, 0.3, 0.08, 8), GILT, [0, 0.6, 0]);
    addOnion(put, [0, 0.9, 0], 0.36);
    put(new CylinderGeometry(0.11, 0.13, 0.2, 8), TRIM, [0, 1.52, 0]);
    addOnion(put, [0, 1.7, 0], 0.13);
    put(new CylinderGeometry(0.008, 0.008, 0.3, 4), GILT, [0, 2, 0]);
    put(new BoxGeometry(0.16, 0.07, 0.008), pennant, [0.08, 2.11, 0]);
}

// The arch over the end of the bridge, with blocks where its letters are.
function addArch(pieces: Pieces): void {
    const put = pieces.group(ARCH.x, ARCH.z);
    for (const side of [-1, 1]) {
        const x = side * ARCH.half;
        put(new BoxGeometry(0.13, 1.05, 0.13), CREAM, [x, 0.52, 0]);
        put(new BoxGeometry(0.15, 0.04, 0.15), '#2e5e8e', [x, 0.42, 0]);
        put(new BoxGeometry(0.16, 0.05, 0.16), '#2e5e8e', [x, 1.06, 0]);
        addOnion(put, [x, 1.16, 0], 0.07);
    }
    const bow = new CylinderGeometry(1, 1, 0.05, 16, 1, false, -Math.PI / 2, Math.PI);
    put(bow.rotateX(-Math.PI / 2).scale(0.5, 0.17, 1), '#2e5e8e', [0, 1.13, 0]);
    put(new BoxGeometry(1.02, 0.26, 0.05), '#2e5e8e', [0, 1.02, 0]);
    put(new BoxGeometry(0.94, 0.2, 0.07), '#efe3c4', [0, 1.02, 0]);
    for (let i = 0; i < 9; i++) {
        if (i === 5) continue;
        put(new BoxGeometry(0.055, 0.12, 0.09), '#8a2442', [-0.36 + i * 0.09, 1.02, 0]);
    }
    put(new SphereGeometry(0.06, 8, 6), '#e8b428', [0, 1.34, 0]);
}

export const LAMPLIGHT = { x: -18.2, z: 43.3, w: 1.36, d: 2.05 } as const;
const GLASS = { x: -19.02, z: 42.5, radius: 0.3 } as const;
const PAVILION = { x: -19.95, z: 41.92, w: 0.9, d: 0.5 } as const;

function addVeranda(put: Put): void {
    const { x, z, w, d } = LAMPLIGHT;
    const [west, south, north] = [x - w / 2 - 0.13, z + d / 2, z - d / 2 + 0.55];
    const [low, high] = [0.07, 0.58];
    for (const y of [low, high]) {
        const line: Line = [
            [west, y, north],
            [west, y, south],
        ];
        addPlanks(put, y === low ? '#a8906c' : '#d8cfbd', line, 0.26, 0.03);
        const rail: Line = [
            [west - 0.12, y, north],
            [west - 0.12, y, south],
        ];
        addFence(put, rail, { colour: TRIM, height: 0.12, gap: 0.2, thick: 0.01, braced: true });
    }
    for (let i = 0; i < 6; i++) {
        const at = north + 0.03 + (i * (south - north - 0.06)) / 5;
        put(new BoxGeometry(0.03, 0.98, 0.03), TRIM, [west - 0.11, 0.49, at]);
    }
    const awning = new BoxGeometry(0.34, 0.03, south - north + 0.06);
    put(awning, RED, [west, 1, (north + south) / 2], (roof) => {
        roof.rotation.z = 0.22;
    });
}

// Lamplight Lounge: white galleries, red roofs and a glass tower at the corner by the water.
function addLamplight(pieces: Pieces): void {
    const { x, z, w, d } = LAMPLIGHT;
    const put = pieces.group(0, 0);
    put(new BoxGeometry(w, 1.02, d), '#e8dcc0', [x, 0.51, z], undefined, WALL.victorian);
    put(new BoxGeometry(w + 0.08, 0.06, d + 0.08), TRIM, [x, 1.03, z]);
    put(slopes(w + 0.1, 0.26, d + 0.1, 0.62), RED, [x, 1.18, z]);
    put(new BoxGeometry(w * 0.5, 0.05, d * 0.5), '#8e99a2', [x, 1.32, z]);
    addVeranda(put);
    put(new CylinderGeometry(0.13, 0.15, 0.2, 8), TRIM, [x + 0.35, 1.38, z - 0.6]);
    addOnion(put, [x + 0.35, 1.56, z - 0.6], 0.16);

    const { x: gx, z: gz, radius } = GLASS;
    put(new CylinderGeometry(radius, radius, 0.5, 8), '#e8dcc0', [gx, 0.25, gz]);
    put(new CylinderGeometry(radius * 0.96, radius * 0.96, 0.52, 8), LAKE_GLASS, [gx, 0.76, gz]);
    for (const y of [0.5, 0.76, 1.03]) {
        put(new CylinderGeometry(radius * 1.03, radius * 1.03, 0.035, 8), TRIM, [gx, y, gz]);
    }
    put(new CylinderGeometry(0.07, radius * 1.16, 0.34, 8), '#c9a45a', [gx, 1.21, gz]);
    addOnion(put, [gx, 1.45, gz], 0.08);

    const { x: px, z: pz, w: pw, d: pd } = PAVILION;
    put(new BoxGeometry(pw, 0.05, pd), '#a8906c', [px, 0.045, pz]);
    for (const [ax, az] of [
        [-0.4, -0.2],
        [-0.4, 0.2],
        [0, -0.2],
        [0, 0.2],
        [0.4, -0.2],
        [0.4, 0.2],
    ] as const) {
        put(new BoxGeometry(0.025, 0.36, 0.025), TRIM, [px + ax, 0.24, pz + az]);
    }
    put(slopes(pw + 0.12, 0.2, pd + 0.14, 0.3), RED, [px, 0.51, pz]);
    // The striped tent behind it
    for (let i = 0; i < 12; i++) {
        const [from, share] = [(i / 12) * Math.PI * 2, Math.PI / 6];
        const slice = new ConeGeometry(0.33, 0.2, 1, 1, true, from, share);
        put(slice, i % 2 ? '#d98a96' : '#b8434e', [TENT.x, 0.55, TENT.z]);
    }
    put(new CylinderGeometry(0.02, 0.02, 0.5, 5), TRIM, [TENT.x, 0.25, TENT.z]);
}

export function addPierGateway(pieces: Pieces): void {
    addArch(pieces);
    TOWERS.forEach((tower) => addTower(pieces, tower));
    addLamplight(pieces);
}

const box = (x: number, z: number, w: number, d: number): Flat =>
    placed({ x, z, turn: 0 }, [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
    ]);

export const gatewayFootprints = (): readonly Flat[] => [
    ...TOWERS.map(({ x, z }) => circle(x, z, TOWER_REACH)),
    ...[-1, 1].map((side) => box(ARCH.x + side * ARCH.half, ARCH.z, 0.17, 0.17)),
    box(LAMPLIGHT.x - 0.13, LAMPLIGHT.z, LAMPLIGHT.w + 0.28, LAMPLIGHT.d + 0.04),
    circle(GLASS.x, GLASS.z, GLASS.radius + 0.03),
    box(PAVILION.x, PAVILION.z, PAVILION.w + 0.08, PAVILION.d + 0.08),
    circle(TENT.x, TENT.z, 0.05),
];
export const gatewayRoofs = (): readonly Flat[] => [
    circle(TENT.x, TENT.z, 0.34),
    box(ARCH.x, ARCH.z, PIER_BRIDGE.width + 0.3, 0.3),
];
