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

// Angles are in radians, and lengths in units of a sheet 312 wide and 400 high.
export interface Pose {
    // Which way he faces, from -1 for his right to 1 for the park.
    readonly face: number;
    readonly sway: number;
    readonly lean: number;
    readonly nod: number;
    readonly roll: number;
    readonly squash: number;
    readonly look: Point;
    readonly blink: number;
    readonly mouth: number;
    readonly right: Point;
    readonly left: Point;
    readonly wrists: readonly [right: number, left: number];
    readonly steps: readonly [left: number, right: number];
    readonly tail: number;
}

const MIDDLE = 158;
const BLINK_EVERY = 3.7;
const BLINK_TIME = 0.25;

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const toward = (from: number, to: number, speed: number, step: number) =>
    mix(from, to, 1 - Math.exp(-step * speed));

// The right hand beats time while the left shapes the phrase, at half the speed.
function handsAt(beat: number, raise: number, motion: number): { right: Point; left: Point } {
    const phrase = beat * 0.5;
    return {
        right: [
            mix(MIDDLE - 58, 48 + Math.cos(beat) * 13 * motion, raise),
            mix(236, 146 - Math.abs(Math.sin(beat)) * 40 * motion, raise),
        ],
        left: [
            mix(MIDDLE + 58, 264 + Math.sin(phrase) * 9 * motion, raise),
            mix(236, 156 - Math.sin(phrase + 1) * 26 * motion, raise),
        ],
    };
}

export function createConductor() {
    const random = createRandom(23);
    let [time, beat, raised, face] = [0, 0, 1, 0];
    let look: Point = [0, 0];
    let [nextGlance, atPark, mouth] = [0, false, 0.16];

    function glance(watching: boolean, talking: boolean, calm: boolean, step: number): void {
        if (time > nextGlance && !calm) {
            nextGlance = time + 2.2 + random() * 2.6;
            atPark = !atPark;
        }
        const wanted = talking ? 0.2 : watching ? 1 : atPark ? 0.7 : -0.3;
        const eyes: Point = talking ? [0, 0] : [wanted * 0.9, watching ? -0.8 : 0];
        const move = (from: number, to: number) => (calm ? to : toward(from, to, 9, step));
        face = move(face, wanted);
        look = [move(look[0], eyes[0]), move(look[1], eyes[1])];
    }

    return {
        move(step: number, { average, watching, talking, raise, calm }: Direction): Pose {
            const motion = calm ? 0 : 1;
            time += step;
            beat += step * (0.9 + average / 45) * 1.9 * motion;
            raised = calm ? raise : toward(raised, raise, 5, step);
            glance(watching, talking, calm, step);
            // Two beats out of step look like words rather than chewing.
            const words = 0.45 + 0.35 * Math.sin(time * 17) + 0.2 * Math.sin(time * 27);
            const open = talking && !calm ? words : 0.2 + 0.08 * Math.sin(beat) * motion;
            mouth = Math.max(0, toward(mouth, open, talking ? 30 : 12, step));
            const lift = (from: number) => motion * Math.max(0, Math.sin(beat + from)) * 0.16;
            return {
                face,
                look,
                mouth,
                sway: Math.sin(beat) * 5 * motion,
                lean: Math.sin(beat) * 0.06 * motion,
                nod: Math.sin(beat * 2 + 0.5) * 3 * motion,
                roll: Math.sin(beat) * 0.09 * motion,
                squash: 1 + 0.045 * Math.sin(beat * 2) * motion,
                blink: time % BLINK_EVERY < BLINK_TIME && !calm ? 0 : 1,
                ...handsAt(beat, raised, motion),
                wrists: [
                    Math.sin(beat + 0.8) * 0.35 * motion - 0.05,
                    Math.sin(beat * 0.5 + 0.8) * 0.3 * motion + 0.2,
                ],
                steps: [lift(Math.PI), lift(0)],
                tail: Math.sin(beat * 0.7) * motion,
            };
        },
    };
}
export type Conductor = ReturnType<typeof createConductor>;
