import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    DodecahedronGeometry,
    SphereGeometry,
} from 'three';

import { WALL } from './architecture';
import { addRailing } from './front-details';
import { around, type Put } from './pieces';
import { QUEUE_BRIDGE } from './raised-ways';
import { band, prow, slopes, wedge } from './shapes';
import { addBeam } from './treehouse';

const THATCH = '#857a62';
const DARK_THATCH = '#726853';
const BAMBOO = '#b0935a';
const BOARDS = '#8a4a3a';
const WOOD = '#5f4a35';
const SIDES = [-1, 1] as const;

// Two layers of straw, so that the roof has a ragged edge.
function addThatch(
    put: Put,
    [x, y, z]: readonly [number, number, number],
    [width, height, depth]: readonly [number, number, number],
    reach = 1.12,
): void {
    put(prow(width, height, depth, reach), THATCH, [x, y, z]);
    put(prow(width * 1.08, height * 0.5, depth * 1.04, 1.02), DARK_THATCH, [x, y - 0.06, z]);
    addBeam(
        put,
        BAMBOO,
        [x, y + height, z - (depth * reach) / 2],
        [x, y + height, z + (depth * reach) / 2],
        0.018,
    );
    // Poles that hold the straw down
    for (const side of SIDES) {
        for (const along of [-0.36, 0, 0.36]) {
            const [foot, top] = [x + (side * width) / 2, x + side * 0.02];
            const lift = y + 0.015;
            const [from, to] = [z + along * depth, z + along * depth * reach];
            addBeam(put, BAMBOO, [foot, lift, from], [top, lift + height, to], 0.012, 0.012, 4);
        }
    }
}

// The Enchanted Tiki Room, a longhouse whose carved gable faces the way in.
export function tikiRoom(put: Put): void {
    put(new BoxGeometry(1.5, 0.45, 1.9), '#7a6248', [0, 0.225, 0], undefined, WALL.logs);
    put(slopes(2.05, 0.3, 2.35, 0.66), DARK_THATCH, [0, 0.5, 0]);
    addThatch(put, [0, 0.5, 0], [1.42, 0.92, 2.05], 1.16);
    put(wedge(1.2, 0.78, 0.04), '#8a7268', [0, 0.53, 1.04]);
    for (const side of SIDES) {
        const [from, to] = [
            [side * 0.66, 0.5, 1.08],
            [0, 1.4, 1.2],
        ] as const;
        addBeam(put, BAMBOO, from, to, 0.022);
    }
    const masks = ['#b5552f', '#7a3f2e', '#a8762e', '#3f7a8a'];
    masks.forEach((colour, i) => {
        const mask = new SphereGeometry(0.06, 7, 5).scale(1, 2.4 - Math.abs(i - 1.5) * 0.5, 0.35);
        put(mask, colour, [(i - 1.5) * 0.17, 0.78, 1.075]);
    });
    put(new BoxGeometry(0.4, 0.34, 0.04), '#2f2620', [0, 0.17, 1.1]);
    // Its woven sign, between torches
    const sign = new CylinderGeometry(0.2, 0.2, 0.03, 14).rotateX(Math.PI / 2).scale(1, 0.6, 1);
    put(sign, '#c9a55e', [0.62, 0.38, 1.26]);
    put(new BoxGeometry(0.26, 0.06, 0.01), '#b32f2f', [0.62, 0.38, 1.28]);
    for (const x of [-0.75, 0.36, 0.88]) {
        put(new CylinderGeometry(0.012, 0.012, 0.5, 5), BAMBOO, [x, 0.25, 1.27]);
        put(new ConeGeometry(0.028, 0.08, 5), '#e8862c', [x, 0.54, 1.27]);
    }
}

export function juiceBar(put: Put): void {
    put(new BoxGeometry(0.44, 0.24, 0.34), '#7a6248', [0, 0.12, 0], undefined, WALL.planks);
    put(new BoxGeometry(0.5, 0.03, 0.4), BAMBOO, [0, 0.25, 0]);
    for (const x of SIDES) {
        for (const z of SIDES) {
            put(new CylinderGeometry(0.015, 0.015, 0.42, 5), BAMBOO, [x * 0.23, 0.21, z * 0.18]);
        }
    }
    addThatch(put, [0, 0.42, 0], [0.62, 0.3, 0.56]);
}

// The Tropical Hideaway: low thatched rooms, one tall gable and sails over the tables.
export function hideaway(put: Put): void {
    put(new BoxGeometry(1.5, 0.34, 0.4), BOARDS, [0, 0.17, -0.2], undefined, WALL.planks);
    put(slopes(1.75, 0.24, 0.72, 0.5), THATCH, [0, 0.42, -0.15]);
    addThatch(put, [-0.45, 0.46, -0.12], [0.56, 0.6, 0.72], 1.3);
    put(wedge(0.42, 0.44, 0.03), BOARDS, [-0.45, 0.48, 0.25]);
    for (const x of [-0.75, -0.25, 0.25, 0.75]) {
        put(new BoxGeometry(0.035, 0.34, 0.035), '#7c2e2a', [x, 0.17, 0.16]);
    }
}

export function sail(put: Put, colour: string): void {
    const cloth = new CylinderGeometry(0.42, 0.42, 0.012, 3);
    put(cloth, colour, [0, 0.52, 0], (piece) => {
        piece.rotation.set(0.12, 0.4, 0.1);
    });
    around(3, (angle) => {
        const at = [Math.sin(angle + 0.4) * 0.42, Math.cos(angle + 0.4) * 0.42] as const;
        put(new CylinderGeometry(0.014, 0.018, 0.56, 5), WOOD, [at[0], 0.28, at[1]]);
    });
}

export function hut(put: Put): void {
    put(new BoxGeometry(0.62, 0.36, 0.56), '#a98a68', [0, 0.18, 0], undefined, WALL.planks);
    put(slopes(0.86, 0.36, 0.8, 0.12), THATCH, [0, 0.52, 0]);
    put(slopes(0.92, 0.1, 0.86, 0.8), DARK_THATCH, [0, 0.37, 0]);
}

// The sign over the way in from the hub, along x from its south pier to its north pier.
function addSign(put: Put): void {
    const [span, pieces] = [1.02, 10];
    const at = (share: number) => {
        const x = (share - 0.5) * span;
        return [x, 0.54 + 0.2 * (1 - (2 * share - 1) ** 2)] as const;
    };
    for (let i = 0; i < pieces; i++) {
        const [from, to] = [at(i / pieces), at((i + 1) / pieces)];
        const [x, y] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        const tilt = Math.atan2(to[1] - from[1], to[0] - from[0]);
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.05;
        const lean = (piece: { rotation: { z: number } }) => {
            piece.rotation.z = tilt;
        };
        put(new BoxGeometry(long, 0.17, 0.035), '#b7965c', [x, y + 0.085, 0], lean);
        for (const edge of [0, 0.17]) {
            put(new BoxGeometry(long, 0.022, 0.06), '#c9a45a', [x, y + edge, 0], lean);
        }
        for (const side of SIDES) {
            put(new BoxGeometry(0.014, 0.1, 0.01), '#4a3a28', [x, y + 0.085, side * 0.025], lean);
            const bar = [x + 0.018, y + 0.1, side * 0.025] as const;
            put(new BoxGeometry(0.04, 0.014, 0.01), '#4a3a28', bar, lean);
        }
    }
    put(new SphereGeometry(0.05, 6, 6).scale(1, 2, 0.8), '#5b4632', [0, 1.06, 0]);
    for (const side of SIDES) {
        addBeam(put, '#6a5440', [side * 0.17, 0.9, 0], [-side * 0.12, 1.24, 0], 0.022, 0.01);
    }
}

// The entrance: a woven arch that springs from a tall leaning prow of thatch.
export function entranceArch(put: Put): void {
    addSign(put);
    const x = 0.76;
    for (const dx of SIDES) {
        for (const dz of SIDES) {
            put(new CylinderGeometry(0.018, 0.018, 0.4, 5), BAMBOO, [x + dx * 0.2, 0.2, dz * 0.18]);
        }
    }
    put(slopes(0.78, 0.26, 0.7, 0.55), THATCH, [x, 0.5, 0]);
    put(slopes(0.84, 0.07, 0.76, 0.85), DARK_THATCH, [x, 0.38, 0]);
    // The prow narrows and leans over the arch as it rises to its pointed tip.
    const edge = (dx: number, dz: number) =>
        Array.from({ length: 7 }, (_, i) => {
            const share = i / 6;
            const [wide, over] = [0.21 * (1 - share) ** 0.85 + 0.008, 0.44 * share ** 1.5];
            return [x - over + dx * wide, 0.6 + share, over * 0.35 + dz * wide];
        });
    const corners = [edge(-1, -1), edge(1, -1), edge(1, 1), edge(-1, 1)];
    corners.forEach((near, i) => {
        const far = corners[(i + 1) % 4] ?? near;
        put(band(near, far), i % 2 ? THATCH : '#8f8369', [0, 0, 0]);
    });
    addBeam(put, BAMBOO, [x + 0.2, 0.6, 0.22], [x - 0.42, 1.66, 0.2], 0.014);
    // Torches and stakes on the Tiki Room's side
    for (const dx of [-0.62, -0.7]) {
        addBeam(put, WOOD, [dx, 0, 0], [dx, 0.6, 0], 0.03);
        put(new ConeGeometry(0.035, 0.1, 5), '#e8862c', [dx, 0.68, 0.02]);
    }
}

// A wooden bridge over the moat of the hub, with rope sides and painted shields.
export function entranceBridge(put: Put): void {
    put(new BoxGeometry(0.7, 0.05, 0.8), '#7a634a', [0, 0.03, 0]);
    for (let i = 0; i < 7; i++) {
        put(new BoxGeometry(0.012, 0.01, 0.8), WOOD, [(i - 3) * 0.1, 0.06, 0]);
    }
    for (const side of SIDES) {
        for (let i = 0; i < 4; i++) {
            const x = (i / 3 - 0.5) * 0.66;
            put(new CylinderGeometry(0.018, 0.022, 0.24, 6), WOOD, [x, 0.13, side * 0.39]);
            if (i === 3) continue;
            const middle = x + 0.11;
            for (const y of [0.1, 0.19]) {
                put(new BoxGeometry(0.22, 0.012, 0.012), '#b9a67e', [middle, y, side * 0.39]);
            }
            const shield = new CylinderGeometry(0.04, 0.04, 0.015, 7).rotateX(Math.PI / 2);
            put(shield.scale(0.8, 1.3, 1), '#a8472f', [middle, 0.15, side * 0.41]);
        }
    }
}

// The ruined tower of the Temple of the Forbidden Eye, in five shrinking tiers.
export function temple(put: Put): void {
    const tiers = [
        [0.74, 0.3],
        [0.6, 0.27],
        [0.46, 0.24],
        [0.33, 0.2],
        [0.21, 0.16],
    ] as const;
    let y = 0;
    tiers.forEach(([wide, tall], i) => {
        put(new BoxGeometry(wide, tall, wide), i % 2 ? '#7c6f5c' : '#877a66', [0, y + tall / 2, 0]);
        const ledge = i % 2 ? '#5d6240' : '#695e4e';
        put(new BoxGeometry(wide + 0.08, 0.05, wide + 0.08), ledge, [0, y + tall, 0]);
        around(4, (angle) => {
            const out = wide / 2 + 0.005;
            const at = [Math.sin(angle) * out, y + tall * 0.42, Math.cos(angle) * out] as const;
            put(new BoxGeometry(wide * 0.3, tall * 0.62, 0.02), '#3b352c', at, (niche) => {
                niche.rotation.y = angle;
            });
        });
        y += tall;
    });
    put(new SphereGeometry(0.09, 7, 5), '#7c6f5c', [0, y + 0.08, 0]);
    put(new ConeGeometry(0.035, 0.16, 6), '#695e4e', [0, y + 0.22, 0]);
    for (const [x, z] of [
        [0.5, 0.36],
        [-0.48, 0.42],
        [0.46, -0.42],
    ] as const) {
        put(new DodecahedronGeometry(0.13), '#756955', [x, 0.07, z]);
    }
}

export function truck(put: Put): void {
    put(new BoxGeometry(0.2, 0.08, 0.5), '#4a463c', [0, 0.1, 0]);
    put(new BoxGeometry(0.2, 0.16, 0.12), '#b7b29c', [0, 0.2, 0.09]);
    put(new BoxGeometry(0.13, 0.1, 0.13), '#b7b29c', [0, 0.17, 0.21]);
    const canvas = new CylinderGeometry(0.12, 0.12, 0.32, 8, 1, false, 0, Math.PI);
    const cover = canvas.rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
    put(cover, '#8e8771', [0, 0.23, -0.13]);
    put(new BoxGeometry(0.24, 0.1, 0.32), '#8e8771', [0, 0.18, -0.13]);
    for (const side of SIDES) {
        for (const z of [-0.17, 0.2]) {
            const wheel = new CylinderGeometry(0.055, 0.055, 0.03, 9).rotateZ(Math.PI / 2);
            put(wheel, '#26241f', [side * 0.1, 0.055, z]);
        }
        put(new CylinderGeometry(0.03, 0.03, 0.08, 7), '#b03a2e', [side * 0.2, 0.04, -0.3]);
    }
}

export function powerhouse(put: Put): void {
    put(new BoxGeometry(0.26, 0.24, 0.24), '#6e5a45', [0, 0.12, 0], undefined, WALL.planks);
    put(wedge(0.34, 0.1, 0.3), '#8d8579', [0, 0.24, 0]);
    put(new CylinderGeometry(0.03, 0.035, 0.6, 7), '#7a4a34', [0.07, 0.52, -0.04]);
    put(new ConeGeometry(0.05, 0.05, 7), '#5d5048', [0.07, 0.84, -0.04]);
}

// The timber bridge of Indiana Jones Adventure's queue, along x from the temple to the truck.
export function queueBridge(put: Put): void {
    const { from, to, rise, ramp, width } = QUEUE_BRIDGE;
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const level = long * (1 - 2 * ramp);
    put(new BoxGeometry(level, 0.04, width), '#7a634a', [0, rise - 0.02, 0]);
    addRailing(put, '#a88a58', [0, rise, width / 2 - 0.01], level);
    addRailing(put, '#a88a58', [0, rise, 0.01 - width / 2], level);
    for (let i = 0; i <= 3; i++) {
        const x = (i / 3 - 0.5) * level;
        for (const side of SIDES) {
            const at = [x, rise / 2 + 0.06, (side * width) / 2] as const;
            put(new CylinderGeometry(0.02, 0.024, rise + 0.16, 5), BAMBOO, at);
        }
        if (i === 3) continue;
        const next = x + level / 3;
        addBeam(put, WOOD, [x, 0.04, 0], [next, rise - 0.05, 0], 0.014);
    }
    const run = long * ramp;
    for (const side of SIDES) {
        const slope = Math.hypot(run, rise);
        const lean = (piece: { rotation: { z: number } }) => {
            piece.rotation.z = -side * Math.atan2(rise, run);
        };
        const x = side * (level + run) * 0.5;
        put(new BoxGeometry(slope, 0.04, width), '#7a634a', [x, rise / 2 - 0.02, 0], lean);
        for (const edge of SIDES) {
            const at = [x, rise / 2 + 0.11, edge * (width / 2 - 0.01)] as const;
            put(new BoxGeometry(slope, 0.016, 0.016), '#a88a58', at, lean);
        }
    }
}

// A white dome on the Bazaar's roof, and the arched way in below it.
export function bazaarDome(put: Put, size: number): void {
    const dome = new SphereGeometry(size, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    put(new CylinderGeometry(size, size, 0.08, 9), '#d8bf94', [0, 0.04, 0]);
    put(dome.scale(1, 1.1, 1), '#efe4cc', [0, 0.08, 0]);
    put(new ConeGeometry(0.018, 0.12, 5), '#a9784e', [0, 0.12 + size * 1.1, 0]);
}

export function bazaarGate(put: Put): void {
    put(new BoxGeometry(0.62, 0.86, 0.16), '#e2cda6', [0, 0.43, 0]);
    put(new BoxGeometry(0.7, 0.05, 0.22), '#a9784e', [0, 0.87, 0]);
    put(new BoxGeometry(0.26, 0.36, 0.02), '#3d3028', [0, 0.18, 0.085]);
    const arch = new CylinderGeometry(0.13, 0.13, 0.02, 10, 1, false, 0, Math.PI);
    put(arch.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#3d3028', [0, 0.36, 0.085]);
    put(new BoxGeometry(0.4, 0.08, 0.02), '#5d3f2a', [0, 0.62, 0.09]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.1, 0.14, 0.16), '#e2cda6', [side * 0.25, 0.95, 0]);
    }
}
