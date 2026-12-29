import { BoxGeometry, CircleGeometry, PlaneGeometry } from 'three';

import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox } from './boxes';
import type { Pieces, Put } from './pieces';
import { addTimber, alongLine, type Line } from './timber';

const BOARDS = '#4b3027';
const FENCE = 0.27;
const [WIDE, TALL, FOOT] = [0.44, 0.21, 0.09];

// A spot of colour by where it lies on the picture, and how big it is.
type Dab = readonly [x: number, y: number, size: number, colour: string];
interface Picture {
    readonly sky: string;
    readonly ground: string;
    readonly dabs: readonly Dab[];
    readonly words: string;
    readonly wordColour: string;
    readonly across: number;
    readonly high: number;
}

const PICTURES: readonly Picture[] = [
    // Up, with its balloons
    {
        sky: '#4aa3d8',
        ground: '#3f8f5a',
        dabs: [
            [-0.17, 0.05, 0.026, '#e2473a'],
            [-0.13, 0.07, 0.026, '#f2c230'],
            [-0.09, 0.05, 0.026, '#e8772e'],
            [-0.15, 0.015, 0.026, '#7a4fb0'],
            [-0.105, 0.01, 0.026, '#4fb56a'],
            [-0.125, -0.05, 0.016, '#f0dcb0'],
        ],
        words: 'ADVENTURE',
        wordColour: '#ffd23c',
        across: 0.08,
        high: 0.02,
    },
    // WALL·E and EVE, by the pier at sunset
    {
        sky: '#33346e',
        ground: '#8a3f5c',
        dabs: [
            [0.15, 0, 0.055, '#f08a34'],
            [0.15, 0, 0.032, '#ffd25a'],
            [-0.14, 0.03, 0.04, '#f2f5fa'],
            [-0.14, -0.035, 0.034, '#e2e8f2'],
            [-0.14, 0.035, 0.022, '#20243a'],
            [-0.06, -0.055, 0.022, '#d99a2c'],
        ],
        words: 'SPECIAL',
        wordColour: '#ffd23c',
        across: 0.02,
        high: 0.045,
    },
    // Finding Nemo's sea lions on their rock
    {
        sky: '#7cc9dc',
        ground: '#1f7f98',
        dabs: [
            [-0.02, -0.035, 0.034, '#6b5138'],
            [0, 0.01, 0.018, '#7d6044'],
            [0.09, -0.02, 0.034, '#4a4038'],
            [0.12, 0.02, 0.018, '#5a4e44'],
            [-0.14, -0.05, 0.028, '#3e6a5a'],
        ],
        words: 'KEEP CLEAN',
        wordColour: '#f6faf6',
        across: -0.04,
        high: 0.05,
    },
    // Coco's musicians
    {
        sky: '#4a2560',
        ground: '#b8482e',
        dabs: [
            [-0.15, -0.045, 0.026, '#f4ead6'],
            [-0.09, -0.04, 0.026, '#e8892c'],
            [-0.03, -0.045, 0.026, '#f4ead6'],
            [0.03, -0.035, 0.028, '#d8404a'],
            [0.09, -0.045, 0.026, '#f4ead6'],
            [0.15, -0.04, 0.026, '#3f9fa8'],
        ],
        words: 'DIVERSION',
        wordColour: '#ffc83a',
        across: 0,
        high: 0.035,
    },
];

interface Spot {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly turn: number;
}

function addPicture(pieces: Pieces, { x, y, z, turn }: Spot, picture: Picture): void {
    const put: Put = pieces.group(x, z, 1, { turn, base: y });
    const middle = FOOT + TALL / 2;
    const [half, out] = [WIDE / 2, 0.022];
    addBox(put, '#f2efe6', [-half, half], [FOOT, FOOT + TALL], [0, 0.02]);
    put(new PlaneGeometry(WIDE - 0.03, TALL - 0.03), picture.sky, [0, middle, out]);
    put(new PlaneGeometry(WIDE - 0.03, 0.05), picture.ground, [0, FOOT + 0.04, out + 0.001]);
    picture.dabs.forEach(([across, up, size, colour], i) =>
        put(new CircleGeometry(size, 9), colour, [across, middle + up, out + 0.002 + i * 0.0006]),
    );
    const board = { x, z, turn, across: picture.across, out: out + 0.007 };
    addWords(pieces, board, picture.words, {
        gap: 0.026,
        base: y + middle + picture.high - 0.015,
        colour: picture.wordColour,
        flat: true,
    });
    for (const across of [-0.14, 0, 0.14]) {
        const top = FOOT + TALL + 0.04;
        put(new BoxGeometry(0.006, 0.05, 0.006), '#f2efe6', [across, top - 0.022, 0.01]);
        put(new BoxGeometry(0.022, 0.014, 0.05), '#f2efe6', [across, top, 0.035]);
        put(
            new PlaneGeometry(0.018, 0.034),
            '#ffe0a8',
            [across, top - 0.0075, 0.036],
            (glow) => {
                glow.rotation.x = Math.PI / 2;
            },
            WALL.neon,
        );
    }
}

// Where the pictures hang, at even distances along the last stretch of a fence.
function pictureSpots(line: Line, side: 1 | -1): readonly Spot[] {
    const legs = line.slice(1).map((to, i) => {
        const from = line[i] ?? to;
        return { from, to, long: Math.hypot(to[0] - from[0], to[2] - from[2]) };
    });
    const total = legs.reduce((sum, { long }) => sum + long, 0);
    return PICTURES.flatMap((_, i) => {
        let left = total - (PICTURES.length - i - 0.5) * (WIDE + 0.07);
        const leg = legs.find(({ long }) => (left <= long ? true : ((left -= long), false)));
        if (!leg) return [];
        const { from, to, long } = leg;
        const share = left / long;
        const at = (axis: 0 | 1 | 2) => from[axis] + (to[axis] - from[axis]) * share;
        const [nx, nz] = [((to[2] - from[2]) / long) * side, (-(to[0] - from[0]) / long) * side];
        // Far enough out for its ends to clear the fence where that bends
        const out = 0.035;
        const turn = Math.atan2(nx, nz);
        return [{ x: at(0) + nx * out, y: at(1), z: at(2) + nz * out, turn }];
    });
}

// A tall fence of dark boards that hides backstage, with four painted pictures along it.
export function addBillboards(pieces: Pieces, line: Line, side: 1 | -1): void {
    const put = pieces.group(0, 0);
    alongLine(line, ([ax, ay, az], [bx, by, bz]) => {
        const [low, high] = [ay + FENCE / 2, by + FENCE / 2];
        addTimber(put, BOARDS, [ax, low, az], [bx, high, bz], 0.02, FENCE);
        addTimber(put, '#5d3e32', [ax, ay + FENCE, az], [bx, by + FENCE, bz], 0.035, 0.014);
    });
    pictureSpots(line, side).forEach((spot, i) => {
        const picture = PICTURES[i];
        if (picture) addPicture(pieces, spot, picture);
    });
}
