import type { Drawing, Point } from './reel';

// Places on the drawing he rests on, in the film's units, where he faces left.
const HIPS = 268;
const NECK: Point = [292, 184];
const TAIL = { x: 370, y: 232, length: 113 } as const;
// The toe of his far shoe, which taps about its heel.
const TOE = { x: 264, y: 288, length: 31 } as const;
const NEAR_EYE = { x0: 291, x1: 313, y0: 95, y1: 136, lid: 122 } as const;
// All that shows of his far eye is its white, whose place a closed lid takes.
const FAR_EYE = { x0: 259, x1: 280, y0: 86, y1: 125 } as const;
const FAR_LID: readonly (readonly Point[])[] = [
    [
        [276, 87],
        [278, 92],
        [277.5, 102],
        [276.5, 111],
        [273, 122],
        [269, 127],
        [264, 124],
        [260, 121],
        [262.5, 107.5],
        [268, 96.5],
    ],
    [
        [262.5, 114],
        [268, 117.5],
        [274, 117.5],
        [274, 119.5],
        [267.5, 120],
        [262.5, 116.5],
    ],
];

const BREATH = { seconds: 3.8, rise: 4.5 } as const;
const NOD = { seconds: 9.5, angle: 0.022 } as const;
const SWISH = { seconds: 5.2, reach: 15 } as const;
const TAP = { every: 13, from: 8, seconds: 0.42, times: 3, lift: 11 } as const;
const BLINK = { round: 11.4, at: [2.6, 6.1, 6.42, 9.7], seconds: 0.17 } as const;

const clamp = (value: number): number => Math.min(Math.max(value, 0), 1);
const ease = (value: number): number => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
};
const turns = (seconds: number, round: number): number => (seconds / round) * Math.PI * 2;

function lidsShut(seconds: number): number {
    const now = seconds % BLINK.round;
    const since = BLINK.at.map((at) => (now - at) / BLINK.seconds);
    return Math.max(
        0,
        ...since.map((t) => (t > 0 && t < 1 ? Math.min(1, 1.6 - 3.2 * Math.abs(t - 0.5)) : 0)),
    );
}

function toeLift(seconds: number): number {
    const into = (seconds % TAP.every) - TAP.from;
    if (into < 0 || into > TAP.seconds * TAP.times) return 0;
    return TAP.lift * Math.sin((into / TAP.seconds) * Math.PI) ** 2;
}

type Box = Readonly<Record<'x0' | 'x1' | 'y0' | 'y1', number>>;
const within = (outline: readonly Point[], { x0, x1, y0, y1 }: Box): boolean =>
    outline.every(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1);

// Only outlines that are eyes close, so that the edge of his face stays where it is.
function closed(outline: readonly Point[], shut: number): readonly (readonly Point[])[] {
    if (within(outline, FAR_EYE)) return shut > 0.5 ? FAR_LID : [outline];
    if (!within(outline, NEAR_EYE)) return [outline];
    return [outline.map(([x, y]) => [x, y + (NEAR_EYE.lid - y) * shut * 0.88])];
}

// He is held on one drawing, whose outlines are bent a little so that he breathes.
export function restPose(drawing: Drawing, seconds: number): Drawing {
    const breath = (BREATH.rise * (1 - Math.cos(turns(seconds, BREATH.seconds)))) / 2;
    const nod = NOD.angle * Math.sin(turns(seconds, NOD.seconds));
    const swish = SWISH.reach * Math.sin(turns(seconds, SWISH.seconds));
    const [shut, lift] = [lidsShut(seconds), toeLift(seconds)];
    const bend = ([x, y]: Point): Point => {
        const head = nod * ease((NECK[1] + 26 - y) / 60);
        const tail = clamp((x - TAIL.x) / TAIL.length) * ease((y - TAIL.y) / 20);
        const toe = clamp((TOE.x - x) / TOE.length) * ease((y - TOE.y) / 8 + 1);
        const up = breath * ease((HIPS - y) / 90) + swish * tail ** 1.5 + lift * toe;
        return [x - (y - NECK[1]) * head, y + (x - NECK[0]) * head - up];
    };
    return drawing.map((outlines) =>
        outlines
            .flatMap((outline) => (shut > 0 ? closed(outline, shut) : [outline]))
            .map((outline) => outline.map(bend)),
    );
}
