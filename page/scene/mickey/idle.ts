import type { Drawing, Point } from './reel';

// Places on the drawing he rests on, in the film's units, where he faces left.
const HIPS = 268;
const NECK: Point = [292, 184];
const TAIL = { x: 378, y: 240, length: 110 } as const;
// The toe of his far shoe, which taps about its heel.
const TOE = { x: 264, y: 288, length: 31 } as const;
const NEAR_EYE = { x0: 309, x1: 328, y0: 94, y1: 132, lid: 124 } as const;
// His far pupil is a bay in the outline of his face, so its shore moves down as the lid closes.
const FAR_EYE = { x0: 285, x1: 301, y0: 95.5, y1: 119, lid: 121 } as const;

// Half the thickness of a shut lid.
const LID = 2;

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
const holds = ({ x0, x1, y0, y1 }: Box, [x, y]: Point): boolean =>
    x > x0 && x < x1 && y > y0 && y < y1;

// Closes a pupil to one clean line, with the edge above it on one side and the edge below on the other.
function blink(outline: readonly Point[], shut: number): readonly Point[] {
    const near = outline.every((point) => holds(NEAR_EYE, point));
    const eye = near ? NEAR_EYE : FAR_EYE;
    const found = outline.flatMap((point, i) => (holds(eye, point) ? [i] : []));
    if (!shut || !found.length) return outline;
    const across = (i: number) => outline[i]?.[0] ?? 0;
    const tip = found.reduce((a, b) => (across(b) < across(a) ? b : a));
    const back = near ? found.reduce((a, b) => (across(b) > across(a) ? b : a)) : outline.length;
    const between = (i: number) => i > Math.min(tip, back) && i <= Math.max(tip, back);
    const middle = (side: readonly number[]) =>
        side.reduce((sum, i) => sum + (outline[i]?.[1] ?? 0), 0) / (side.length || 1);
    const [one, other] = [found.filter(between), found.filter((i) => !between(i))];
    const sign = middle(one) < middle(other) ? -1 : 1;
    return outline.map((point, i) => {
        if (!holds(eye, point)) return point;
        const edge = LID * (between(i) ? sign : -sign);
        return [point[0], point[1] + (eye.lid + edge - point[1]) * shut];
    });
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
    return drawing.map((outlines, layer) =>
        outlines.map((outline) => (layer === 1 ? blink(outline, shut) : outline).map(bend)),
    );
}
