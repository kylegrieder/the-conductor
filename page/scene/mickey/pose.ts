// Places are in the units of his sheet, where he stands facing right and y points down.
export type Point = readonly [x: number, y: number];
export type Grip = 'loose' | 'fist' | 'open';

export interface Hand {
    readonly at: Point;
    // Which way his fingers point, in turns clockwise from the right.
    readonly angle: number;
    // Which side the arm bows out to, from -1 to 1.
    readonly bow: number;
    readonly grip: Grip;
}

export interface Foot {
    readonly at: Point;
    // How far the toe is lifted, in turns.
    readonly lift: number;
}

export interface Pose {
    readonly hips: Point;
    readonly neck: Point;
    readonly head: Point;
    // How far the head leans, in turns.
    readonly tilt: number;
    // How far his face has come round to the viewer, from 0 to 1.
    readonly turn: number;
    readonly look: Point;
    readonly lids: number;
    readonly mouth: number;
    readonly near: Hand;
    readonly far: Hand;
    // Which way the baton in his far hand points, in turns clockwise from the right.
    readonly baton: number;
    readonly flight?: Point;
    readonly spin?: number;
    readonly surprise?: number;
    readonly nearFoot: Foot;
    readonly farFoot: Foot;
    readonly tail: number;
}

export const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
export const between = (a: Point, b: Point, share: number): Point => [
    mix(a[0], b[0], share),
    mix(a[1], b[1], share),
];
const hand = (a: Hand, b: Hand, share: number): Hand => ({
    at: between(a.at, b.at, share),
    angle: mix(a.angle, b.angle, share),
    bow: mix(a.bow, b.bow, share),
    grip: share < 0.5 ? a.grip : b.grip,
});
const foot = (a: Foot, b: Foot, share: number): Foot => ({
    at: between(a.at, b.at, share),
    lift: mix(a.lift, b.lift, share),
});

export function blend(a: Pose, b: Pose, share: number): Pose {
    if (share <= 0) return a;
    if (share >= 1) return b;
    const number = (key: 'tilt' | 'turn' | 'lids' | 'mouth' | 'baton' | 'tail') =>
        mix(a[key], b[key], share);
    return {
        hips: between(a.hips, b.hips, share),
        neck: between(a.neck, b.neck, share),
        head: between(a.head, b.head, share),
        look: between(a.look, b.look, share),
        tilt: number('tilt'),
        turn: number('turn'),
        lids: number('lids'),
        mouth: number('mouth'),
        baton: number('baton'),
        flight: between(a.flight ?? [0, 0], b.flight ?? [0, 0], share),
        spin: mix(a.spin ?? 0, b.spin ?? 0, share),
        surprise: mix(a.surprise ?? 0, b.surprise ?? 0, share),
        tail: number('tail'),
        near: hand(a.near, b.near, share),
        far: hand(a.far, b.far, share),
        nearFoot: foot(a.nearFoot, b.nearFoot, share),
        farFoot: foot(a.farFoot, b.farFoot, share),
    };
}
