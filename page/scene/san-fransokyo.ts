import { BoxGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addFransokyoStreet, streetFootprints } from './fransokyo-street';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addDeck, addPiles, deckLine } from './raised-deck';
import { BOULDER, addBoulder } from './rock-shapes';
import { band, wedge } from './shapes';
import {
    addFence,
    addPlanks,
    addTimber,
    alongLine,
    mitred,
    raise,
    spaced,
    type Line,
    type Point,
} from './timber';
import { TORII_BRIDGE, WHARF } from './waterfront-ways';

const [VERMILION, STONE] = ['#e0482a', '#9c968c'];
const [TAN, GREEN, METAL] = ['#d9c68c', '#2f6e5a', '#a9aaa4'];

const [START, END] = [TORII_BRIDGE.line[0], TORII_BRIDGE.line[1]] as const;
const [RUN_X, RUN_Z] = [(END?.[0] ?? 0) - (START?.[0] ?? 0), (END?.[1] ?? 0) - (START?.[1] ?? 0)];
const TURN = Math.atan2(RUN_X, RUN_Z);
const spot = (share: number): readonly [number, number] => [
    (START?.[0] ?? 0) + RUN_X * share,
    (START?.[1] ?? 0) + RUN_Z * share,
];
// Where the two gateways stand along the bridge.
const TOWERS = [0.27, 0.73] as const;
const POST = 0.41;
// How high each crossbeam is, how far it reaches to each side, and how far its ends sweep up.
const BEAMS = [
    { y: 0.74, reach: 0.47, sweep: 0.03, thick: 0.07 },
    { y: 1.34, reach: 0.52, sweep: 0.05, thick: 0.08 },
    { y: 1.78, reach: 0.68, sweep: 0.12, thick: 0.11 },
] as const;

// A beam that lies level in the middle and curves up towards both ends.
function sweptBeam({ y, reach, sweep, thick }: (typeof BEAMS)[number], deep: number) {
    const steps = 8;
    const line = (up: number, z: number) =>
        Array.from({ length: steps + 1 }, (_, i) => {
            const share = (i / steps) * 2 - 1;
            return [share * reach, y + up + sweep * Math.abs(share) ** 2.4, z];
        });
    const [top, foot] = [thick / 2, -thick / 2];
    const [front, back] = [deep / 2, -deep / 2];
    return [
        band(line(foot, front), line(top, front)),
        band(line(top, back), line(foot, back)),
        band(line(top, front), line(top, back)),
        band(line(foot, back), line(foot, front)),
    ];
}

function addGateway(pieces: Pieces, share: number): void {
    const [x, z] = spot(share);
    const put = pieces.group(x, z, 1, { turn: TURN });
    for (const side of [-1, 1]) {
        put(new CylinderGeometry(0.11, 0.13, 0.2, 10), STONE, [side * POST, 0.1, 0]);
        put(new BoxGeometry(0.075, 1.6, 0.075), VERMILION, [side * POST, 1, 0]);
    }
    BEAMS.forEach((beam, i) => {
        for (const face of sweptBeam(beam, i === 2 ? 0.13 : 0.09)) {
            put(face, VERMILION, [0, 0, 0]);
        }
    });
    put(new BoxGeometry(0.06, 0.4, 0.05), VERMILION, [0, 1.56, 0]);
}

// Cables that hang from the gateways, down to both ends of the bridge.
function addCables(put: Put): void {
    const across = new Vector3(RUN_Z, 0, -RUN_X).normalize().multiplyScalar(POST);
    const at = (share: number, y: number, side: number): Point => {
        const [x, z] = spot(share);
        return [x + across.x * side, y, z + across.z * side];
    };
    const [first, second] = TOWERS;
    const sag = (from: number, to: number, high: readonly [number, number], drop: number) =>
        Array.from({ length: 9 }, (_, i) => {
            const share = i / 8;
            const y = high[0] + (high[1] - high[0]) * share - drop * 4 * share * (1 - share);
            return [from + (to - from) * share, y] as const;
        });
    for (const side of [-1, 1]) {
        for (const cable of [
            sag(0.01, first, [0.28, 1.76], 0.22),
            sag(first, second, [1.76, 1.76], 1.05),
            sag(second, 0.99, [1.76, 0.28], 0.22),
        ]) {
            const line = cable.map(([share, y]) => at(share, y, side));
            alongLine(line, (from, to) => addTimber(put, VERMILION, from, to, 0.012));
            for (const [x, y, z] of spaced(line, 0.09)) {
                const bulb = new OctahedronGeometry(0.014);
                put(bulb, '#ffe2a0', [x, y - 0.014, z], undefined, WALL.neon);
            }
        }
    }
}

function addToriiBridge(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addDeck(put, TORII_BRIDGE, {
        deck: '#a8553e',
        side: VERMILION,
        thick: 0.06,
        fence: {
            colour: VERMILION,
            height: 0.16,
            bars: 2,
            gap: 0.26,
            thick: 0.02,
            braced: true,
        },
        open: [[-12.35, 36.75, 0.3]],
    });
    TOWERS.forEach((share) => addGateway(pieces, share));
    addCables(put);
    for (const [x, z, size] of [
        [-15.35, 35.75, 0.16],
        [-15.05, 35.95, 0.1],
        [-12.75, 35.6, 0.13],
        [-13.05, 35.35, 0.1],
        [-13.6, 36.75, 0.12],
        [-14.15, 37.4, 0.09],
    ] as const) {
        addBoulder(put, [x, z], size, BOULDER);
    }
}

function addWharf(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addDeck(put, WHARF, {
        deck: '#9a7f60',
        side: '#6a4a34',
        fence: { colour: '#26292a', height: 0.13, bars: 2, gap: 0.24, thick: 0.009 },
        open: [
            [-14.62, 38.55, 0.36],
            [-12.45, 36.7, 0.3],
        ],
    });
    addPiles(put, WHARF, {
        colour: '#4f3a2a',
        gap: 0.42,
        radius: 0.03,
        above: 0.14,
        cap: '#d8d4c8',
        stands: (x, z) =>
            Math.hypot(x + 14.62, z - 38.55) > 0.4 && Math.hypot(x + 12.45, z - 36.7) > 0.36,
    });
    // The name faces the water from outside the rail
    const [from, to] = deckLine(WHARF).slice(1, 3);
    if (!from || !to) return;
    const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
    const length = Math.hypot(dx, dz);
    const [ax, az] = [dx / length, dz / length];
    const middle = 1.19;
    const board = {
        x: from[0] + ax * middle,
        z: from[2] + az * middle,
        turn: Math.atan2(-az, ax),
        out: WHARF.width / 2 + 0.078,
    };
    // Two rails across the piles carry the letters
    for (const y of [0.16, 0.225]) {
        const [near, far] = [0, 2.4].map((along): Point => [
            from[0] + ax * along - az * (board.out - 0.022),
            y,
            from[2] + az * along + ax * (board.out - 0.022),
        ]);
        if (near && far) addTimber(put, '#26292a', near, far, 0.014);
    }
    const look = { gap: 0.105, base: 0.13, height: 0.13, colour: '#e8622c', glow: true } as const;
    addWords(pieces, board, 'PORT OF SAN FRANSOKYO', look);
}

export const COCINA = { x: -12.58, z: 39.8, turn: 0.658, w: 2.35, d: 2.6 } as const;
const EAVES = 0.92;

// Cocina Cucamonga: two metal gables over tan boards and green trim, with thin black stacks.
function addCocina(pieces: Pieces): void {
    const { x, z, turn, w, d } = COCINA;
    const put = pieces.group(x, z, 1, { turn });
    put(new BoxGeometry(w, EAVES, d), TAN, [0, EAVES / 2, 0], undefined, WALL.planks);
    for (const y of [0.45, EAVES]) {
        put(new BoxGeometry(w + 0.05, 0.05, d + 0.05), GREEN, [0, y, 0]);
    }
    for (const side of [-1, 1]) {
        put(wedge(w / 2 + 0.08, 0.32, d + 0.14), METAL, [(side * w) / 4, EAVES, 0]);
        put(wedge(w / 2 - 0.1, 0.26, d + 0.16), TAN, [(side * w) / 4, EAVES, 0]);
        put(new BoxGeometry(0.06, EAVES, 0.06), GREEN, [(side * w) / 2, EAVES / 2, -d / 2]);
        put(new BoxGeometry(0.06, EAVES, 0.06), GREEN, [(side * w) / 2, EAVES / 2, d / 2]);
        // Windows upstairs, and a wide door below them
        for (const face of [-1, 1]) {
            for (const step of [-0.3, 0, 0.3]) {
                const at = [(side * w) / 4 + step, 0.7, (face * d) / 2] as const;
                put(new BoxGeometry(0.2, 0.26, 0.03), GREEN, at);
                put(new BoxGeometry(0.15, 0.2, 0.05), '#6a8088', at);
            }
            put(new BoxGeometry(0.4, 0.34, 0.04), face > 0 ? '#a8342a' : GREEN, [
                (side * w) / 4,
                0.17,
                (face * d) / 2,
            ]);
        }
    }
    for (const [sx, sz, tall] of [
        [-0.3, -0.7, 0.5],
        [0.2, 0.3, 0.42],
        [0.75, -0.3, 0.55],
    ] as const) {
        put(new CylinderGeometry(0.03, 0.03, tall, 6), '#232326', [sx, EAVES + tall / 2 + 0.1, sz]);
        put(new ConeGeometry(0.055, 0.05, 6), '#232326', [sx, EAVES + tall + 0.13, sz]);
    }
    addBalcony(put, d);
}

// The deck on stilts that looks out over the water.
function addBalcony(put: Put, deep: number): void {
    const z = -deep / 2 - 0.12;
    const line: Line = [
        [-1.05, 0.46, z],
        [1.05, 0.46, z],
    ];
    addPlanks(put, '#8a5a36', line, 0.24, 0.03);
    addFence(put, mitred(line, 0.11), {
        colour: '#f1ede2',
        height: 0.13,
        gap: 0.26,
        thick: 0.012,
        braced: true,
    });
    for (const x of [-1, -0.33, 0.33, 1]) {
        put(new BoxGeometry(0.05, 0.44, 0.05), '#b99a6c', [x, 0.22, z - 0.09]);
    }
    addPlanks(put, METAL, raise(line, 0.47), 0.3, 0.02);
}

const TERRACE = [
    [-11.75, 37.35],
    [-11.45, 37.75],
    [-11.15, 38.15],
    [-10.85, 38.6],
] as const;

export function addSanFransokyo(pieces: Pieces): void {
    addToriiBridge(pieces);
    const put = pieces.group(0, 0);
    addWharf(pieces);
    addFransokyoStreet(pieces);
    addCocina(pieces);
    TERRACE.forEach(([x, z], i) => {
        put(new CylinderGeometry(0.008, 0.008, 0.3, 4, 1, true), '#8a5a36', [x, 0.15, z]);
        put(new ConeGeometry(0.17, 0.09, 8), i % 2 ? '#d8486a' : '#c93a3a', [x, 0.33, z]);
    });
}

const { x: CX, z: CZ, turn: CTURN, w: CW, d: CD } = COCINA;
// The letters along the terrace's rail hang out over the walk below it.
const PORT_SIGN: Flat = [-12.6, 36.86, -12.64, 36.79, -14.78, 38.01, -14.7, 38.15];

export const fransokyoFootprints = (): readonly Flat[] => [
    ...streetFootprints(),
    placed({ x: CX, z: CZ, turn: CTURN }, [
        [-CW / 2 - 0.04, -CD / 2 - 0.26],
        [CW / 2 + 0.04, -CD / 2 - 0.26],
        [CW / 2 + 0.04, CD / 2 + 0.06],
        [-CW / 2 - 0.04, CD / 2 + 0.06],
    ]),
    ...TOWERS.flatMap((share) => {
        const [x, z] = spot(share);
        return [-1, 1].map((side) =>
            circle(x + Math.cos(TURN) * side * POST, z - Math.sin(TURN) * side * POST, 0.1),
        );
    }),
    ...TERRACE.map(([x, z]) => circle(x, z, 0.06)),
    PORT_SIGN,
];
