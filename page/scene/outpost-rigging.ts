import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, TorusGeometry } from 'three';

import { WALL } from './architecture';
import { DRUMS } from './black-spire-outpost';
import { DOCK } from './docking-bay';
import { TOWER } from './falcon-berth';
import type { Pieces, Put } from './pieces';
import { addTimber, type Line } from './timber';
import { GATE } from './village-gate';

type Point = readonly [x: number, y: number, z: number];

const [CABLE, IRON, RED, FLAME] = ['#2e2a28', '#5a5650', '#ff3a28', '#ffc46a'];
const MAST = 0.5;

const drumAt = (i: number) => DRUMS[i] ?? { at: [0, 0] as const, radius: 0, tall: 0, dome: 0 };
const crownOf = (i: number): Point => {
    const { at, tall, dome } = drumAt(i);
    return [at[0], tall + dome + 0.12, at[1]];
};
const mastTop = (i: number): Point => {
    const [x, y, z] = crownOf(i);
    return [x, y + MAST * 0.86, z];
};
// A spot on a drum's rim, on the side that looks along an angle.
const rimOf = (i: number, angle: number): Point => {
    const { at, radius, tall } = drumAt(i);
    return [at[0] + Math.sin(angle) * radius, tall + 0.03, at[1] + Math.cos(angle) * radius];
};
const towerTop = (): Point => [TOWER.x + 0.1, 2.68, TOWER.z];
const dockRim = (angle: number): Point => [
    DOCK.x + Math.sin(angle) * DOCK.radius,
    DOCK.tall + 0.16,
    DOCK.z + Math.cos(angle) * DOCK.radius,
];

// Which masts and rims are strung together, and how far each line sags.
const cables = (): readonly (readonly [from: Point, to: Point, sag: number])[] => [
    [mastTop(0), rimOf(1, 2.4), 0.12],
    [mastTop(0), rimOf(2, -1.8), 0.14],
    [mastTop(0), dockRim(2.9), 0.1],
    [mastTop(1), rimOf(0, -1.1), 0.12],
    [mastTop(1), dockRim(-1.4), 0.16],
    [mastTop(1), rimOf(3, 2.2), 0.2],
    [mastTop(3), rimOf(1, -0.8), 0.2],
    [mastTop(3), rimOf(4, 3), 0.14],
    [mastTop(4), rimOf(3, 0.3), 0.1],
    [mastTop(5), rimOf(6, -2.4), 0.12],
    [mastTop(5), rimOf(3, 1.2), 0.24],
    [mastTop(6), dockRim(0.7), 0.1],
    [mastTop(6), rimOf(5, 0.8), 0.12],
    [towerTop(), rimOf(1, -2.2), 0.3],
    [towerTop(), rimOf(0, -1.6), 0.3],
];

const hanging = ([x0, y0, z0]: Point, [x1, y1, z1]: Point, sag: number): Line =>
    Array.from({ length: 6 }, (_, i) => {
        const share = i / 5;
        const mix = (a: number, b: number) => a + (b - a) * share;
        return [mix(x0, x1), mix(y0, y1) - 4 * sag * share * (1 - share), mix(z0, z1)] as const;
    });

function addCables(put: Put): void {
    for (const [from, to, sag] of cables()) {
        const line = hanging(from, to, sag);
        line.slice(1).forEach((next, i) => {
            const last = line[i];
            if (last) addTimber(put, CABLE, last, next, 0.009);
        });
    }
}

// Thin rods with crossbars, and on a few of them a red lamp.
function addMasts(put: Put): void {
    DRUMS.forEach((_, i) => {
        const [x, y, z] = crownOf(i);
        put(new CylinderGeometry(0.007, 0.014, MAST, 4), IRON, [x, y + MAST / 2 - 0.03, z]);
        for (const [share, wide] of [
            [0.42, 0.16],
            [0.62, 0.1],
            [0.78, 0.13],
        ] as const)
            put(new BoxGeometry(wide, 0.014, 0.02), IRON, [x, y + MAST * share, z], (bar) => {
                bar.rotation.y = i + share * 4;
            });
        if (i % 2 === 0)
            put(
                new BoxGeometry(0.035, 0.045, 0.035),
                RED,
                [x, y + MAST - 0.02, z],
                undefined,
                WALL.neon,
            );
    });
}

// A line of amber under the eaves of the two widest domes.
function addEaves(put: Put): void {
    for (const i of [0, 3]) {
        const { at, radius, tall } = drumAt(i);
        const ring = new TorusGeometry(radius * 0.972, 0.014, 4, 32).rotateX(Math.PI / 2);
        put(ring, '#d98a34', [at[0], tall - 0.026, at[1]], undefined, WALL.neon);
    }
}

// Pierced globes and long lanterns, hung inside the gate.
function addGateLanterns(pieces: Pieces): void {
    const put = pieces.group(GATE.x, GATE.z, 1, { turn: GATE.turn });
    for (const [x, z, low, tall] of [
        [0, 0, 0.36, 0.13],
        [-0.13, -0.14, 0.42, 0.09],
        [0.13, 0.14, 0.42, 0.09],
    ] as const) {
        const lantern = new CylinderGeometry(0.03, 0.03, tall, 7);
        put(lantern, FLAME, [x, low + tall / 2, z], undefined, WALL.neon);
        put(new BoxGeometry(0.008, 0.7 - low - tall, 0.008), CABLE, [
            x,
            (0.7 + low + tall) / 2 - 0.005,
            z,
        ]);
    }
}

// Lanterns hung at different heights under the bazaar's lattice.
export function addBazaarLanterns(put: Put, spots: readonly (readonly [number, number])[]): void {
    const under = 0.7;
    spots.forEach(([x, z], i) => {
        const drop = 0.07 + (i % 3) * 0.05;
        const size = 0.034 + (i % 2) * 0.012;
        put(new BoxGeometry(0.008, drop + 0.02, 0.008), CABLE, [x, under - drop / 2, z]);
        const globe = new IcosahedronGeometry(size, 0);
        put(globe, FLAME, [x, under - drop - size * 0.8, z], undefined, WALL.neon);
    });
}

export function addOutpostRigging(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addMasts(put);
    addCables(put);
    addEaves(put);
    addGateLanterns(pieces);
}
