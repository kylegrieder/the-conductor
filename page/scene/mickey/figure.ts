import { CREAM, HANDS, INK, LINE, type Stroke } from './hands';
import { headStrokes } from './head';
import type { Foot, Hand, Point, Pose } from './pose';

const [RED, GOLD] = ['#df1f26', '#f3b71f'];
const TURN = Math.PI * 2;

// Strokes in a place of their own on the sheet, turned about where they are fixed.
export interface Part {
    readonly at: Point;
    readonly angle: number;
    readonly strokes: readonly Stroke[];
}
const flat = (strokes: readonly Stroke[]): Part => ({ at: [0, 0], angle: 0, strokes });
const n = (value: number) => value.toFixed(1);
const to = (...points: readonly Point[]) => points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' ');

// A limb with no bones in it, which bows out to one side when its ends come together.
export function hose(from: Point, end: Point, long: number, bow: number): string {
    const [dx, dy] = [end[0] - from[0], end[1] - from[1]];
    const apart = Math.hypot(dx, dy) || 1;
    const slack = Math.sqrt(Math.max(long ** 2 - apart ** 2, 0)) * 0.62 * bow;
    const out = (share: number): Point => [
        from[0] + dx * share - (dy / apart) * slack,
        from[1] + dy * share + (dx / apart) * slack,
    ];
    return `M${to(from)}C${to(out(0.25), out(0.75), end)}`;
}
const limb = (path: string, width: number): Stroke => ({ path, line: INK, width });

const SHOE: readonly Stroke[] = [
    {
        path: 'M-13 -4C-24 4 -30 20 -20 27C-6 32 40 33 55 27C73 17 64 -12 37 -12C25 -12 17 -6 11 1Z',
        fill: GOLD,
        line: INK,
        width: LINE,
    },
    { path: 'M10 1C18 1 26 6 28 14', line: INK, width: 2.6 },
    {
        path: 'M-13 -9C-6 -14 8 -14 13 -8C16 -2 12 3 4 4C-4 5 -14 4 -16 -2C-16 -5 -15 -7 -13 -9Z',
        fill: GOLD,
        line: INK,
        width: LINE,
    },
];
const SHORTS: readonly Stroke[] = [
    {
        path: 'M-39 -30C-20 -40 22 -40 39 -28C54 -6 50 18 43 31C34 39 18 38 8 33C0 43 -26 46 -39 37C-55 16 -54 -10 -39 -30Z',
        fill: RED,
        line: INK,
        width: LINE,
    },
    { path: 'M8 33C8 26 10 21 14 17', line: INK, width: 2.6 },
    {
        path: 'M10 -17C18 -17 20 -3 15 5C11 11 4 9 2 1C0 -8 4 -17 10 -17ZM32 -18C39 -17 40 -5 36 2C32 7 27 5 26 -2C25 -10 27 -18 32 -18Z',
        fill: CREAM,
        line: INK,
        width: 2.6,
    },
];

const shoe = ({ at, lift }: Foot): Part => ({ at, angle: -lift * TURN, strokes: SHOE });
const [ARM, LEG] = [96, 82];

function arm(from: Point, { at, angle, bow, grip }: Hand): readonly Part[] {
    return [
        flat([limb(hose(from, at, ARM, bow), 15)]),
        { at, angle: angle * TURN, strokes: HANDS[grip] },
    ];
}

function baton({ at, angle }: Hand, points: number): Part {
    const palm = angle * TURN;
    return {
        at: [at[0] + Math.cos(palm) * 18, at[1] + Math.sin(palm) * 18],
        angle: points * TURN,
        strokes: [
            { path: 'M-20 0L74 0', line: INK, width: 5.5 },
            { path: 'M-14 0L70 0', line: CREAM, width: 2 },
        ],
    };
}

function torso({ hips: [hx, hy], neck: [nx, ny] }: Pose): Part {
    const path = `M${to([nx - 13, ny - 8])}C${to([nx - 36, ny + 22], [hx - 42, hy - 48], [hx - 41, hy - 18])}L${to([hx + 41, hy - 18])}C${to([hx + 42, hy - 48], [nx + 36, ny + 22], [nx + 15, ny - 8])}Z`;
    return flat([{ path, fill: INK, line: INK, width: 2 }]);
}

function tail({ hips: [x, y], tail: swish }: Pose): Part {
    const tip: Point = [x - 142, y + 34 - swish * 26];
    const path = `M${to([x - 36, y + 14])}C${to([x - 74, y + 26 + swish * 8], [x - 88, y + 74 + swish * 14], tip)}`;
    return flat([limb(path, 4.6)]);
}

// Everything he is made of, from the back to the front.
export function mickeyParts(pose: Pose): readonly Part[] {
    const { hips, neck, near, far, nearFoot, farFoot } = pose;
    const from = ([x, y]: Point, dx: number, dy: number): Point => [x + dx, y + dy];
    return [
        tail(pose),
        flat([limb(hose(from(hips, 24, 26), farFoot.at, LEG, -0.5), 17)]),
        shoe(farFoot),
        baton(far, pose.baton),
        ...arm(from(neck, 20, 12), far),
        flat([limb(hose(from(hips, -18, 28), nearFoot.at, LEG, -0.5), 17)]),
        shoe(nearFoot),
        torso(pose),
        { at: hips, angle: ((neck[0] - hips[0] + 2) / 72) * 0.25, strokes: SHORTS },
        { at: pose.head, angle: pose.tilt * TURN, strokes: headStrokes(pose) },
        ...arm(from(neck, -20, 14), near),
    ];
}
