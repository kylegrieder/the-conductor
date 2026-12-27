import { createRandom } from '../random';
import type { Point } from './cel';

export interface Direction {
    // The average wait in minutes, which sets the tempo.
    readonly average: number;
    readonly watching: boolean;
    readonly talking: boolean;
    readonly raise: number;
    readonly calm: boolean;
}

// Angles are in radians, and lengths in the units of a drawing about 1,100 high.
export interface Pose {
    readonly sway: number;
    readonly dip: number;
    readonly lean: number;
    readonly squash: number;
    readonly nod: number;
    readonly roll: number;
    // How far the ears trail behind the head.
    readonly ears: number;
    // Where his eyes turn, from [-1, 0] for us to [1, -1] for the top of the park.
    readonly look: Point;
    readonly blink: number;
    readonly mouth: number;
    readonly baton: Point;
    readonly free: Point;
    readonly wrists: readonly [baton: number, free: number];
    readonly elbows: readonly [baton: Point, free: Point];
    readonly grip: number;
    readonly spread: number;
    // Which side of the hand the thumb is on, as the hand turns over.
    readonly thumb: number;
    readonly toes: readonly [near: number, far: number];
    readonly tail: number;
}

const TURN = Math.PI * 2;
const BLINK_EVERY = 3.7;
const BLINK_TIME = 0.22;
// How many beats he keeps a hand on his hip, and then how many he waves it.
const [HIP_BEATS, PHRASE_BEATS] = [8, 16];

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const mixPoint = (a: Point, b: Point, share: number): Point => [
    mix(a[0], b[0], share),
    mix(a[1], b[1], share),
];
const toward = (from: number, to: number, speed: number, step: number) =>
    mix(from, to, 1 - Math.exp(-step * speed));
const smooth = (value: number) => {
    const t = Math.min(Math.max(value, 0), 1);
    return t * t * (3 - 2 * t);
};

// Falls onto the beat faster than it rises from it, which gives each stroke its snap.
const stroke = (beat: number) => {
    const angle = beat * TURN;
    return Math.cos(angle + 0.55 * Math.sin(angle));
};

// The baton hand swings to one side and then the other, dropping onto every beat.
function batonAt(beat: number, raise: number, motion: number): { hand: Point; grip: number } {
    const across = Math.sin(beat * Math.PI) * 46 * motion;
    const up: Point = [752 + across, 520 - stroke(beat + 0.5) * 76 * motion];
    // The tip of the baton arrives a little after the hand that swings it.
    const lag = stroke(beat + 0.36) * 0.34 - across * 0.004;
    return { hand: mixPoint([640, 690], up, raise), grip: mix(0.9, 0.28, raise) + lag * motion };
}

function freeHandAt(beat: number, raise: number, motion: number) {
    const bar = ((beat % PHRASE_BEATS) + PHRASE_BEATS) % PHRASE_BEATS;
    const out = smooth((bar - HIP_BEATS) / 1.5) * (1 - smooth((bar - PHRASE_BEATS + 1.5) / 1.5));
    const wave = out * raise * motion;
    const swell = Math.sin(beat * Math.PI);
    const hand = mixPoint([196, 612], [96 - swell * 16, 610 - swell * 46], wave);
    return {
        hand,
        wrist: mix(1.95, -0.55 + swell * 0.28, wave),
        elbow: mixPoint([96, 530], [150, 640], wave),
        spread: mix(0.1, 0.75, wave),
        thumb: mix(-1, 1, wave),
    };
}

function blinkAt(time: number): number {
    const into = (time % BLINK_EVERY) / BLINK_TIME;
    return into < 1 ? Math.abs(into * 2 - 1) : 1;
}

export function createConductor() {
    const random = createRandom(23);
    let [time, beat, raised] = [0, 0, 1];
    let look: Point = [0, 0];
    let [nextGlance, atPark, mouth] = [0, false, 0.6];

    function glance({ watching, talking, calm }: Direction, step: number): void {
        if (time > nextGlance && !calm) {
            nextGlance = time + 1.8 + random() * 2.6;
            atPark = !atPark;
        }
        const wanted: Point = watching ? [1, -1] : talking || !atPark ? [-0.6, 0.1] : [0.7, -0.4];
        const move = (from: number, to: number) => (calm ? to : toward(from, to, 16, step));
        look = [move(look[0], wanted[0]), move(look[1], wanted[1])];
    }

    function speak({ talking, calm }: Direction, step: number): void {
        // Two beats out of step look like words rather than chewing.
        const words = 0.5 + 0.34 * Math.sin(time * 15) + 0.2 * Math.sin(time * 24);
        const open = talking && !calm ? words : 0.62;
        mouth = Math.min(Math.max(toward(mouth, open, talking ? 30 : 8, step), 0.05), 1);
    }

    return {
        move(step: number, direction: Direction): Pose {
            const { average, raise, calm } = direction;
            const motion = calm ? 0 : 1;
            time += step;
            beat += step * (0.75 + average / 90) * motion;
            raised = calm ? raise : toward(raised, raise, 5, step);
            glance(direction, step);
            speak(direction, step);
            const baton = batonAt(beat, raised, motion);
            const free = freeHandAt(beat, raised, motion);
            // Each part follows the one below it a moment later, so that he moves from the hips up.
            const bounce = (late: number) => stroke(beat + 0.5 - late) * motion;
            const swing = (late: number) => Math.sin((beat - late) * Math.PI) * motion;
            return {
                look,
                mouth,
                sway: swing(0) * 16,
                dip: 9 - bounce(0) * 9,
                lean: swing(0.08) * 0.035 + 0.015,
                squash: 1 + bounce(0.05) * 0.022,
                nod: -bounce(0.12) * 9,
                roll: swing(0.2) * 0.055 - bounce(0.12) * 0.02,
                ears: -swing(0.34) * 0.03 + bounce(0.24) * 0.014,
                blink: calm ? 1 : blinkAt(time),
                baton: baton.hand,
                free: free.hand,
                wrists: [0.42 + bounce(0.1) * 0.16, free.wrist],
                elbows: [[610, 690], free.elbow],
                grip: baton.grip,
                spread: free.spread,
                thumb: free.thumb,
                toes: [0, Math.max(0, bounce(0.06)) * 0.17],
                tail: swing(0.5),
            };
        },
    };
}
