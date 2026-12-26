import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { band, slopes } from './shapes';
import { addFence, addTimber } from './timber';

export const HANGAR = { x: -9.4, z: 7.2, w: 8.2, d: 3.3 } as const;
const [SAGE, DARK, TAN] = ['#5e7a70', '#4a6660', '#b08a64'];
const [ROOF, CREAM, RUST] = ['#b8c6d0', '#ece4d2', '#b0573a'];
const CELLS = 34;
const [EAVES, CROWN] = [1.55, 0.55];

// The height of the hangar's shallow curved roof, from its west end to its east end.
const roofAt = (x: number) => EAVES + CROWN * Math.cos((x / HANGAR.w) * Math.PI) ** 0.9;

const bow = (from: number, to: number, z: number, up = 0, steps = 16) =>
    Array.from({ length: steps + 1 }, (_, i) => {
        const x = from + ((to - from) * i) / steps;
        const inside = Math.max(-HANGAR.w / 2 + 0.001, Math.min(HANGAR.w / 2 - 0.001, x));
        return [x, roofAt(inside) + up, z];
    });
const level = (from: number, to: number, y: number, z: number, steps = 16) =>
    Array.from({ length: steps + 1 }, (_, i) => [from + ((to - from) * i) / steps, y, z]);

// Rows of cream and rust squares along both long edges of the roof.
function addCheckers(put: Put): void {
    const wide = HANGAR.w / CELLS;
    for (const side of [-1, 1]) {
        for (let row = 0; row < 2; row++) {
            const [out, into] = [HANGAR.d / 2 - row * wide, HANGAR.d / 2 - (row + 1) * wide];
            const [north, south] = side > 0 ? [into, out] : [-out, -into];
            for (const parity of [0, 1]) {
                for (let i = parity; i < CELLS; i += 2) {
                    const x = -HANGAR.w / 2 + i * wide;
                    const [far, near] = [north, south].map((z) => bow(x, x + wide, z, 0.012, 1));
                    if (!far || !near) continue;
                    put(band(near, far), (row + parity) % 2 ? CREAM : RUST, [0, 0, 0]);
                }
            }
        }
    }
}

function addHangar(pieces: Pieces): void {
    const put = pieces.group(HANGAR.x, HANGAR.z);
    const [half, south] = [HANGAR.w / 2, HANGAR.d / 2];
    put(band(level(-half, half, 0, south), bow(-half, half, south)), SAGE, [0, 0, 0]);
    put(band(bow(-half, half, -south), level(-half, half, 0, -south)), SAGE, [0, 0, 0]);
    put(band(bow(-half, half, south), bow(-half, half, -south)), ROOF, [0, 0, 0]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.03, EAVES, HANGAR.d), SAGE, [side * half, EAVES / 2, 0]);
    }
    addCheckers(put);
    // The parapet's edge, and patches of checks on the front below it
    const trim = bow(-half, half, south + 0.02, -0.07);
    put(band(trim, bow(-half, half, south + 0.02, 0.05)), CREAM, [0, 0, 0]);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 12; i++) {
            const [column, row] = [i % 4, Math.floor(i / 4)];
            put(new BoxGeometry(0.22, 0.22, 0.02), (column + row) % 2 ? TAN : DARK, [
                side * (2 + column * 0.22),
                0.95 + row * 0.22,
                south + 0.01,
            ]);
        }
    }
    put(new BoxGeometry(2.3, 1.35, 0.04), DARK, [0, 0.67, south]);
    for (let i = 1; i < 6; i++) {
        put(new BoxGeometry(0.03, 1.35, 0.06), SAGE, [-1.15 + i * 0.383, 0.67, south]);
    }
}

export const LOOKOUT = { x: -10.93, z: 11.2 } as const;

// The red-brown lookout tower across the road from the hangar.
function addLookout(pieces: Pieces): void {
    const put = pieces.group(LOOKOUT.x, LOOKOUT.z);
    const steel = '#6e2a26';
    const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ] as const;
    const at = (corner: readonly [number, number] | undefined, y: number) => {
        const reach = 0.24 - y * 0.06;
        return [(corner?.[0] ?? 0) * reach, y, (corner?.[1] ?? 0) * reach] as const;
    };
    corners.forEach((corner, i) => {
        const next = corners[(i + 1) % 4];
        addTimber(put, steel, at(corner, 0), at(corner, 1.35), 0.04);
        for (const y of [0.45, 0.9]) {
            addTimber(put, steel, at(corner, y), at(next, y), 0.022);
            addTimber(put, steel, at(corner, y), at(next, y + 0.45), 0.018);
        }
    });
    put(new BoxGeometry(0.52, 0.04, 0.52), steel, [0, 1.36, 0]);
    const edge = [
        [-0.25, 1.38, -0.25],
        [0.25, 1.38, -0.25],
        [0.25, 1.38, 0.25],
        [-0.25, 1.38, 0.25],
        [-0.25, 1.38, -0.25],
    ] as const;
    addFence(put, edge, { colour: steel, height: 0.1, bars: 2, gap: 0.5, thick: 0.012 });
    put(new BoxGeometry(0.34, 0.3, 0.34), '#8fa0a0', [0, 1.52, 0]);
    put(slopes(0.52, 0.14, 0.52, 0.1), steel, [0, 1.74, 0]);
}

// Log posts with hanging lanterns by the queue, on river stones.
const LANTERNS = [
    [-13.45, 10.75],
    [-8.3, 10.25],
] as const;

function addLogLamps(put: Put): void {
    for (const [x, z] of LANTERNS) {
        put(new CylinderGeometry(0.07, 0.09, 0.14, 7), '#b8b4a8', [x, 0.07, z]);
        put(new CylinderGeometry(0.025, 0.03, 0.62, 6), '#a0582e', [x, 0.42, z]);
        addTimber(put, '#a0582e', [x - 0.04, 0.68, z], [x + 0.24, 0.68, z], 0.035);
        put(new ConeGeometry(0.04, 0.07, 5), '#f0d08a', [x + 0.2, 0.61, z]);
    }
}

export function addAirfield(pieces: Pieces): void {
    addHangar(pieces);
    addLookout(pieces);
    addLogLamps(pieces.group(0, 0));
}

export const airfieldFootprints = (): readonly Flat[] => [
    placed({ x: HANGAR.x, z: HANGAR.z, turn: 0 }, [
        [-HANGAR.w / 2 - 0.02, -HANGAR.d / 2 - 0.02],
        [HANGAR.w / 2 + 0.02, -HANGAR.d / 2 - 0.02],
        [HANGAR.w / 2 + 0.02, HANGAR.d / 2 + 0.04],
        [-HANGAR.w / 2 - 0.02, HANGAR.d / 2 + 0.04],
    ]),
    placed({ ...LOOKOUT, turn: 0 }, [
        [-0.28, -0.28],
        [0.28, -0.28],
        [0.28, 0.28],
        [-0.28, 0.28],
    ]),
    ...LANTERNS.map(([x, z]) => circle(x, z, 0.1)),
    // The yellow aeroplane, which is a prop
    circle(-14.9, 9.8, 0.58),
];
