import { blend, type Point, type Pose } from './pose';

export type Act = 'idle' | 'conduct' | 'dance' | 'greet';

const TURN = Math.PI * 2;
const wave = (seconds: number, round: number, late = 0) =>
    Math.sin((seconds / round - late) * TURN);
const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
export const ease = (value: number): number => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
};
// Rises to one and falls back between two moments, with time to settle at either end.
const during = (now: number, from: number, to: number, settle: number) =>
    ease((now - from) / settle) * ease((to - now) / settle);

const HIPS: Point = [196, 254];
const NECK: Point = [194, 184];
const HEAD: Point = [198, 127];
const [NEAR_FOOT, FAR_FOOT]: readonly [Point, Point] = [
    [151, 334],
    [233, 326],
];
const moved = ([x, y]: Point, dx: number, dy: number): Point => [x + dx, y + dy];

const BLINKS = { round: 11.4, at: [2.6, 6.1, 6.42, 9.7], seconds: 0.19 } as const;
function lidsAt(seconds: number): number {
    const now = seconds % BLINKS.round;
    const shut = BLINKS.at.map((at) => 1.7 - Math.abs((now - at) / BLINKS.seconds - 0.5) * 3.4);
    return clamp(Math.max(...shut));
}

// Between long spells of just standing there, he looks about, taps a toe or rocks on his heels.
const SPELL = 26;
export function idle(seconds: number): Pose {
    const now = seconds % SPELL;
    const breath = (1 - Math.cos((seconds / 3.6) * TURN)) / 2;
    const lean = 3.5 * wave(seconds, 13);
    const glance = during(now, 4, 7.2, 0.35);
    const viewer = during(now, 9.5, 12.5, 0.4);
    const tapping = during(now, 14, 17.2, 0.3);
    const rocking = during(now, 20, 24, 0.7);
    const tap = tapping * Math.max(0, wave(now - 14, 0.42)) * 0.055;
    const rock = rocking * wave(now - 20, 1.35);
    const up = breath * 2.6 + Math.max(rock, 0) * 5;
    const sway = lean + rock * 5;
    const swing = 1.6 * wave(seconds, 3.6, 0.2) + rock * 5;
    return {
        hips: moved(HIPS, lean * 0.9 + rock * 2, -Math.max(rock, 0) * 5),
        neck: moved(NECK, sway, -up),
        head: moved(HEAD, sway * 1.25 + glance * 3, -up * 1.25),
        tilt: 0.004 * wave(seconds, 9.1) + glance * 0.012 - viewer * 0.014,
        turn: viewer,
        look: [glance * 0.9 - viewer * 0.55 + 0.15 * wave(seconds, 17), -glance * 0.5],
        lids: lidsAt(seconds),
        mouth: 0.28 + viewer * 0.42,
        near: {
            at: [126 + sway * 0.7 - swing, 258 - up * 0.6],
            angle: 0.29 + swing * 0.004,
            bow: 0.8,
            grip: 'loose',
        },
        far: {
            at: [263 + sway * 0.7 + swing * 0.7, 254 - up * 0.6],
            angle: 0.225 - swing * 0.004,
            bow: -0.8,
            grip: 'fist',
        },
        baton: 0.08 + swing * 0.003,
        nearFoot: { at: moved(NEAR_FOOT, 0, 0), lift: Math.max(-rock, 0) * 0.03 },
        farFoot: { at: moved(FAR_FOOT, 0, 0), lift: tap + Math.max(-rock, 0) * 0.03 },
        tail: 0.6 * wave(seconds, 5.2),
    };
}

// The path of a baton that beats four in a bar: down, across, out and up.
const BEATS: readonly Point[] = [
    [284, 212],
    [279, 192],
    [294, 182],
    [299, 136],
];
function batonAt(beat: number): Point {
    const [i, share] = [Math.floor(beat) % 4, beat % 1];
    const [from, to] = [BEATS[(i + 3) % 4] ?? HEAD, BEATS[i] ?? HEAD];
    // It lands on each beat and springs away from it.
    const t = share ** 1.6;
    const bounce = Math.sin(share * Math.PI) * 14;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - bounce];
}

// Beats are counted from when he starts, and there are two to a second in a park of average waits.
function beatTime(seconds: number, beats: number): Pose {
    const bounce = Math.abs(Math.sin(beats * Math.PI));
    const side = Math.sin(beats * Math.PI);
    const stick = batonAt(beats + 1);
    const swell = Math.sin((beats / 8) * TURN);
    return {
        hips: moved(HIPS, side * 5, 5 - bounce * 6),
        neck: moved(NECK, side * 7, 5 - bounce * 9),
        head: moved(HEAD, side * 9, 6 - bounce * 11),
        tilt: side * 0.018,
        turn: 0,
        look: [0.75 + side * 0.2, -0.25],
        lids: Math.max(lidsAt(seconds), swell > 0.85 ? 1 : 0),
        mouth: 0.25 + bounce * 0.2,
        near: {
            at: [87 + swell * 8, 178 - swell * 30 - bounce * 9],
            angle: -0.3 + swell * 0.03 + side * 0.03,
            bow: 1,
            grip: 'open',
        },
        far: { at: stick, angle: -0.08 + (stick[1] - 170) * 0.0012, bow: 0.9, grip: 'fist' },
        baton: -0.17 + (stick[0] - 290) * 0.0011 + (stick[1] - 170) * 0.0014,
        nearFoot: { at: moved(NEAR_FOOT, 0, 0), lift: Math.max(-side, 0) * 0.05 },
        farFoot: { at: moved(FAR_FOOT, 0, 0), lift: Math.max(side, 0) * 0.05 },
        tail: Math.sin(beats * Math.PI + 0.8),
    };
}

// How wide his mouth is while he speaks, which never settles into a pattern.
const speaking = (seconds: number): number =>
    clamp(0.42 + 0.42 * wave(seconds, 0.29) + 0.3 * wave(seconds, 0.47, 0.3));

// He tells his fact and struts on the spot, one knee and then the other, with his elbows swinging against them.
export function dance(seconds: number, beats: number): Pose {
    const step = Math.sin(beats * Math.PI);
    const [nearUp, farUp] = [Math.max(step, 0) ** 0.8, Math.max(-step, 0) ** 0.8];
    const hop = Math.abs(step) * 9;
    const swing = Math.sin(beats * Math.PI - 0.5);
    return {
        hips: moved(HIPS, -step * 7, 4 - hop * 0.7),
        neck: moved(NECK, -step * 11, 4 - hop),
        head: moved(HEAD, -step * 8 + 3, 5 - hop * 1.2),
        tilt: -step * 0.03,
        turn: 0.35,
        look: [0.1, 0],
        lids: lidsAt(seconds),
        mouth: speaking(seconds),
        near: {
            at: [91 + swing * 10, 202 - swing * 24],
            angle: -0.36 + swing * 0.06,
            bow: 1,
            grip: 'open',
        },
        far: {
            at: [294 + swing * 4, 208 + swing * 18],
            angle: -0.12 + swing * 0.09,
            bow: 0.9,
            grip: 'fist',
        },
        baton: -0.165 + swing * 0.016,
        nearFoot: {
            at: moved(NEAR_FOOT, nearUp * 20 - farUp * 4, -nearUp * 34),
            lift: -nearUp * 0.05,
        },
        farFoot: { at: moved(FAR_FOOT, farUp * 22, -farUp * 32), lift: farUp * 0.06 },
        tail: swing,
    };
}

// He turns to whoever is there and waves.
export function greet(seconds: number): Pose {
    const waving = wave(seconds, 0.46);
    const bob = Math.abs(wave(seconds, 0.92)) * 4;
    const rest = idle(seconds);
    return {
        ...rest,
        hips: moved(HIPS, 3, -bob * 0.4),
        neck: moved(NECK, 4, -bob),
        head: moved(HEAD, 8, -bob * 1.2),
        tilt: 0.025 + waving * 0.005,
        turn: 1,
        look: [-0.35, 0],
        lids: lidsAt(seconds),
        mouth: 0.75,
        near: {
            at: [80 + waving * 14, 148 - bob],
            angle: -0.25 + waving * 0.05,
            bow: 1,
            grip: 'open',
        },
        tail: wave(seconds, 0.92),
    };
}

// The opening business runs on its own clock so gravity doesn't follow the queue length.
// Frame, hip shift, compression, head x/y, tilt, free wrist x/y, stick wrist x/y,
// palm rotation, baton angle, eyelids, smile, lifted heel. Frames are at 24 fps.
const keys = [
    [0, 0, 0, 198, 127, 0, 126, 258, 263, 254, 0.225, 0.08, 0, 0.28, 0],
    [9, -10, 3, 179, 136, -0.026, 115, 215, 261, 223, 0.08, -0.13, 0, 0.55, 0],
    [13, -14, 14, 176, 151, 0.042, 112, 233, 264, 251, 0.11, -0.05, 1, 0.12, 0],
    [18, 3, -8, 181, 122, -0.055, 89, 195, 300, 181, -0.055, -0.21, 0, 0.68, 0],
    [23, 6, -5, 180, 125, -0.067, 67, 191, 298, 172, -0.044, -0.21, 0, 0.48, 0.028],
    [29, 1, 1, 167, 137, -0.083, 75, 217, 293, 199, -0.05, -0.21, 0, 0.14, 0.045],
    [35, 0, -3, 171, 130, -0.065, 73, 202, 296, 187, -0.045, -0.21, 0, 0.12, 0.018],
    [40, 4, -8, 182, 122, -0.043, 82, 190, 300, 181, -0.055, -0.21, 0, 0.46, 0],
    [45, 12, 15, 219, 153, 0.052, 104, 214, 286, 247, 0.04, -0.08, 1, 0.76, 0],
    [53, -6, -6, 185, 123, -0.023, 80, 139, 276, 152, -0.095, -0.26, 0, 0.92, 0.04],
    [58, -4, -3, 189, 127, -0.016, 85, 149, 278, 161, -0.09, -0.25, 0, 0.75, 0.02],
] as const;

function key([
    ,
    dx,
    down,
    x,
    y,
    tilt,
    lx,
    ly,
    rx,
    ry,
    palm,
    baton,
    lids,
    mouth,
    lift,
]: (typeof keys)[number]): Pose {
    return {
        ...idle(0),
        hips: [196 + dx, 254 + down],
        neck: [(x + 196 + dx) / 2, 184 + down],
        head: [x, y],
        tilt,
        near: { at: [lx, ly], angle: -0.34 + tilt, bow: 1, grip: 'open' },
        far: { at: [rx, ry], angle: palm, bow: 0.95, grip: 'fist' },
        baton,
        lids,
        mouth,
        nearFoot: { at: NEAR_FOOT, lift },
        tail: -down / 14,
    };
}
const poses = keys.map(key);
export function conduct(seconds: number, beats: number): Pose {
    const frame = seconds * 24;
    const end = keys.at(-1)![0];
    if (frame >= end + 10) return beatTime(seconds, beats);
    const i = keys.findIndex(([at]) => at >= frame);
    if (i < 0) return blend(poses.at(-1)!, beatTime(seconds, beats), ease((frame - end) / 10));
    const j = Math.max(0, i - 1);
    const pose = blend(
        poses[j]!,
        poses[i]!,
        i === 0 ? 0 : ease((frame - keys[j]![0]) / (keys[i]![0] - keys[j]![0])),
    );
    const t = clamp((frame - 18) / 22);
    const rise = 4 * t * (1 - t);
    const look: Point = [0.86, -ease((frame - 12) / 5) * ease((43 - frame) / 8)];
    if (t === 0 || t === 1) return { ...pose, look };
    const spin = t * 2;
    const angle = (pose.baton + spin) * TURN;
    // Rotate around the balance point, not the wrist. Both ends of the arc meet the fist.
    const center: Point = [
        300 + 18 * Math.cos(-0.055 * TURN) + 27 * Math.cos(-0.21 * TURN),
        181 + 18 * Math.sin(-0.055 * TURN) + 27 * Math.sin(-0.21 * TURN) - 82 * rise,
    ];
    return {
        ...pose,
        look,
        spin,
        surprise: during(frame, 22, 38, 4),
        far: { ...pose.far, grip: rise > 0.25 ? 'open' : 'fist' },
        flight: [
            center[0] -
                27 * Math.cos(angle) -
                pose.far.at[0] -
                18 * Math.cos(pose.far.angle * TURN),
            center[1] -
                27 * Math.sin(angle) -
                pose.far.at[1] -
                18 * Math.sin(pose.far.angle * TURN),
        ],
    };
}
