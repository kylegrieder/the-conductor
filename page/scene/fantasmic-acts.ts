import {
    BoxGeometry,
    CatmullRomCurve3,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    TubeGeometry,
    Vector3,
} from 'three';

import type { Decor } from './decor/kit';
import { STAGE, ROOF } from './fantasmic-scenes';
import { person, type Look } from './parade-figures';
import type { Point } from './timber';

// An act is built round its own middle, facing the audience, or facing ahead if it floats.
type Draw = (decor: Decor) => void;
export interface Act {
    readonly name: string;
    readonly from: number;
    readonly to: number;
    readonly draw: Draw;
    readonly at?: Point;
    // The height that it is lifted by, or the height that it grows to as a share of its own.
    readonly lift?: (seconds: number) => number;
    readonly grow?: (seconds: number) => number;
    // Rides on this ship, or drifts along the river by itself this far behind the first raft.
    readonly aboard?: 'Columbia' | 'Mark Twain';
    readonly raft?: number;
}

const [BLACK, WHITE, RED, GOLD, GREEN] = ['#17171a', '#f4f2ee', '#c0202a', '#d4a73c', '#2f8a3a'];
const BIG = 1.3;
const rising = (from: number, over: number) => (seconds: number) =>
    Math.min(Math.max((seconds - from) / over, 0), 1);

function mouse(decor: Decor, at: Point, look: Omit<Look, 'ears' | 'hair'>): void {
    const { size = BIG } = look;
    person(decor.put, at, { ...look, hair: BLACK, ears: BLACK, size });
}
const sorcerer: Draw = (decor) =>
    mouse(decor, [0, 0, 0], {
        coat: '#d01818',
        gown: '#d01818',
        hat: { colour: '#2338c8', tall: 0.1, pointed: true },
    });
const conductor: Draw = (decor) => {
    mouse(decor, [0, 0, 0], { coat: BLACK, legs: RED });
    decor.put(new BoxGeometry(0.022, 0.07, 0.006), WHITE, [0, 0.17, 0.042]);
};

// The plinth between its steps, with the crates and stone walls of the wharf below.
const set: Draw = ({ put }) => {
    put(new BoxGeometry(0.34, 0.13, 0.26), '#8c8068', [0, 0.095, 0]);
    for (const side of [-1, 1])
        for (let i = 0; i < 3; i++)
            put(new BoxGeometry(0.1, 0.1 - i * 0.032, 0.22), '#9c8f76', [
                side * (0.22 + i * 0.1),
                0.08 - i * 0.016,
                0,
            ]);
    for (const [x, z, size, colour] of [
        [-0.5, 0.2, 0.13, '#7a6248'],
        [-0.36, 0.27, 0.1, '#8d7452'],
        [0.42, 0.18, 0.12, '#6e5a44'],
        [0.3, 0.29, 0.09, '#8d7452'],
        [-0.22, 0.36, 0.1, '#7a6248'],
    ] as const)
        put(new BoxGeometry(size * 1.2, size, size), colour, [x, 0.03 + size / 2, z]);
};

// Lattice masts with rows of lamps, which rise out of the ground on either side.
const tower: Draw = ({ put, bulb }) => {
    for (const x of [-0.05, 0.05]) put(new BoxGeometry(0.018, 1.2, 0.018), BLACK, [x, 0.6, 0]);
    for (let i = 0; i < 5; i++) {
        put(new BoxGeometry(0.15, 0.035, 0.05), BLACK, [0, 0.5 + i * 0.16, 0]);
        for (const x of [-0.05, 0.05]) bulb([x, 0.5 + i * 0.16, 0.04], '#dcecff', 1.1);
    }
};

const flower: Draw = ({ put, bulb }) => {
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const at: Point = [Math.sin(angle) * 0.24, 0.4 + Math.cos(angle) * 0.24, 0];
        const petal = new SphereGeometry(0.13, 8, 6).scale(0.72, 1.15, 0.25);
        put(petal, i % 2 ? '#ff5fc0' : '#ff8a3a', at, (piece) => {
            piece.rotation.z = -angle;
        });
        bulb([at[0], at[1], 0.05], i % 2 ? '#ff3fb0' : '#ff7020', 1.6);
    }
    put(new IcosahedronGeometry(0.1, 1), '#ffd84a', [0, 0.4, 0.04]);
    bulb([0, 0.4, 0.12], '#ffe060', 2);
};

// A great snake with lamps for eyes, wound along the whole of the stage.
const snake: Draw = ({ put, bulb }) => {
    const curve = new CatmullRomCurve3(
        [
            [-0.72, 0.07, -0.16],
            [-0.5, 0.2, 0.04],
            [-0.26, 0.09, 0.1],
            [-0.02, 0.3, -0.06],
            [0.22, 0.12, 0.08],
            [0.42, 0.36, 0],
            [0.5, 0.58, 0.14],
        ].map(([x = 0, y = 0, z = 0]) => new Vector3(x, y, z)),
    );
    put(new TubeGeometry(curve, 40, 0.055, 7), '#6a8a3a', [0, 0, 0]);
    put(new SphereGeometry(0.09, 9, 7).scale(1, 0.75, 1.35), '#7a9a44', [0.5, 0.6, 0.2]);
    for (const side of [-1, 1]) bulb([0.5 + side * 0.05, 0.65, 0.29], '#ffe23a', 1.6);
    for (let i = 0; i <= 30; i++) {
        const { x, y, z } = curve.getPointAt(i / 30);
        bulb([x, y + 0.04, z + 0.05], ['#39ff5a', '#ff2fa8', '#2fd8ff'][i % 3] ?? WHITE, 0.8);
    }
};

const dancers: Draw = ({ put }) => {
    person(put, [-0.07, 0, 0], { coat: '#e8f0ff', legs: '#e8f0ff', hair: BLACK, size: BIG });
    person(put, [0.07, 0, 0], { coat: '#bfe6ff', gown: '#bfe6ff', hair: BLACK, size: BIG });
};
const queen: Draw = ({ put }) => {
    person(put, [0, 0, 0], {
        coat: '#4a2a8a',
        gown: '#3a2070',
        hair: BLACK,
        hat: { colour: GOLD, tall: 0.03 },
        size: BIG,
    });
    put(new ConeGeometry(0.1, 0.24, 7, 1, true), RED, [0, 0.12, -0.03]);
};

// She stands on a lift as tall as four storeys, with her cloak hanging down all of it.
const TOWER = 1.15;
const cloak: Draw = ({ put, bulb }) => {
    put(new CylinderGeometry(0.05, 0.13, TOWER, 8), '#1c1030', [0, TOWER / 2, 0]);
    for (let i = 0; i < 14; i++) {
        const y = 0.08 + (i / 14) * TOWER;
        bulb([0.09 * Math.sin(i * 2.1), y, 0.08], i % 2 ? '#30e060' : '#8030ff', 0.7);
    }
};
const fairy: Draw = ({ put, bulb }) => {
    person(put, [0, 0, 0], {
        coat: '#4a2090',
        gown: BLACK,
        skin: '#a8d08a',
        hair: BLACK,
        size: 1.5,
    });
    for (const side of [-1, 1]) {
        put(new ConeGeometry(0.014, 0.1, 5), BLACK, [side * 0.03, 0.35, -0.01], (horn) => {
            horn.rotation.z = -side * 0.35;
        });
        put(
            new ConeGeometry(0.07, 0.24, 4).scale(1, 1, 0.3),
            '#7a30d0',
            [side * 0.09, 0.17, -0.02],
            (sleeve) => {
                sleeve.rotation.z = side * 0.6;
            },
        );
    }
    bulb([0.13, 0.3, 0.05], '#50ff70', 2.2);
};

const platform = ({ put }: Decor): void => {
    put(new BoxGeometry(0.36, 0.05, 0.62), BLACK, [0, 0.03, 0]);
};
const STRIPES = ['#39ff5a', '#ff2fa8', '#2fd8ff', '#b040ff'] as const;
// Figures painted to glow under black light, with torches at the corners.
const neonRaft: Draw = (decor) => {
    platform(decor);
    const { put, bulb } = decor;
    for (let i = 0; i < 6; i++) {
        const at: Point = [(i % 2) * 0.16 - 0.08, 0.055, Math.floor(i / 2) * 0.17 - 0.17];
        person(put, at, { coat: '#2a1a3a', legs: '#2a1a3a', skin: '#5a3a6a', size: 1.1 });
        const colour = STRIPES[i % 4] ?? WHITE;
        for (const y of [0.05, 0.11, 0.16, 0.22]) bulb([at[0], at[1] + y, at[2]], colour, 0.9);
    }
    for (const x of [-0.15, 0.15])
        for (const z of [-0.28, 0.28]) {
            put(new CylinderGeometry(0.008, 0.008, 0.24, 4), '#5a4030', [x, 0.17, z]);
            bulb([x, 0.31, z], '#ff9a30', 1.6);
        }
};

// A couple among candles, under an outline of coloured lights.
const couple =
    (gown: string, hair: string, partner: string, lights: readonly string[]): Draw =>
    (decor) => {
        platform(decor);
        const { put, bulb } = decor;
        person(put, [0, 0.055, 0.06], { coat: gown, gown, hair, size: BIG });
        person(put, [0, 0.055, -0.08], { coat: partner, hair: '#4a3020', size: BIG });
        for (const x of [-0.15, 0.15])
            for (const z of [-0.26, 0, 0.26]) {
                put(new CylinderGeometry(0.006, 0.01, 0.2, 5), GOLD, [x, 0.15, z]);
                bulb([x, 0.27, z], '#ffc877', 1.1);
            }
        for (let i = 0; i <= 26; i++) {
            const angle = (i / 26) * Math.PI;
            const at: Point = [0, 0.08 + Math.sin(angle) * 0.46, Math.cos(angle) * 0.29];
            bulb(at, lights[i % lights.length] ?? WHITE, 0.9);
        }
    };

const pirates: Draw = ({ put, bulb }) => {
    const crew: readonly (readonly [Point, Look])[] = [
        [[0.02, 0.55, -1.2], { coat: RED, legs: WHITE, hair: BLACK, hat: { colour: '#7a1420' } }],
        [[-0.12, 0.55, -1.1], { coat: '#3f6fb0', hat: { colour: RED } }],
        [[0.1, 0.46, -0.4], { coat: WHITE, hat: { colour: RED } }],
        [[-0.1, 0.46, 0.2], { coat: '#7a4a2a', hat: { colour: BLACK } }],
        [[0.12, 0.46, 0.5], { coat: '#3a5a7a', hat: { colour: RED } }],
        [[-0.12, 0.46, -0.6], { coat: '#9fc4ea', gown: '#9fc4ea', hair: '#8a5a30' }],
        [[0.2, 1.62, 0], { coat: GREEN, legs: GREEN, hair: '#a8602a', hat: { colour: GREEN } }],
    ];
    for (const [at, look] of crew) person(put, at, { ...look, size: 1.15 });
    put(new BoxGeometry(0.02, 0.2, 0.3), BLACK, [0, 2.95, -0.2]);
    put(new BoxGeometry(0.46, 0.22, 0.012), BLACK, [0, 0.72, -1.52]);
    put(new SphereGeometry(0.05, 8, 6).scale(1, 1, 0.3), WHITE, [0, 0.74, -1.53]);
    for (const angle of [-0.7, 0.7])
        put(new BoxGeometry(0.2, 0.018, 0.012), WHITE, [0, 0.7, -1.53], (bone) => {
            bone.rotation.z = angle;
        });
    for (const [z, tall] of [
        [0.72, 2.3],
        [-0.05, 2.7],
        [-0.8, 2],
    ] as const)
        for (const side of [-1, 1])
            for (let i = 0; i <= 12; i++) {
                const up = i / 12;
                bulb([side * 0.3 * (1 - up), 0.48 + up * tall * 0.8, z], '#ffc890', 0.8);
            }
};

const COSTUMES: readonly Look[] = [
    { coat: '#ffd84a', gown: '#ffd84a', hair: '#6a4020' },
    { coat: '#6fb6ff', gown: '#6fb6ff', hair: '#f0d060' },
    { coat: '#ff8ac0', gown: '#ff8ac0', hair: '#b04020' },
    { coat: '#f4f2ee', legs: RED, hair: '#3a2a1e' },
    { coat: '#3aa05a', legs: '#7a5030', hair: '#8a4a20' },
    { coat: '#e06a20', legs: '#3a5ab0', hair: BLACK, ears: BLACK },
];
// Everybody comes back on the riverboat, with Mickey at a wheel on the very top.
const finale: Draw = (decor) => {
    const { put, bulb } = decor;
    for (let i = 0; i < 34; i++) {
        const [side, row] = [i % 2 ? 1 : -1, Math.floor(i / 2)];
        const [deck, z] = [row % 2, -1.05 + row * 0.115];
        const look = COSTUMES[(i * 5 + row) % COSTUMES.length];
        if (look) person(put, [side * 0.39, deck ? 0.5 : 0.14, z], { ...look, size: 1 });
    }
    mouse(decor, [0, 0.91, 0.72], { coat: '#e8e8e8', legs: '#d8d8d8', hat: { colour: WHITE } });
    put(
        new CylinderGeometry(0.07, 0.07, 0.014, 12).rotateX(Math.PI / 2),
        '#3a3a3a',
        [0, 1.05, 0.83],
    );
    for (const [y, half, long] of [
        [0.47, 0.47, 2.2],
        [0.83, 0.46, 2.1],
    ] as const)
        for (const side of [-1, 1])
            for (let i = 0; i <= 26; i++)
                bulb([side * half, y, -1.25 + (i / 26) * long], '#ffe2b0', 0.8);
};

const onStage: Point = [STAGE.x, 0.16, STAGE.z];
const inFront: Point = [STAGE.x - 0.02, 0.03, STAGE.z + 0.3];
const LIFT: Point = [STAGE.x + 0.62, 0.03, STAGE.z - 0.1];
const liftHigh = (seconds: number) => 0.12 + 0.88 * rising(1150, 14)(seconds);

export const ACTS: readonly Act[] = [
    { name: 'set', from: -Infinity, to: Infinity, draw: set, at: [STAGE.x, 0, STAGE.z] },
    ...([-0.98, 0.98] as const).map((aside): Act => ({
        name: 'light tower',
        from: -60,
        to: 1495,
        draw: tower,
        at: [STAGE.x + aside, 0.02, STAGE.z - 0.35],
        grow: (seconds) => Math.min(rising(-60, 55)(seconds), 1 - rising(1465, 30)(seconds)),
    })),
    { name: 'Mickey', from: 20, to: 105, draw: conductor, at: onStage },
    { name: 'flower', from: 170, to: 205, draw: flower, at: onStage, grow: rising(170, 6) },
    { name: 'snake', from: 230, to: 310, draw: snake, at: [STAGE.x, 0.05, STAGE.z + 0.1] },
    { name: 'neon raft', from: 216, to: 335, draw: neonRaft, raft: 0 },
    { name: 'neon raft', from: 216, to: 335, draw: neonRaft, raft: 1.4 },
    { name: 'sorcerer', from: 370, to: 440, draw: sorcerer, at: onStage },
    { name: 'pirates', from: 480, to: 720, draw: pirates, aboard: 'Columbia' },
    { name: 'dancers', from: 735, to: 790, draw: dancers, at: onStage },
    {
        name: 'beauty',
        from: 790,
        to: 925,
        draw: couple('#ffd24a', '#6a4020', '#2a4aa0', ['#30ff60', '#ff4030']),
        raft: 0,
    },
    {
        name: 'mermaid',
        from: 790,
        to: 925,
        draw: couple('#5fd8c8', '#d0301e', WHITE, ['#30ff60', '#3060ff']),
        raft: 2,
    },
    {
        name: 'lanterns',
        from: 790,
        to: 925,
        draw: couple('#b07ae0', '#f0d060', '#4a7ab0', ['#ffa030', '#ffd060']),
        raft: 4,
    },
    { name: 'sorcerer', from: 920, to: 980, draw: sorcerer, at: inFront },
    { name: 'queen', from: 980, to: 1020, draw: queen, at: onStage },
    { name: 'sorcerer', from: 1025, to: 1255, draw: sorcerer, at: inFront },
    { name: 'cloak', from: 1120, to: 1205, draw: cloak, at: LIFT, grow: liftHigh },
    {
        name: 'fairy',
        from: 1120,
        to: 1205,
        draw: fairy,
        at: LIFT,
        lift: (seconds) => TOWER * liftHigh(seconds),
    },
    { name: 'finale', from: 1200, to: 1430, draw: finale, aboard: 'Mark Twain' },
    { name: 'sorcerer', from: 1395, to: 1465, draw: sorcerer, at: [ROOF.x, ROOF.y, ROOF.z] },
];

const RAFTS_RUN = 0.165;
// How far along the river a raft has drifted, which passes the stage about half-way.
export const raftAlong = (from: number, behind: number, seconds: number): number =>
    -1 + (seconds - from) * RAFTS_RUN - behind;
