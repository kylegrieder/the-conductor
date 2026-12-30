import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox } from './boxes';
import {
    addLanternRow,
    metres,
    RED_LAMP,
    STREETSIDE_AT,
    wallAt,
    WATERSIDE_AT,
    type Frame,
} from './fransokyo-walls';
import { placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addTimber } from './timber';

const [CREAM, RED, BLUE, IRON] = ['#f4e8cc', '#c82a24', '#2a62c0', '#2a2a2a'];
const [CLAPBOARD, PINK, BRICK, DARK] = ['#5f86a6', '#ee9aa4', '#9a5a46', '#2b3238'];

const at = (pieces: Pieces, { x, z, turn }: Frame): Put => pieces.group(x, z, 1, { turn });

function addStripes(put: Put, wide: number, y: number, out: number): void {
    const stripes = Math.round(wide / 0.08);
    for (let i = 0; i < stripes; i++) {
        const across = ((i + 0.5) / stripes - 0.5) * wide;
        const awning = new BoxGeometry(wide / stripes, 0.012, 0.18);
        put(awning, i % 2 ? CREAM : RED, [across, y, out], (piece) => piece.rotateX(0.42));
    }
}

// Aunt Cass Café, blue clapboard with a pink sign, which looks out over the pink umbrellas.
function addCafe(pieces: Pieces): void {
    const front = wallAt(WATERSIDE_AT, [-2.2, 0], 'west');
    const put = at(pieces, front);
    const top = metres(4.9);
    for (const across of [-0.31, 0, 0.31]) {
        addBox(put, CREAM, [across - 0.125, across + 0.125], [0, 0.3], [-0.004, 0.012]);
        addBox(put, DARK, [across - 0.1, across + 0.1], [0, 0.275], [-0.006, 0.018]);
    }
    for (const across of [-0.155, 0.155]) {
        addBox(put, CLAPBOARD, [across - 0.035, across + 0.035], [0.03, 0.28], [-0.02, 0.06]);
        addBox(put, CREAM, [across - 0.05, across + 0.05], [0, 0.03], [-0.025, 0.075]);
    }
    addBox(put, CREAM, [-0.5, 0.5], [0.3, 0.325], [-0.01, 0.03]);
    addBox(put, CREAM, [-0.345, 0.345], [0.375, 0.475], [-0.0067, 0.02]);
    addBox(put, PINK, [-0.33, 0.33], [0.388, 0.462], [-0.01, 0.03]);
    const look = { gap: 0.045, base: 0.402, height: 0.046, colour: '#9c2848', flat: true } as const;
    addWords(pieces, { ...front, across: 0, out: 0.034 }, 'AUNT CASS CAFE', look);
    for (const across of [-0.27, -0.09, 0.09, 0.27]) {
        addBox(put, RED, [across - 0.005, across + 0.005], [0.525, 0.535], [-0.0233, 0.07]);
        put(new ConeGeometry(0.024, 0.035, 7), RED, [across, 0.518, 0.07]);
    }
    addBox(put, CREAM, [-0.52, 0.52], [top, top + 0.02], [-0.05, 0.03]);
    for (const across of [-0.5, -0.25, 0, 0.25, 0.5])
        addBox(put, CREAM, [across - 0.01, across + 0.01], [top, top + 0.07], [-0.02, 0]);
    for (const y of [0.035, 0.06])
        addBox(put, CREAM, [-0.5, 0.5], [top + y, top + y + 0.012], [-0.017, -0.003]);
    // A small roof on brackets, down the side towards the square
    const side = at(pieces, wallAt(WATERSIDE_AT, [-0.95, 1.1], 'south'));
    side(new BoxGeometry(1.44, 0.014, 0.14), '#6e5a4c', [0, 0.35, 0.055], (roof) => {
        roof.rotation.x = 0.22;
    });
    for (const across of [-0.68, -0.23, 0.23, 0.68])
        addTimber(side, CREAM, [across, 0.27, 0], [across, 0.345, 0.09], 0.026);
    for (const across of [-0.45, 0, 0.45]) {
        addBox(side, CREAM, [across - 0.13, across + 0.13], [0, 0.25], [-0.0033, 0.01]);
        addBox(side, '#39474a', [across - 0.11, across + 0.11], [0.02, 0.235], [-0.0053, 0.016]);
    }
}

// The bakery's silo and the small brick house below it, at the end of the street.
const HOUSE: Frame = { x: -6.55, z: 33.12, turn: WATERSIDE_AT.turn };
export const BREAD_TOWER = { x: -6.65, z: 33.03, radius: 0.165, top: 1.72 } as const;

function addSilo(pieces: Pieces): void {
    const { x, z, radius, top } = BREAD_TOWER;
    const put = pieces.group(x, z, 1, { turn: WATERSIDE_AT.turn });
    const drum = (low: number, high: number, colour: string, extra = 0) => {
        const wide = radius + extra;
        put(new CylinderGeometry(wide, wide, high - low, 16), colour, [0, (low + high) / 2, 0]);
    };
    drum(metres(3.4), top, CREAM);
    drum(0.78, 0.94, RED, 0.006);
    drum(0.95, 1.11, BLUE, 0.006);
    // The bakery's crest, seen from both ways along the path
    for (const turn of [0, Math.PI / 2, Math.PI]) {
        const crest = (size: number, colour: string, out: number) =>
            put(
                new CylinderGeometry(size, size, 0.012, 12).rotateX(Math.PI / 2).rotateY(turn),
                colour,
                [Math.sin(turn) * out, 1.4, Math.cos(turn) * out],
            );
        crest(0.1, '#7fb4c8', radius);
        crest(0.08, RED, radius + 0.004);
        crest(0.045, '#f0b429', radius + 0.008);
    }
    around(8, (angle) => {
        const out = radius + 0.015;
        const [px, pz] = [Math.sin(angle) * out, Math.cos(angle) * out];
        put(new BoxGeometry(0.01, 0.12, 0.01), '#b8a888', [px, top + 0.01, pz]);
    });
    drum(top + 0.06, top + 0.072, '#b8a888', 0.02);
    addBox(put, '#b8a888', [-0.05, 0.05], [top, top + 0.2], [-0.05, 0.05]);
}

function addBakery(pieces: Pieces): void {
    const base = metres(3.4);
    const put = at(pieces, HOUSE);
    addBox(put, BRICK, [-0.25, 0.25], [0, base], [-0.25, 0.25], WALL.brick);
    addBox(put, CREAM, [-0.29, 0.29], [base, base + 0.03], [-0.29, 0.29]);
    for (const face of ['east', 'south'] as const) {
        const front = wallAt(HOUSE, face === 'east' ? [0.25, 0] : [0, 0.25], face);
        const wall = at(pieces, front);
        addStripes(wall, 0.56, base - 0.055, 0.08);
        addBox(wall, DARK, [-0.1, 0.1], [0, 0.23], [-0.004, 0.012]);
        addBox(wall, IRON, [-0.262, 0.262], [base + 0.03, base + 0.13], [-0.01, 0.03]);
        addBox(wall, RED, [-0.255, 0.255], [base + 0.04, base + 0.12], [-0.012, 0.036]);
        const look = { gap: 0.045, base: base + 0.055, height: 0.05, colour: CREAM } as const;
        addWords(pieces, { ...front, across: 0, out: 0.04 }, 'BAKERY TOUR', {
            ...look,
            glow: true,
            flat: true,
        });
    }
    addSilo(pieces);
    // The door on the street of lanterns, under its own awning
    const door = at(pieces, wallAt(WATERSIDE_AT, [0.4, 0.86], 'south'));
    addStripes(door, 0.8, 0.34, 0.08);
    addBox(door, CREAM, [-0.14, 0.14], [0, 0.27], [-0.0033, 0.01]);
    addBox(door, DARK, [-0.11, 0.11], [0, 0.25], [-0.0053, 0.016]);
    door(new CylinderGeometry(0.075, 0.075, 0.02, 14).rotateX(Math.PI / 2), CREAM, [0.25, 0.47, 0]);
    door(
        new CylinderGeometry(0.045, 0.045, 0.02, 12).rotateX(Math.PI / 2),
        RED,
        [0.25, 0.47, 0.008],
    );
}

// Ghirardelli's two floors of porch, below a roof sign lit with bulbs.
const PORCH = { half: 0.49, deep: 0.385, floor: 0.33, roof: 0.68 } as const;
const CHOCOLATE = wallAt(STREETSIDE_AT, [1.21, -1.88], 'north');

function addGhirardelli(pieces: Pieces): void {
    const { half, deep, floor, roof } = PORCH;
    const put = at(pieces, CHOCOLATE);
    addBox(put, '#4467b0', [-half - 0.02, half + 0.02], [roof, roof + 0.03], [-deep, 0.04]);
    addBox(put, BRICK, [-half, half], [0, floor], [-deep + 0.0083, -deep + 0.025], WALL.brick);
    addBox(put, '#a8362e', [-half, half], [floor, roof], [-deep + 0.0083, -deep + 0.025]);
    addBox(put, CREAM, [-half, half], [floor, floor + 0.035], [-deep, 0]);
    for (const across of [-0.47, -0.157, 0.157, 0.47])
        addBox(put, CREAM, [across - 0.018, across + 0.018], [0, roof], [-0.034, 0.002]);
    for (const across of [-0.31, 0, 0.31]) {
        addBox(
            put,
            CREAM,
            [across - 0.11, across + 0.11],
            [0, 0.25],
            [-deep + 0.0117, -deep + 0.035],
        );
        addBox(
            put,
            '#33505c',
            [across - 0.09, across + 0.09],
            [0.03, 0.235],
            [-deep + 0.0137, -deep + 0.041],
        );
        addBox(
            put,
            CREAM,
            [across - 0.09, across + 0.09],
            [0.4, 0.58],
            [-deep + 0.0117, -deep + 0.035],
        );
    }
    addBox(put, CREAM, [-half, half], [0.475, 0.49], [-0.024, -0.008]);
    for (let i = 0; i < 20; i++) {
        const across = ((i + 0.5) / 20 - 0.5) * 2 * half;
        addBox(put, CREAM, [across - 0.006, across + 0.006], [0.365, 0.475], [-0.02, -0.012]);
    }
    addLanternRow(put, [-half, roof - 0.01, -0.03], [half, roof - 0.01, -0.03], 9);
    addBox(put, '#5a4636', [-0.34, 0.34], [0.262, 0.335], [-0.006, 0.012]);
    const words = (gap: number, base: number, height: number, out: number) =>
        addWords(pieces, { ...CHOCOLATE, across: 0, out }, 'GHIRARDELLI', {
            gap,
            base,
            height,
            colour: '#ffe2a0',
            glow: true,
        });
    words(0.058, 0.273, 0.05, 0.016);
    // The roof sign on its iron frame
    for (const across of [-0.45, -0.15, 0.15, 0.45])
        addTimber(put, IRON, [across, roof + 0.03, -0.12], [across, roof + 0.23, -0.12], 0.01);
    for (const y of [0.09, 0.17])
        addTimber(put, IRON, [-half, roof + y, -0.12], [half, roof + y, -0.12], 0.01);
    words(0.094, roof + 0.08, 0.125, -0.105);
}

// The painted boards, lanterns and stairs that look out over the water.
function addWaterfront(pieces: Pieces): void {
    const put = at(pieces, WATERSIDE_AT);
    const travel = wallAt(WATERSIDE_AT, [1.485, -1.05], 'north');
    const board = at(pieces, travel);
    addBox(board, CREAM, [-0.1, 0.1], [0.62, 1.1], [-0.004, 0.012]);
    addBox(board, '#8fc0e6', [-0.08, 0.08], [0.64, 1.08], [-0.006, 0.018], WALL.neon);
    for (const y of [0.72, 0.8, 0.92, 1])
        addBox(board, '#8e2a26', [-0.055, 0.055], [y - 0.012, y + 0.012], [-0.008, 0.024]);
    addBox(board, '#8e2a26', [-0.012, 0.012], [0.67, 1.05], [-0.0083, 0.025]);
    const nets = wallAt(WATERSIDE_AT, [-0.24, -0.7], 'north');
    addBox(at(pieces, nets), '#e6dfc6', [-0.18, 0.18], [0.84, 1.04], [-0.0047, 0.014]);
    const sign = (line: string, base: number) =>
        addWords(pieces, { ...nets, across: 0, out: 0.018 }, line, {
            gap: 0.053,
            base,
            height: 0.058,
            colour: '#24433a',
            flat: true,
        });
    sign('NET', 0.955);
    sign('REPAIR', 0.865);
    // The stair up to the loft, strung with lanterns
    const [low, high] = [metres(4.9), metres(8.8)];
    for (const back of [-0.93, -0.82])
        addTimber(put, CREAM, [0.52, low + 0.01, back], [1.19, high, back], 0.022);
    for (let i = 0; i < 9; i++) {
        const share = (i + 0.5) / 9;
        const [x, y] = [0.52 + 0.67 * share, low + 0.01 + (high - low) * share];
        addBox(put, CREAM, [x - 0.03, x + 0.03], [y - 0.006, y + 0.006], [-0.93, -0.82]);
    }
    for (const x of [0.56, 0.85, 1.15]) {
        const y = low + ((x - 0.52) / 0.67) * (high - low);
        addTimber(put, CREAM, [x, y, -0.93], [x, y + 0.13, -0.93], 0.012);
    }
    addTimber(put, CREAM, [0.56, low + 0.14, -0.93], [1.15, high + 0.09, -0.93], 0.014);
    addLanternRow(put, [0.54, low + 0.13, -0.95], [1.17, high + 0.09, -0.95], 7);
    addLanternRow(put, [0.5, low - 0.02, -1.0], [1.18, low - 0.02, -1.0], 7);
    // Two lit windows high in the green packing house
    for (const [x, y] of [
        [-1.12, 0.98],
        [-0.94, 0.72],
    ] as const) {
        const window = at(pieces, wallAt(WATERSIDE_AT, [x, x > -0.97 ? -0.85 : -0.81], 'north'));
        addBox(window, CREAM, [-0.075, 0.075], [y - 0.085, y + 0.085], [-0.004, 0.012]);
        addBox(
            window,
            RED_LAMP,
            [-0.055, 0.055],
            [y - 0.065, y + 0.065],
            [-0.006, 0.018],
            WALL.neon,
        );
    }
}

export function addFransokyoFronts(pieces: Pieces): void {
    addCafe(pieces);
    addBakery(pieces);
    addGhirardelli(pieces);
    addWaterfront(pieces);
}

const block = (frame: Frame, [w, e]: readonly number[], [n, s]: readonly number[]): Flat =>
    placed(frame, [
        [w ?? 0, n ?? 0],
        [e ?? 0, n ?? 0],
        [e ?? 0, s ?? 0],
        [w ?? 0, s ?? 0],
    ]);

export const frontFootprints = (): readonly Flat[] => [
    block(HOUSE, [-0.27, 0.27], [-0.27, 0.27]),
    block(CHOCOLATE, [-0.51, 0.51], [-PORCH.deep, 0.02]),
    block(WATERSIDE_AT, [-2.28, -2.2], [-0.5, 0.5]),
];
export const frontRoofs = (): readonly Flat[] => [
    block(HOUSE, [-0.4, 0.4], [-0.4, 0.4]),
    block(CHOCOLATE, [-0.52, 0.52], [-PORCH.deep, 0.06]),
];
