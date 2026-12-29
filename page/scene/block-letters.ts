import { PlaneGeometry, type Object3D } from 'three';

import { WALL } from './architecture';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

type Stroke = readonly [x0: number, y0: number, x1: number, y1: number];

// Plain strokes on a square of one by one, only for the letters that the signs need.
const STROKES: Readonly<Record<string, readonly Stroke[]>> = {
    A: [
        [0, 0, 0.5, 1],
        [1, 0, 0.5, 1],
        [0.2, 0.36, 0.8, 0.36],
    ],
    B: [
        [0, 0, 0, 1],
        [0, 1, 0.8, 1],
        [0.8, 1, 0.8, 0.52],
        [0, 0.52, 1, 0.52],
        [1, 0.52, 1, 0],
        [1, 0, 0, 0],
    ],
    C: [
        [1, 1, 0, 1],
        [0, 1, 0, 0],
        [0, 0, 1, 0],
    ],
    D: [
        [0, 0, 0, 1],
        [0, 1, 0.65, 1],
        [0.65, 1, 1, 0.65],
        [1, 0.65, 1, 0.35],
        [1, 0.35, 0.65, 0],
        [0.65, 0, 0, 0],
    ],
    E: [
        [0, 0, 0, 1],
        [0, 1, 1, 1],
        [0, 0.52, 0.8, 0.52],
        [0, 0, 1, 0],
    ],
    F: [
        [0, 0, 0, 1],
        [0, 1, 1, 1],
        [0, 0.52, 0.8, 0.52],
    ],
    G: [
        [1, 1, 0, 1],
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [1, 0, 1, 0.48],
        [1, 0.48, 0.5, 0.48],
    ],
    H: [
        [0, 0, 0, 1],
        [1, 0, 1, 1],
        [0, 0.5, 1, 0.5],
    ],
    I: [[0.5, 0, 0.5, 1]],
    J: [
        [1, 1, 1, 0],
        [1, 0, 0, 0],
        [0, 0, 0, 0.35],
    ],
    K: [
        [0, 0, 0, 1],
        [0, 0.45, 1, 1],
        [0.3, 0.6, 1, 0],
    ],
    L: [
        [0, 1, 0, 0],
        [0, 0, 1, 0],
    ],
    M: [
        [0, 0, 0, 1],
        [0, 1, 0.5, 0.35],
        [0.5, 0.35, 1, 1],
        [1, 1, 1, 0],
    ],
    N: [
        [0, 0, 0, 1],
        [0, 1, 1, 0],
        [1, 0, 1, 1],
    ],
    O: [
        [0, 0, 0, 1],
        [0, 1, 1, 1],
        [1, 1, 1, 0],
        [1, 0, 0, 0],
    ],
    P: [
        [0, 0, 0, 1],
        [0, 1, 1, 1],
        [1, 1, 1, 0.5],
        [1, 0.5, 0, 0.5],
    ],
    R: [
        [0, 0, 0, 1],
        [0, 1, 1, 1],
        [1, 1, 1, 0.5],
        [1, 0.5, 0, 0.5],
        [0.4, 0.5, 1, 0],
    ],
    S: [
        [1, 1, 0, 1],
        [0, 1, 0, 0.52],
        [0, 0.52, 1, 0.52],
        [1, 0.52, 1, 0],
        [1, 0, 0, 0],
    ],
    T: [
        [0.5, 0, 0.5, 1],
        [0, 1, 1, 1],
    ],
    U: [
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [1, 0, 1, 1],
    ],
    V: [
        [0, 1, 0.5, 0],
        [0.5, 0, 1, 1],
    ],
    W: [
        [0, 1, 0.25, 0],
        [0.25, 0, 0.5, 0.7],
        [0.5, 0.7, 0.75, 0],
        [0.75, 0, 1, 1],
    ],
    X: [
        [0, 0, 1, 1],
        [0, 1, 1, 0],
    ],
    Z: [
        [0, 1, 1, 1],
        [1, 1, 0, 0],
        [0, 0, 1, 0],
    ],
    Y: [
        [0, 1, 0.5, 0.5],
        [1, 1, 0.5, 0.5],
        [0.5, 0.5, 0.5, 0],
    ],
};

export interface Lettering {
    readonly colour: string;
    readonly height: number;
    readonly thick: number;
    // From its front to its back, where that is not as thick as its strokes.
    readonly deep?: number;
    // Lit after dark, as neon is.
    readonly glow?: true;
    // Painted on a board, for words too small for anyone to see their sides.
    readonly flat?: true;
}

// One letter in the plane of its group, with its middle over the origin.
export function addLetter(put: Put, letter: string, base: number, look: Lettering): void {
    const { colour, height, thick, deep = thick, glow, flat } = look;
    const wide = height * 0.72;
    for (const [x0, y0, x1, y1] of STROKES[letter] ?? []) {
        const at = (x: number, y: number) =>
            [(x - 0.5) * wide, base + thick / 2 + y * (height - thick), 0] as const;
        // A little longer than the stroke, so that corners meet without a notch
        const [a, b] = [at(x0, y0), at(x1, y1)];
        const spare = thick / 2 / Math.hypot(b[0] - a[0], b[1] - a[1]);
        const past = (from: typeof a, to: typeof a) =>
            [to[0] + (to[0] - from[0]) * spare, to[1] + (to[1] - from[1]) * spare, 0] as const;
        if (flat) {
            const long = Math.hypot(b[0] - a[0], b[1] - a[1]) + thick;
            const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0] as const;
            const turn = (stroke: Object3D) => {
                stroke.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
            };
            put(new PlaneGeometry(long, thick), colour, middle, turn, glow && WALL.neon);
            continue;
        }
        // An upright timber has its width across the letter, and any other has it through the letter
        const [width, tall] = x0 === x1 ? [thick, deep] : [deep, thick];
        addTimber(put, colour, past(b, a), past(a, b), width, tall, glow && WALL.neon);
    }
}

export interface Board {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    // From that spot to the words' middle, along the board and out from it.
    readonly across?: number;
    readonly out: number;
}
interface Wording {
    readonly gap: number;
    readonly base: number;
    readonly colour: string;
    readonly height?: number;
    readonly glow?: true;
    readonly flat?: true;
}

// Words on a board, read from in front of it.
export function addWords(pieces: Pieces, board: Board, words: string, look: Wording): void {
    const { x, z, turn, across = 0, out } = board;
    const { gap, base, colour, glow, flat, height = gap * 1.15 } = look;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    [...words].forEach((letter, i) => {
        const along = across + (i - (words.length - 1) / 2) * gap;
        const at = [x + cos * along + sin * out, z - sin * along + cos * out] as const;
        const lettering = {
            colour,
            height,
            thick: height * 0.2,
            ...(glow && { glow }),
            ...(flat && { flat }),
        };
        addLetter(pieces.group(...at, 1, { turn }), letter, base, lettering);
    });
}
