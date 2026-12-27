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
    // Let an arm straighten gradually instead of snapping straight at full reach.
    const spare = long ** 2 - apart ** 2;
    const slack = Math.sqrt((spare + Math.hypot(spare, 860)) / 2) * 0.62 * bow;
    const out = (share: number): Point => [
        from[0] + dx * share - (dy / apart) * slack,
        from[1] + dy * share + (dx / apart) * slack,
    ];
    return `M${to(from)}C${to(out(0.25), out(0.75), end)}`;
}
const limb = (path: string, width: number): Stroke => ({ path, line: INK, width });

const SHOE: readonly Stroke[] = [
    {
        path: 'M-16 -5C-34 8 -32 28 -15 30Q9 35 48 30C87 25 70 -22 39 -18Q22 -17 10 1Z',
        fill: GOLD,
        line: INK,
        width: LINE,
    },
    { path: 'M8 4Q18 -2 27 9M-24 21Q-3 30 48 24Q61 22 66 14', line: INK, width: 2.6 },
    {
        path: 'M-13 -9C-6 -14 8 -14 13 -8C16 -2 12 3 4 4C-4 5 -14 4 -16 -2C-16 -5 -15 -7 -13 -9Z',
        fill: GOLD,
        line: INK,
        width: LINE,
    },
];
const SHORTS: readonly Stroke[] = [
    {
        path: 'M-39 -38Q-7 -20 37 -34 C52 -25 55 -4 49 15 L53 23 Q41 31 15 28 Q-4 39 -43 33 L-41 26 C-55 10 -53 -20 -39 -38Z',
        fill: RED,
        line: INK,
        width: LINE,
    },
    { path: 'M12 29Q16 24 15 15M-40 27Q-17 31 4 25', line: INK, width: 2.6 },
    {
        path: 'M11 -20C24 -20 23 11 12 11C-2 11 -3 -20 11 -20ZM36 -21C46 -22 49 6 39 7C28 8 26 -20 36 -21Z',
        fill: CREAM,
        line: INK,
        width: 2.6,
    },
];

const shoe = ({ at, lift }: Foot): Part => ({ at, angle: -lift * TURN, strokes: SHOE });
const [ARM, LEG] = [106, 82];

function arm(from: Point, { at, angle, bow, grip }: Hand, near = false): readonly Part[] {
    // Draw the near elbow out to the left as the fist crosses the chest.
    // The usual perpendicular bow would flip above the shoulder on the way down.
    const path =
        near && grip === 'fist'
            ? `M${to(from)}C${to([from[0] - 46, from[1] - 8], [at[0] - 18, at[1] + 36], at)}`
            : hose(from, at, ARM, bow);
    return [flat([limb(path, 17)]), { at, angle: angle * TURN, strokes: HANDS[grip] }];
}

function baton({ far: { at, angle }, baton: points, flight = [0, 0], spin = 0 }: Pose): Part {
    const palm = angle * TURN;
    return {
        at: [at[0] + Math.cos(palm) * 18 + flight[0], at[1] + Math.sin(palm) * 18 + flight[1]],
        angle: (points + spin) * TURN,
        strokes: [
            ...(flight[1] < -36
                ? [{ path: 'M73 -13Q70 -23 62 -31M-19 13Q-16 23 -9 30', line: INK, width: 2.6 }]
                : []),
            { path: 'M-20 0L74 0', line: INK, width: 7 },
            { path: 'M-14 0L70 0', line: CREAM, width: 2.8 },
        ],
    };
}

function torso({ hips: [hx, hy], neck: [nx, ny] }: Pose): Part {
    const path = `M${to([nx - 13, ny - 8])}C${to([nx - 45, ny + 14], [hx - 52, hy - 48], [hx - 41, hy - 18])}L${to([hx + 41, hy - 18])}C${to([hx + 50, hy - 48], [nx + 36, ny + 14], [nx + 15, ny - 8])}Z`;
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
        baton(pose),
        ...arm(from(neck, 20, 12), far),
        flat([limb(hose(from(hips, -18, 28), nearFoot.at, LEG, -0.5), 17)]),
        shoe(nearFoot),
        torso(pose),
        { at: hips, angle: ((neck[0] - hips[0] + 2) / 72) * 0.25, strokes: SHORTS },
        { at: pose.head, angle: pose.tilt * TURN, strokes: headStrokes(pose) },
        ...arm(from(neck, -20, 14), near, true),
    ];
}
