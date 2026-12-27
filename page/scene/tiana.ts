import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addTunnel } from './railroad-tunnel';
import { addBoulder, addButte, addCaveMouth, rockStack, type RockPaint } from './rock-shapes';
import { band, wedge } from './shapes';
import { addTimber } from './timber';

// The mountain's middle, with its drop facing the river to the north-north-east.
export const TIANA = { x: -32.05, z: -32.75, turn: 2.6 } as const;
// The pool at the foot of the drop, out from the middle of the mountain.
const POOL = { out: 1.95, wide: 1.15, deep: 0.72 } as const;

const EARTH: RockPaint = { side: '#cd9063', ledge: '#98a04f', shade: '#9a6847' };
const PALE: RockPaint = { side: '#a9a491', ledge: '#bdb7a4', shade: '#827c6c' };
const VINES = ['#729443', '#688a3e', '#82a34c', '#93a94f'] as const;
const [WATER, FOAM, WOOD] = ['#5f8f8c', '#e6edee', '#5a3e2a'];

// A pillow of clipped vines, lumpy on top and hanging down over its edge.
function addPillow(
    put: Put,
    [x, y, z]: readonly [number, number, number],
    [wide, high, deep]: readonly [number, number, number],
    shade = 0,
): void {
    const seed = x * 5 + z * 7 + y;
    const paint = {
        side: VINES[shade % VINES.length] ?? VINES[0],
        ledge: VINES[(shade + 2) % VINES.length] ?? VINES[0],
        shade: '#4c6630',
    };
    const layers = [
        { y: 0, radius: 0.86 },
        { y: 0.22, radius: 1 },
        { y: 0.62, radius: 0.94 },
        { y: 0.88, radius: 0.66 },
        { y: 1, radius: 0.3 },
    ];
    const pillow = rockStack(layers, { sides: 9, seed, rough: 0.22, paint });
    put(pillow.scale(wide / 2, high, deep / 2), 'painted', [x, y, z]);
}

function addEarth(
    put: Put,
    [x, z]: readonly [number, number],
    [wide, deep]: readonly [number, number],
    [from, to]: readonly [number, number],
): void {
    const height = to - from;
    const layers = [
        { y: from, radius: 1.08 },
        { y: from + height * 0.5, radius: 0.92 },
        { y: to, radius: 0.86 },
    ];
    const wall = rockStack(layers, { sides: 12, seed: x * 3 + z, rough: 0.22, paint: EARTH });
    put(wall.scale(wide / 2, 1, deep / 2), 'painted', [x, 0, z]);
}

// The salt dome: a cap of vines that hangs out over its own neck, with the cave below it.
function addDome(put: Put): void {
    addEarth(put, [0, -0.1], [2.5, 1.9], [0, 1.45]);
    addEarth(put, [0, -0.2], [1.7, 1.36], [1.35, 2.6]);
    // Vines round the shoulders, open in front for the cave
    around(9, (angle, i) => {
        if (Math.cos(angle) > 0.75) return;
        const [x, z] = [Math.sin(angle) * 0.98, Math.cos(angle) * 0.8 - 0.15];
        addPillow(put, [x, 1.2 + (i % 3) * 0.14, z], [0.95, 0.52, 0.8], i);
    });
    for (const [x, y, z, wide, high] of [
        [-0.56, 2.08, 0, 1.15, 0.62],
        [0.56, 2.04, 0.02, 1.15, 0.62],
        [0, 2.2, -0.55, 1.5, 0.6],
        [0, 2.3, 0.26, 1.15, 0.5],
        [-0.3, 2.42, -0.2, 1.2, 0.68],
        [0.36, 2.4, -0.14, 1.1, 0.62],
        [0.02, 2.6, -0.24, 1.05, 0.66],
    ] as const) {
        addPillow(put, [x, y, z], [wide, high, wide * 0.9], Math.round(x * 9) & 3);
    }
    // Flowers on the vines
    around(16, (angle, i) => {
        const reach = 0.62 + (i % 3) * 0.13;
        const at = [
            Math.sin(angle) * reach,
            2.52 + (i % 4) * 0.09,
            Math.cos(angle) * reach * 0.8 - 0.18,
        ];
        const flower = new IcosahedronGeometry(0.035, 0);
        put(flower, i % 2 ? '#d9b9c8' : '#ece6da', [at[0] ?? 0, at[1] ?? 0, at[2] ?? 0]);
    });
    const cave = new CylinderGeometry(0.3, 0.3, 0.2, 12, 1, false, 0, Math.PI);
    put(cave.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#120d0a', [0, 1.84, 0.5], (mouth) => {
        mouth.scale.y = 1.4;
    });
    put(new BoxGeometry(0.6, 0.12, 0.2), '#120d0a', [0, 1.8, 0.5]);
    for (const [x, y, size] of [
        [-0.42, 1.72, 0.16],
        [-0.4, 1.98, 0.13],
        [0.42, 1.72, 0.17],
        [0.4, 2, 0.12],
        [-0.22, 2.22, 0.13],
        [0.2, 2.24, 0.14],
    ] as const) {
        const rock = rockStack(
            [
                { y: 0, radius: size },
                { y: size, radius: size * 1.05 },
                { y: size * 1.7, radius: size * 0.5 },
            ],
            { sides: 6, seed: x * 9 + y, rough: 0.3, paint: PALE },
        );
        put(rock, 'painted', [x, y - 0.08, 0.6]);
    }
}

// One straight trough from the cave to the pool.
function addChute(put: Put): void {
    const [top, foot] = [
        [0, 1.8, 0.56],
        [0, 0.1, POOL.out - 0.3],
    ] as const;
    const slab = (x: number, up: number, width: number, thick: number, colour: string) => {
        const from = [x, top[1] + up, top[2]] as const;
        addTimber(put, colour, from, [x, foot[1] + up, foot[2]], width, thick);
    };
    slab(0, 0, 0.32, 0.1, WOOD);
    slab(0, 0.11, 0.25, 0.03, FOAM);
    for (const side of [-0.16, 0.16]) slab(side, 0.09, 0.035, 0.16, WOOD);
    // The earth under it
    const under = (x: number) => [
        [x, top[1] - 0.04, top[2]],
        [x, foot[1] - 0.04, foot[2]],
    ];
    const ground = (x: number) => [
        [x, 0, top[2]],
        [x, 0, foot[2]],
    ];
    put(band(ground(-0.2), under(-0.2)), EARTH.side, [0, 0, 0]);
    put(band(under(0.2), ground(0.2)), EARTH.side, [0, 0, 0]);
    for (const [x, z, size] of [
        [-0.3, 0, 0.12],
        [0.27, -0.08, 0.12],
        [-0.42, 0.12, 0.1],
    ] as const) {
        const spray = new IcosahedronGeometry(size, 0).scale(1, 0.6, 1);
        put(spray, FOAM, [x, 0.09, POOL.out - 0.28 + z]);
    }
}

function addPool(put: Put): void {
    const disc = (grown: number, colour: string, y: number) => {
        const shape = new CylinderGeometry(0.5, 0.5, 0.03, 16);
        put(shape.scale(POOL.wide + grown, 1, POOL.deep + grown), colour, [0, y, POOL.out]);
    };
    disc(0.12, '#8f8876', 0.03);
    disc(0, WATER, 0.04);
    around(13, (angle, i) => {
        // The drop comes in at the back.
        if (Math.cos(angle) < -0.75) return;
        // The logs leave on this side
        if (Math.sin(angle) > 0.7 && Math.cos(angle) < 0.35) return;
        const x = Math.sin(angle) * (POOL.wide / 2 + 0.05);
        const z = POOL.out + Math.cos(angle) * (POOL.deep / 2 + 0.03);
        addBoulder(put, [x, z], 0.07 + (i % 3) * 0.02, PALE);
    });
}

// The rock beside the pool that the logs float away into.
function addWayOut(pieces: Pieces): void {
    const { x, z, turn } = TIANA;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const at = (side: number, out: number, facing: number) =>
        pieces.group(x + side * cos + out * sin, z - side * sin + out * cos, 1, {
            turn: turn + facing,
        });
    addButte(at(1, 1.6, 0), [0, 0], [0.75, 0.7], [0, 0.5], EARTH);
    addCaveMouth(at(0.66, 1.78, -1.3), [0.26, 0.26], PALE);
}

const SHELVES = [
    // Out from the drop on both sides, stepping down
    [-0.62, 1.05, 0.95, 0.85, 0.34, 0.62],
    [0.62, 1, 0.95, 0.9, 0.34, 0.6],
    [-0.75, 0.55, 1.3, 0.8, 0.3, 0.5],
    [0.72, 0.5, 1.3, 0.72, 0.28, 0.48],
    [-1.2, 1.35, 0.25, 1, 0.42, 1.1],
    [1.18, 1.3, 0.15, 1, 0.4, 1.1],
    [-1.75, 0.95, 0.1, 0.9, 0.36, 1.1],
    [1.75, 0.92, -0.05, 0.9, 0.36, 1.1],
    [0, 1.2, -1.05, 1.9, 0.44, 0.9],
    [-1.35, 0.55, 0.95, 0.7, 0.3, 0.6],
] as const;

function addShelves(put: Put): void {
    SHELVES.forEach(([x, y, z, wide, high, deep], i) => {
        addEarth(put, [x, z - 0.04], [wide * 0.8, deep * 0.8], [0, y + high * 0.4]);
        addPillow(put, [x, y, z], [wide, high, deep], i);
    });
    for (const [x, z, size, y] of [
        [-0.32, 1.35, 0.13, 0.25],
        [-0.35, 1.1, 0.13, 0.6],
        [-0.36, 0.85, 0.13, 1],
        [0.34, 1.4, 0.11, 0.2],
        [-0.95, 1.5, 0.14, 0],
        [0.98, 1.45, 0.13, 0],
    ] as const) {
        addBoulder(put, [x, z], size, PALE, y);
    }
}

export const TOWER = { x: -34.3, z: -33.8, turn: 2.9 } as const;

// The water tower of Tiana's Foods, in its tiara.
function addTower(put: Put): void {
    const [stand, tank] = [0.8, '#4f3f39'];
    const legs = [-0.2, 0.2] as const;
    for (const x of legs) {
        for (const z of legs) {
            addTimber(put, '#3a2c26', [x * 1.25, 0, z * 1.25], [x, stand, z], 0.05);
        }
        for (const [low, high] of [
            [0.08, 0.5],
            [0.5, 0.92],
        ] as const) {
            addTimber(put, '#3a2c26', [-0.24, low, x * 1.2], [0.22, high, x * 1.1], 0.024);
            addTimber(put, '#3a2c26', [0.24, low, x * 1.2], [-0.22, high, x * 1.1], 0.024);
            addTimber(put, '#3a2c26', [x * 1.2, low, -0.24], [x * 1.1, high, 0.22], 0.024);
        }
    }
    put(new CylinderGeometry(0.36, 0.33, 0.05, 12), '#3a2c26', [0, stand + 0.02, 0]);
    put(new CylinderGeometry(0.29, 0.29, 0.62, 14), tank, [0, stand + 0.35, 0]);
    for (const y of [0.12, 0.35, 0.58]) {
        put(new CylinderGeometry(0.297, 0.297, 0.018, 14), '#2f2521', [0, stand + y, 0]);
    }
    put(new CylinderGeometry(0.33, 0.33, 0.04, 14), '#3a2c26', [0, stand + 0.68, 0]);
    put(new BoxGeometry(0.34, 0.2, 0.03), '#efe9da', [0, stand + 0.38, 0.283]);
    put(new BoxGeometry(0.26, 0.05, 0.03), '#4a3a34', [0, stand + 0.4, 0.29]);
    const crown = stand + 0.7;
    const tiara = '#d9dce0';
    put(new CylinderGeometry(0.21, 0.19, 0.035, 14, 1, true), tiara, [0, crown + 0.02, 0]);
    around(9, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        const tall = 0.17 + 0.17 * Math.max(0, z);
        addTimber(put, tiara, [x * 0.2, crown, z * 0.2], [x * 0.25, crown + tall, z * 0.25], 0.016);
        const next = angle + Math.PI / 9;
        const low = [Math.sin(next) * 0.2, crown + 0.03, Math.cos(next) * 0.2] as const;
        addTimber(put, tiara, low, [x * 0.24, crown + tall * 0.75, z * 0.24], 0.011);
        if (i === 0) put(new SphereGeometry(0.03, 6, 4), '#f4f6f8', [0, crown + tall + 0.02, 0.25]);
    });
}

export const BARN = { x: -29.95, z: -33.95, turn: 2.75 } as const;

function addBarn(put: Put): void {
    const [wall, teal] = ['#4e3426', '#3f7568'];
    put(new BoxGeometry(0.62, 0.42, 0.56), wall, [0, 0.21, 0], undefined, WALL.planks);
    put(wedge(0.82, 0.62, 0.68), '#6d5a4c', [0, 0.4, 0]);
    put(wedge(0.68, 0.52, 0.02), wall, [0, 0.42, 0.345], undefined, WALL.planks);
    const z = 0.29;
    addTimber(put, teal, [-0.17, 0.04, z], [0.17, 0.32, z], 0.026);
    addTimber(put, teal, [0.17, 0.04, z], [-0.17, 0.32, z], 0.026);
    for (const x of [-0.19, 0.19]) addTimber(put, teal, [x, 0, z], [x, 0.36, z], 0.028);
    put(new BoxGeometry(0.56, 0.1, 0.02), '#5a3a6e', [0, 0.44, 0.37]);
    put(new BoxGeometry(0.44, 0.03, 0.02), '#e8ddc0', [0, 0.44, 0.376]);
    addPillow(put, [-0.3, 0.5, -0.1], [0.4, 0.26, 0.6], 2);
}

const CYPRESSES = [
    [-29.15, -34.62, 1.15],
    [-32.25, -34.86, 1.3],
    [-33.05, -34.82, 1.15],
] as const;

// A bayou tree, with a flat head hung with moss.
function addCypress(put: Put, tall: number): void {
    put(new CylinderGeometry(0.035, 0.075, tall, 6), '#3e2e24', [0, tall / 2, 0]);
    for (const [x, z, share] of [
        [0, 0, 1],
        [0.2, 0.08, 0.86],
        [-0.2, -0.05, 0.78],
        [-0.02, 0.2, 0.7],
    ] as const) {
        const head = new IcosahedronGeometry(0.21, 0).scale(1.25, 0.4, 1.25);
        put(head, share > 0.8 ? '#6a7d42' : '#5c6f3a', [x, tall * share, z]);
        const moss = new ConeGeometry(0.1, 0.3, 5).rotateX(Math.PI);
        put(moss, '#8a9668', [x * 1.35, tall * share - 0.17, z * 1.35]);
    }
}

export const SIGN = { x: -34.62, z: -35.58, turn: 2.7 } as const;

function addSign(put: Put): void {
    put(new CylinderGeometry(0.19, 0.19, 0.05, 12).rotateX(Math.PI / 2), '#b07a2a', [0, 0.22, 0]);
    put(new BoxGeometry(0.26, 0.055, 0.02), '#f0c030', [0, 0.27, 0.03]);
    put(new BoxGeometry(0.3, 0.055, 0.02), '#f0c030', [0, 0.17, 0.03]);
    for (const x of [-0.17, 0.17]) put(new IcosahedronGeometry(0.08, 0), '#8a5a3c', [x, 0.08, 0]);
    put(new IcosahedronGeometry(0.05, 0).scale(1, 1.4, 1), '#eef0ee', [0, 0.45, 0]);
}

export function addTiana(pieces: Pieces): void {
    const at = ({ x, z, turn }: { x: number; z: number; turn: number }) =>
        pieces.group(x, z, 1, { turn });
    const hill = at(TIANA);
    addDome(hill);
    addShelves(hill);
    addChute(hill);
    addPool(hill);
    addWayOut(pieces);
    // It stands on the shoulder of the hill
    addTower(pieces.group(TOWER.x, TOWER.z, 1, { turn: TOWER.turn, base: 0.45 }));
    addBarn(at(BARN));
    addSign(at(SIGN));
    addTunnel(pieces, EARTH);
    CYPRESSES.forEach(([x, z, tall]) => addCypress(pieces.group(x, z), tall));
}

export function tianaFootprints(): readonly Flat[] {
    const square = (at: Parameters<typeof placed>[0], half: number) =>
        placed(at, [
            [-half, -half],
            [half, -half],
            [half, half],
            [-half, half],
        ]);
    const { x, z, turn } = TIANA;
    const out = [x + Math.sin(turn) * POOL.out, z + Math.cos(turn) * POOL.out] as const;
    return [
        circle(x, z, 1.3),
        circle(...out, 0.6),
        square(TOWER, 0.27),
        square(BARN, 0.36),
        circle(SIGN.x, SIGN.z, 0.24),
        ...CYPRESSES.map(([cx, cz]) => circle(cx, cz, 0.1)),
    ];
}
