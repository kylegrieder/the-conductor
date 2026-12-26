import type { Vec3 } from '../astronomy';
import { createRandom } from '../random';

export interface Direction {
    // The average wait in minutes, which sets the tempo.
    readonly average: number;
    readonly watching: boolean;
    readonly talking: boolean;
    readonly raise: number;
    readonly calm: boolean;
}

export interface Pose {
    readonly turn: number;
    readonly body: { readonly x: number; readonly lift: number; readonly tilt: number };
    readonly squash: number;
    readonly head: { readonly pitch: number; readonly yaw: number; readonly roll: number };
    readonly look: readonly [x: number, y: number];
    readonly blink: number;
    readonly mouth: number;
    readonly right: Vec3;
    readonly left: Vec3;
    readonly wrists: readonly [right: number, left: number];
    readonly steps: readonly [left: number, right: number];
    readonly tail: number;
}

const FACING_US = 0.42;
const FACING_THE_PARK = 2.55;
const BLINK_EVERY = 3.7;
const BLINK_TIME = 0.14;

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const toward = (from: number, to: number, speed: number, step: number) =>
    mix(from, to, 1 - Math.exp(-step * speed));

// The right hand beats time while the left shapes the phrase, at half the speed.
function handsAt(beat: number, raise: number, motion: number): { right: Vec3; left: Vec3 } {
    const phrase = beat * 0.5;
    return {
        right: [
            mix(-0.85, -1.42 + Math.cos(beat) * 0.26 * motion, raise),
            mix(1.15, 2.2 + Math.abs(Math.sin(beat)) * 0.6 * motion, raise),
            mix(0.25, 0.72 + Math.sin(phrase) * 0.12 * motion, raise),
        ],
        left: [
            mix(0.85, 1.2 + Math.sin(phrase) * 0.16 * motion, raise),
            mix(1.15, 2.12 + Math.sin(phrase + 1) * 0.42 * motion, raise),
            mix(0.25, 0.62, raise),
        ],
    };
}

export function createConductor() {
    const random = createRandom(23);
    let [time, beat, turn, raised, yaw] = [0, 0, 0.5, 1, 0];
    let look: readonly [number, number] = [0, 0];
    let [nextGlance, atPark, mouth] = [0, false, 0.16];

    function glance(watching: boolean, talking: boolean, calm: boolean, step: number): void {
        if (time > nextGlance && !calm) {
            nextGlance = time + 2.2 + random() * 2.6;
            atPark = !atPark;
        }
        const wanted = watching || talking ? 0 : atPark ? 0.55 : -0.34;
        yaw = calm ? wanted : toward(yaw, wanted, 4, step);
        look = [
            toward(look[0], atPark && !watching && !talking ? 0.75 : -0.25, 5, step),
            toward(look[1], 0.05, 5, step),
        ];
    }

    return {
        move(step: number, { average, watching: wants, talking, raise, calm }: Direction): Pose {
            const motion = calm ? 0 : 1;
            const watching = wants && !talking;
            time += step;
            beat += step * (0.9 + average / 45) * 1.9 * motion;
            const goal = watching ? FACING_THE_PARK : FACING_US;
            turn = calm ? goal : toward(turn, goal, 3.4, step);
            raised = calm ? raise : toward(raised, raise, 5, step);
            glance(watching, talking, calm, step);
            const blinking = time % BLINK_EVERY;
            const closing = Math.abs(blinking - BLINK_TIME / 2) / (BLINK_TIME / 2);
            // Two beats out of step look like words rather than chewing.
            const words = 0.2 + 0.13 * Math.sin(time * 17) + 0.07 * Math.sin(time * 27);
            const open = talking && !calm ? words : 0.16 + 0.05 * Math.sin(beat);
            mouth = toward(mouth, open, talking ? 30 : 12, step);
            const wrist = Math.sin(beat + 0.8) * 0.24 * motion;
            const lift = (from: number) => motion * Math.max(0, Math.sin(beat + from)) * 0.13;
            const squash = 1 + 0.035 * Math.sin(beat * 2) * motion;
            return {
                turn,
                squash,
                body: {
                    x: Math.sin(beat) * 0.07 * motion,
                    lift: (squash - 1) * 0.4,
                    tilt: -Math.sin(beat) * 0.055 * motion,
                },
                head: {
                    pitch: -0.06 + Math.sin(beat * 2 + 0.5) * 0.05 * motion,
                    yaw,
                    roll: Math.sin(beat) * 0.09 * motion,
                },
                look,
                blink: blinking < BLINK_TIME && !calm ? closing : 1,
                mouth,
                ...handsAt(beat, raised, motion),
                wrists: [wrist - 0.05, Math.sin(beat * 0.5 + 0.8) * 0.2 * motion + 0.28],
                steps: [lift(Math.PI), lift(0)],
                tail: Math.sin(beat * 0.7) * 0.25 * motion,
            };
        },
    };
}
export type Conductor = ReturnType<typeof createConductor>;
