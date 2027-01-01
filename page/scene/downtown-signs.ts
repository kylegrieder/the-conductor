import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox, type Span } from './boxes';
import { alongWall, type Spot } from './downtown-fronts';
import type { Pieces } from './pieces';

export interface Sign {
    readonly words: string;
    // The wall it hangs on, with the street on the right-hand side.
    readonly from: Spot;
    readonly to: Spot;
    readonly across?: number;
    // How far the board's face stands out from the wall.
    readonly out: number;
    readonly base: number;
    readonly gap: number;
    readonly height: number;
    readonly colour: string;
    readonly board?: string;
    readonly unlit?: true;
}

const [IVORY, NAVY] = ['#d8ccb0', '#1f2a3b'];
const SIGNS: readonly Sign[] = [
    {
        ...{
            words: 'SPLITSVILLE',
            from: [-39.4, -2.8],
            to: [-37.3, -3.39],
            out: 0.13,
        },
        ...{ base: 1.245, gap: 0.14, height: 0.14, colour: '#e8352b', board: '#f3f1ec' },
    },
    {
        ...{ words: 'JAZZ KITCHEN', from: [-41.8, 0.52], to: [-43.8, 0.52], out: 0.05 },
        ...{ base: 0.46, gap: 0.12, height: 0.1, colour: '#ff9a2e', board: '#2b2622' },
    },
    {
        ...{ words: 'PASEO', from: [-36, 2.3], to: [-37.2, 2.2], out: 0.2 },
        ...{ base: 0.43, gap: 0.14, height: 0.11, colour: IVORY, board: '#222226' },
    },
    {
        ...{ words: 'BLACK TAP', from: [-35.9, -1.6], to: [-35.3, -1.1], out: 0.2 },
        ...{ base: 0.43, gap: 0.074, height: 0.068, colour: IVORY, board: NAVY },
    },
    {
        ...{ words: 'PARKSIDE', from: [-53.85, 3.5], to: [-53.85, 5.42], across: 0.22, out: 0.26 },
        ...{ base: 0.52, gap: 0.115, height: 0.105, colour: '#2cc4cf', board: '#2b2d31' },
    },
    {
        ...{ words: 'EARL OF SANDWICH', from: [-55, 9.05], to: [-57.1, 9.05], out: 0.07 },
        ...{ base: 0.45, gap: 0.105, height: 0.09, colour: '#c8262c', board: '#f3f2ed' },
    },
    {
        ...{ words: 'CARNABY', from: [-54, 8.95], to: [-54.95, 8.95], out: 0.06 },
        ...{
            base: 0.455,
            gap: 0.09,
            height: 0.075,
            colour: '#1d2450',
            board: '#f3f2ed',
            unlit: true,
        },
    },
    {
        ...{ words: 'TRADING POST', from: [-55.65, -1.5], to: [-52.95, -1.5], out: 0.09 },
        ...{ base: 0.45, gap: 0.12, height: 0.1, colour: IVORY, board: '#46583e' },
    },
];

export function addSign(pieces: Pieces, sign: Sign): void {
    const { words, from, to, across = 0, out, base, gap, height, colour, board, unlit } = sign;
    const { put } = alongWall(pieces, from, to);
    if (board) {
        const half = (words.length * gap) / 2 + 0.04;
        const tall: Span = [base - 0.035, base + height + 0.035];
        addBox(put, board, [across - half, across + half], tall, [-0.01, out]);
    }
    const turn = Math.atan2(from[1] - to[1], to[0] - from[0]);
    const place = { x: (from[0] + to[0]) / 2, z: (from[1] + to[1]) / 2, turn, across };
    addWords(pieces, { ...place, out: out + 0.008 }, words, {
        ...{ gap, base, colour, height },
        ...(!unlit && { glow: true }),
    });
}

// Bulbs in rows along a gallery or an eave.
export const FESTOONS: readonly (readonly [from: Spot, to: Spot, y: number, out: number])[] = [
    [[-41.85, 0.52], [-43.75, 0.52], 0.4, -0.03],
    [[-41.85, 0.52], [-43.75, 0.52], 0.885, -0.03],
    [[-39.4, -2.8], [-37.3, -3.39], 0.49, 0.12],
    [[-55, 9.05], [-57.1, 9.05], 0.967, 0.05],
];

export function addDowntownSigns(pieces: Pieces, signs = SIGNS): void {
    signs.forEach((sign) => addSign(pieces, sign));
    for (const [from, to, y, out] of FESTOONS) {
        const { put, half } = alongWall(pieces, from, to);
        addBox(put, '#2b2622', [-half, half], [y + 0.008, y + 0.016], [out - 0.004, out + 0.004]);
        const bulbs = Math.round((half * 2) / 0.12);
        for (let i = 0; i < bulbs; i++) {
            const x = -half + ((i + 0.5) * half * 2) / bulbs;
            const [across, up, deep]: readonly Span[] = [
                [x - 0.01, x + 0.01],
                [y - 0.012, y + 0.01],
                [out - 0.01, out + 0.01],
            ];
            if (across && up && deep) addBox(put, '#ffcf7a', across, up, deep, WALL.neon);
        }
    }
}
