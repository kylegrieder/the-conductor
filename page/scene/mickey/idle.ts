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
const SPECK = { x0: 323, x1: 332, y0: 120, y1: 129 } as const;
// The baton crossed his far ear in the film and left a bite out of it.
const EAR = { x: 318, y: 59, wide: 42, high: 41 } as const;
const BITE = { x0: 262, x1: 293, y0: 40, y1: 88 } as const;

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

// Goes round the ear in place of the points within the bite.
function healed(outline: readonly Point[]): readonly Point[] {
    const first = outline.findIndex((point) => holds(BITE, point));
    const last = outline.findLastIndex((point) => holds(BITE, point));
    const [from, to] = [outline[first], outline[last]];
    if (!from || !to || first === last) return outline;
    const angleOf = ([x, y]: Point) => Math.atan2((y - EAR.y) / EAR.high, (EAR.x - x) / EAR.wide);
    const [start, end] = [angleOf(from), angleOf(to)];
    const arc = Array.from({ length: 11 }, (_, i): Point => {
        const angle = start + ((end - start) * i) / 10;
        return [EAR.x - Math.cos(angle) * EAR.wide, EAR.y + Math.sin(angle) * EAR.high];
    });
    return [...outline.slice(0, first), ...arc, ...outline.slice(last + 1)];
}

// Mends what goes unseen while he dances but shows on a drawing that is held.
export function tidied(drawing: Drawing): Drawing {
    return drawing.map((outlines, layer) => {
        if (layer === 0) return outlines.map(healed);
        if (layer !== 1) return outlines;
        return outlines.filter((outline) => !outline.every((point) => holds(SPECK, point)));
    });
}

function blink(outline: readonly Point[], shut: number): readonly Point[] {
    const near = outline.every((point) => holds(NEAR_EYE, point));
    const eye = near ? NEAR_EYE : FAR_EYE;
    return outline.map((point) => {
        if (!holds(eye, point)) return point;
        const [x, y] = point;
        return [x, y + (eye.lid - y) * shut * 0.82];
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
    return tidied(drawing).map((outlines, layer) =>
        outlines.map((outline) => (layer === 1 ? blink(outline, shut) : outline).map(bend)),
    );
}
