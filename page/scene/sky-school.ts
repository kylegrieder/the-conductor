import { BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band, prism } from './shapes';
import { addFence, addTimber } from './timber';

const SIDES = [-1, 1] as const;
const [RED, DARK_RED, BOARDS, CREAM] = ['#b0302e', '#7a2a2c', '#dba765', '#f1ead6'];
const [STEEL, PANEL, PALE] = ['#86a5d2', '#6ea4dc', '#9cc6ea'];
const [GREEN, WHITE] = ['#1f4a3a', '#fbfbf6'];

const STATION = { x: -35.38, z: 29.44 } as const;
// Its front posts stand closer together, because the coaster dips past the western one.
const STATION_POSTS = [
    [-0.44, -0.62],
    [0.44, -0.62],
    [-0.44, 0],
    [0.44, 0],
    [-0.24, 0.66],
    [0.44, 0.66],
] as const;

// Red steel where guests board, under long pale panels with gaps between them.
export function addStation(pieces: Pieces): void {
    const put = pieces.group(STATION.x, STATION.z);
    for (const [x, z] of STATION_POSTS) put(new BoxGeometry(0.04, 0.6, 0.04), RED, [x, 0.3, z]);
    put(new BoxGeometry(0.97, 0.05, 1.37), DARK_RED, [0, 0.62, 0.01]);
    for (const x of [-0.32, 0, 0.32])
        put(new BoxGeometry(0.27, 0.04, 1.33), '#ece7da', [x, 0.66, 0.01]);
    // The striped awning that hangs out over the way in
    for (let i = 0; i < 12; i++) {
        const [from, to] = [i, i + 1].map((step) => -0.48 + step * 0.08);
        if (from === undefined || to === undefined) continue;
        const [high, low] = [0.63, 0.53];
        const strip = band(
            [
                [from, low, 0.92],
                [to, low, 0.92],
            ],
            [
                [from, high, 0.7],
                [to, high, 0.7],
            ],
        );
        put(strip, i % 2 ? '#4a4c58' : '#f0bc34', [0, 0, 0]);
    }
    addTimber(put, RED, [-0.49, 0.53, 0.92], [0.49, 0.53, 0.92], 0.025);
}

const GATE = { x: -35.03, z: 30.98, turn: 0.1 } as const;
const GATE_HALF = 0.23;
// Half of a barn's end, from its peak down to its eaves.
const GAMBREL = [
    [0, 0.78],
    [0.15, 0.69],
    [0.22, 0.56],
    [0.28, 0.5],
] as const;

// The end of a barn on cream posts, with three of Goofy's hens at its windows.
function addGate(pieces: Pieces): void {
    const put = pieces.group(GATE.x, GATE.z, 1, { turn: GATE.turn });
    const outline = [
        ...GAMBREL.map(([x, y]) => [x, -y] as const),
        [0.2, -0.42] as const,
        [-0.2, -0.42] as const,
        ...GAMBREL.slice(1)
            .toReversed()
            .map(([x, y]) => [-x, -y] as const),
    ];
    const front = prism(outline, [-0.02, 0.025]).rotateX(Math.PI / 2);
    put(front, BOARDS, [0, 0, 0], undefined, WALL.ribs);
    for (const side of SIDES) {
        put(new BoxGeometry(0.055, 0.5, 0.055), CREAM, [side * GATE_HALF, 0.25, 0]);
        GAMBREL.slice(1).forEach(([x, y], i) => {
            const [fromX, fromY] = GAMBREL[i] ?? [0, 0];
            const [a, b] = [
                [side * fromX, fromY + 0.01, 0],
                [side * x, y + 0.01, 0],
            ] as const;
            addTimber(put, RED, a, b, 0.09, 0.022);
        });
        put(new BoxGeometry(0.05, 0.075, 0.012), RED, [side * 0.135, 0.5, 0.032]);
    }
    put(new BoxGeometry(0.21, 0.085, 0.01), CREAM, [0, 0.5, 0.027]);
    put(new BoxGeometry(0.19, 0.066, 0.01), DARK_RED, [0, 0.5, 0.031]);
    put(new BoxGeometry(0.105, 0.1, 0.01), CREAM, [0, 0.635, 0.027]);
    put(new BoxGeometry(0.086, 0.08, 0.01), DARK_RED, [0, 0.635, 0.031]);
    for (const [x, y] of [
        [-0.05, 0.492],
        [0.05, 0.492],
        [0, 0.625],
    ] as const) {
        put(new CircleGeometry(0.023, 7), '#f2c23c', [x, y, 0.038]);
        put(new CircleGeometry(0.012, 6), '#f2c23c', [x + 0.018, y + 0.022, 0.038]);
    }
}

const WATER_TOWER = { x: -34.93, z: 31.6, turn: 0.45 } as const;

function addTowerFrame(put: Put): void {
    around(4, (angle, i) => {
        const at = (turn: number, y: number) => {
            const out = 0.3 - y * 0.16;
            return [Math.sin(turn) * out, y, Math.cos(turn) * out] as const;
        };
        const [here, next] = [angle + Math.PI / 4, angle + (Math.PI * 3) / 4];
        addTimber(put, CREAM, at(here, 0), at(here, 0.66), 0.04);
        addTimber(put, CREAM, at(here, 0.3), at(next, 0.3), 0.028);
        const low = [0, 1].map((k) => at(i % 2 === k ? here : next, 0.3));
        const middle = [0, 1, 2].map((k) => ((low[0]?.[k] ?? 0) + (low[1]?.[k] ?? 0)) / 2);
        const [x = 0, y = 0, z = 0] = middle;
        for (const turn of [here, next]) addTimber(put, CREAM, at(turn, 0.12), [x, y, z], 0.022);
    });
    put(
        new CylinderGeometry(0.265, 0.33, 0.32, 4).rotateY(Math.PI / 4).scale(0.8, 1, 0.8),
        BOARDS,
        [0, 0.46, 0],
        undefined,
        WALL.ribs,
    );
    put(new BoxGeometry(0.5, 0.03, 0.5), CREAM, [0, 0.655, 0]);
    const corners = [
        [-0.24, 0.67, -0.24],
        [0.24, 0.67, -0.24],
        [0.24, 0.67, 0.24],
        [-0.24, 0.67, 0.24],
        [-0.24, 0.67, -0.24],
    ] as const;
    addFence(put, corners, {
        colour: CREAM,
        height: 0.09,
        bars: 1,
        gap: 0.16,
        thick: 0.012,
        braced: true,
    });
}

function addTank(put: Put): void {
    put(new CylinderGeometry(0.155, 0.155, 0.24, 12, 1, true), BOARDS, [0, 0.79, 0]);
    around(12, (angle) => {
        const at = [Math.sin(angle) * 0.153, 0.79, Math.cos(angle) * 0.153] as const;
        put(new BoxGeometry(0.008, 0.24, 0.012), '#c4863c', at, (batten) => {
            batten.rotation.y = angle;
        });
    });
    put(new CylinderGeometry(0.172, 0.172, 0.028, 12), RED, [0, 0.915, 0]);
    put(new ConeGeometry(0.165, 0.05, 12, 1, true), '#c9853a', [0, 0.95, 0]);
    // The weather vane, a biplane on its rod
    addTimber(put, '#4a4c50', [0, 0.95, 0], [0, 1.12, 0], 0.01);
    addTimber(put, '#4a4c50', [-0.055, 1.12, 0], [0.055, 1.12, 0], 0.018);
    for (const y of [1.11, 1.14]) put(new BoxGeometry(0.022, 0.005, 0.1), '#6a6c70', [0.012, y, 0]);
}

// The tan tower with the red sign shaped like the end of an aeroplane's wing.
function addWaterTower(pieces: Pieces): void {
    const { x, z, turn } = WATER_TOWER;
    const put = pieces.group(x, z, 1, { turn });
    addTowerFrame(put);
    addTank(put);
    const wing = [
        [-0.17, -0.12],
        [-0.17, 0.12],
        [0.08, 0.105],
        [0.16, 0.06],
        [0.18, 0],
        [0.16, -0.06],
        [0.08, -0.105],
    ] as const;
    const sign = (by: number, thick: number) =>
        prism(
            wing.map(([across, up]) => [across * by, up * by] as const),
            [-thick, thick],
        ).rotateX(Math.PI / 2);
    put(sign(1, 0.012), '#f2c832', [0, 0.45, 0.21]);
    put(sign(0.92, 0.016), '#d3242a', [0, 0.454, 0.21]);
    for (const side of SIDES)
        put(new BoxGeometry(0.1, 0.022, 0.012), '#c9ccd0', [side * 0.055, 0.305, 0.21], (blade) => {
            blade.rotation.set(side * 0.4, 0, 0.12);
        });
    put(new SphereGeometry(0.018, 6, 4), RED, [0, 0.305, 0.21]);
    const board = { x, z, turn, out: 0.2295 };
    const look = { glow: true, flat: true } as const;
    addWords(pieces, board, 'GOOFYS', { gap: 0.047, base: 0.476, colour: '#9fdcf0', ...look });
    for (const [word, across] of [
        ['SKY', -0.106],
        ['SCHOOL', 0.047],
    ] as const)
        addWords(pieces, { ...board, across }, word, {
            gap: 0.031,
            base: 0.408,
            colour: '#ffd640',
            ...look,
        });
}

const cloud = (put: Put, x: number, y: number, z: number, size: number) => {
    for (const [dx, dy, wide] of [
        [0, 0.12, 0.62],
        [-0.62, -0.1, 0.42],
        [0.62, -0.08, 0.48],
    ] as const)
        put(new CircleGeometry(wide * size, 8).scale(1.25, 0.8, 1), WHITE, [
            x + dx * size,
            y + dy * size,
            z,
        ]);
};

interface Flats {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    // From one end to the other, seen by the hotel's guests: where each starts and ends, how
    // high it stands at both ends, and how far down it reaches.
    readonly panels: readonly (readonly [
        from: number,
        to: number,
        high: number,
        higher: number,
        low: number,
    ])[];
    readonly clouds: readonly (readonly [x: number, y: number, size: number])[];
}
// Painted sky that hides the coaster from the rooms of the Grand Californian.
const FLATS: readonly Flats[] = [
    {
        x: -37.7,
        z: 29.23,
        turn: Math.PI,
        panels: [
            [-1.35, -0.72, 0.62, 0.86, 0.35],
            [-0.7, -0.07, 0.87, 1.11, 0.4],
            [-0.05, 0.58, 1.12, 1.36, 0.5],
            [0.6, 1.25, 1.37, 1.62, 0.6],
        ],
        clouds: [
            [-0.42, 0.78, 0.09],
            [0.3, 1, 0.12],
            [0.95, 1.3, 0.13],
        ],
    },
    {
        x: -39.65,
        z: 28.99,
        turn: Math.PI,
        panels: [
            [-0.58, 0.02, 1.66, 1.7, 0.02],
            [0.04, 0.62, 1.7, 1.74, 0.02],
        ],
        clouds: [
            [-0.25, 1.36, 0.14],
            [0.36, 0.86, 0.13],
            [-0.3, 0.46, 0.12],
        ],
    },
    {
        x: -40.29,
        z: 29.62,
        turn: -Math.PI / 2,
        panels: [[-0.6, 0.6, 1.7, 1.7, 0.02]],
        clouds: [
            [0.26, 1.3, 0.15],
            [-0.28, 0.8, 0.13],
        ],
    },
];

function addFlats(pieces: Pieces, { x, z, turn, panels, clouds }: Flats): void {
    const put = pieces.group(x, z, 1, { turn });
    for (const [from, to, high, higher, low] of panels) {
        const middle = low + (Math.min(high, higher) - low) * 0.45;
        const strip = (y0: number, y1: number, end: number) =>
            band(
                [
                    [from, y0, 0],
                    [to, y0, 0],
                ],
                [
                    [from, y1, 0],
                    [to, end, 0],
                ],
            );
        put(strip(low, middle, middle), PALE, [0, 0, 0]);
        put(strip(middle + 0.01, high, higher), PANEL, [0, 0, 0]);
        addTimber(put, STEEL, [from, high, -0.02], [to, higher, -0.02], 0.03);
        for (const side of [from + 0.03, to - 0.03])
            addTimber(put, STEEL, [side, 0, -0.035], [side, high, -0.035], 0.035);
        addTimber(put, STEEL, [from, middle, -0.03], [to, middle, -0.03], 0.022);
    }
    for (const [cx, cy, size] of clouds) cloud(put, cx, cy, 0.008, size);
}

const LIFT = { from: [-36.55, 0.42], to: [-39.05, 1.6], stairs: 29.35 } as const;

// The blue stairs beside the lift, and the walk at the top of them.
export function addStairs(put: Put): void {
    const [[x0, y0], [x1, y1], z] = [LIFT.from, LIFT.to, LIFT.stairs];
    const count = 22;
    for (let i = 0; i <= count; i++) {
        const share = i / count;
        put(new BoxGeometry(0.085, 0.014, 0.1), '#5f8fd0', [
            x0 + (x1 - x0) * share,
            y0 + (y1 - y0) * share,
            z,
        ]);
    }
    const end = x1 - 0.72;
    addTimber(put, STEEL, [x1, y1 - 0.01, z], [end, y1 - 0.01, z], 0.1, 0.02);
    for (const side of SIDES) {
        const out = z + side * 0.055;
        addTimber(put, STEEL, [x0, y0 - 0.02, out], [x1, y1 - 0.02, out], 0.016, 0.03);
        if (side > 0) continue;
        const line = [
            [x0, y0, out],
            [x1, y1, out],
            [end, y1, out],
        ] as const;
        addFence(put, line, { colour: '#a9c0dc', height: 0.11, bars: 2, gap: 0.3, thick: 0.01 });
    }
}

interface Billboard {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    readonly y: number;
    readonly words: readonly [first: string, second: string];
}
const BOARDS_UP: readonly Billboard[] = [
    // Beside the lift, over the painted sky, and at the head of it in front of whoever comes up
    { x: -38.22, z: 29.17, turn: 0, y: 1.78, words: ['LEARN', 'TO FLY'] },
    { x: -40.2, z: 29.62, turn: Math.PI / 2, y: 1.98, words: ['HOW TO', 'FLY'] },
    { x: -38.05, z: 31.42, turn: Math.PI + 0.35, y: 1.35, words: ['HOW TO', 'TURN'] },
];

function addBillboard(pieces: Pieces, board: Billboard): void {
    const { x, z, turn, y, words } = board;
    const put = pieces.group(x, z, 1, { turn, base: y });
    const [wide, tall] = [0.52, 0.32];
    put(new BoxGeometry(wide + 0.04, tall + 0.04, 0.03), GREEN, [0, 0, 0]);
    put(new BoxGeometry(wide, tall, 0.01), '#a6d0ee', [0, 0, 0.014]);
    put(new BoxGeometry(wide, 0.05, 0.004), '#6fae62', [0, -tall / 2 + 0.025, 0.022]);
    cloud(put, 0.1, 0.02, 0.0212, 0.15);
    put(new CylinderGeometry(0.03, 0.03, y, 8, 1, true), GREEN, [0, -y / 2, -0.04]);
    for (const side of SIDES) {
        const lamp = side * 0.15;
        addTimber(put, GREEN, [lamp, 0.17, 0], [lamp, 0.23, 0.07], 0.008);
        put(new ConeGeometry(0.026, 0.026, 6, 1, true), '#3a5a50', [lamp, 0.222, 0.08]);
    }
    addStudent(put);
    words.forEach((word, i) =>
        addWords(pieces, { x, z, turn, across: 0.1, out: 0.0285 }, word, {
            gap: 0.046,
            base: y + 0.035 - i * 0.085,
            colour: '#c8242c',
            flat: true,
        }),
    );
}

// Goofy in his flying cap, by a few flat shapes on the board.
function addStudent(put: Put): void {
    const disc = (radius: number, colour: string, x: number, y: number, tall = 1, turn = 0) =>
        put(new CircleGeometry(radius, 9).scale(1, tall, 1), colour, [x, y, 0.026], (piece) => {
            piece.rotation.z = turn;
        });
    disc(0.05, '#e8772a', -0.17, -0.1, 0.9);
    disc(0.034, '#1f1f22', -0.17, 0, 1.3);
    disc(0.04, '#1f1f22', -0.215, -0.02, 0.4, 1.3);
    put(new CircleGeometry(0.03, 9).scale(1.4, 0.75, 1), '#f0c8a0', [-0.145, -0.02, 0.0284]);
    put(new CircleGeometry(0.01, 6), '#1f1f22', [-0.105, -0.012, 0.0305]);
    put(new CircleGeometry(0.014, 7), WHITE, [-0.165, 0.016, 0.0284]);
    put(new BoxGeometry(0.05, 0.026, 0.003), '#4f8a4a', [-0.172, 0.05, 0.027]);
}

// The red tail of the aeroplane that flew into the first of the signs.
function addCrash(put: Put): void {
    const [x, y, z] = [-37.92, 1.9, 29.19];
    const lean = 0.18;
    put(new ConeGeometry(0.075, 0.4, 9), RED, [x, y, z], (tail) => {
        tail.rotation.z = lean;
    });
    put(new BoxGeometry(0.3, 0.014, 0.085), '#c23430', [x - 0.02, y + 0.09, z], (wing) => {
        wing.rotation.z = lean;
    });
    put(new BoxGeometry(0.014, 0.16, 0.1), '#c23430', [x - 0.03, y + 0.16, z], (fin) => {
        fin.rotation.z = lean;
    });
}

const SOCK = { x: -34.86, z: 30.2 } as const;
function addWindsock(put: Put): void {
    const { x, z } = SOCK;
    addTimber(put, '#d8d4c8', [x, 0, z], [x, 1.16, z], 0.014);
    ['#e4682c', '#f2a884', '#e4682c'].forEach((colour, i) => {
        const [from, to] = [0.048 - i * 0.008, 0.04 - i * 0.008];
        const piece = new CylinderGeometry(to, from, 0.1, 7, 1, true).rotateZ(-Math.PI / 2);
        put(piece, colour, [x + 0.06 + i * 0.095, 1.12 - i * i * 0.012, z], (sock) => {
            sock.rotation.z = -0.1 - i * 0.14;
        });
    });
}

const PICKETS = [
    [
        [-34.72, 0, 31.12],
        [-34.66, 0, 30.95],
        [-34.4, 0, 30.86],
    ],
    [
        [-35.42, 0, 31.12],
        [-35.52, 0, 31.02],
        [-35.74, 0, 31.3],
        [-35.74, 0, 31.62],
    ],
] as const;

export function addSkySchool(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addStation(pieces);
    addGate(pieces);
    addWaterTower(pieces);
    for (const flats of FLATS) addFlats(pieces, flats);
    addStairs(put);
    for (const board of BOARDS_UP) addBillboard(pieces, board);
    addCrash(put);
    addWindsock(put);
    for (const line of PICKETS)
        addFence(put, line, { colour: RED, height: 0.1, bars: 1, gap: 0.09, thick: 0.02 });
}

const box = (wide: number, deep: number): readonly (readonly [number, number])[] => [
    [-wide, -deep],
    [wide, -deep],
    [wide, deep],
    [-wide, deep],
];

// The water tower stands where the map already has a building.
export const skySchoolFootprints = (): readonly Flat[] => [
    ...STATION_POSTS.map(([x, z]) => circle(STATION.x + x, STATION.z + z, 0.04)),
    ...SIDES.map((side) => placed({ ...GATE }, [[side * GATE_HALF, 0]])).map(([x = 0, z = 0]) =>
        circle(x, z, 0.05),
    ),
    ...FLATS.map(({ x, z, turn, panels }) =>
        placed({ x, z, turn }, [
            [panels[0]?.[0] ?? 0, -0.06],
            [panels.at(-1)?.[1] ?? 0, -0.06],
            [panels.at(-1)?.[1] ?? 0, 0.03],
            [panels[0]?.[0] ?? 0, 0.03],
        ]),
    ),
    ...BOARDS_UP.map(({ x, z }) => circle(x, z, 0.07)),
    circle(SOCK.x, SOCK.z, 0.03),
];
export const skySchoolRoofs = (): readonly Flat[] => [
    placed({ x: STATION.x, z: STATION.z + 0.12, turn: 0 }, box(0.53, 0.84)),
    placed({ ...GATE }, box(0.33, 0.07)),
];
