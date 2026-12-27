import timing from '../../../studies/willie/timing.json';
import type { Act } from '../mickey/acts';
import { beatsPerSecond, type Direction } from '../mickey/performer';

const FRAMES_PER_SECOND = timing.fps;
const DRAWN_FOR_BEATS = 2;
const RESTING = 1;

const exposed = (holds: readonly (readonly number[])[]): readonly number[] =>
    holds.flatMap(([cel = RESTING, frames = 1]) => Array<number>(frames).fill(cel));

const SHEETS: Readonly<Record<Act, readonly number[]>> = {
    conduct: exposed(timing.holds),
    // Until he has performances of his own for these, he borrows drawings from the first.
    idle: exposed([
        [1, 130],
        [2, 20],
        [3, 2],
        [1, 88],
    ]),
    greet: exposed([
        [20, 2],
        [21, 14],
        [22, 32],
    ]),
    dance: exposed([
        [22, 6],
        [21, 4],
        [22, 4],
        [20, 2],
    ]),
};

export interface Playback {
    // Answers with the number of the cel to show.
    move(step: number, direction: Direction): number;
}

export function createPlayback(): Playback {
    let act: Act = 'idle';
    let frame = 0;
    return {
        move(step, direction) {
            if (direction.calm) return RESTING;
            if (direction.act !== act) {
                act = direction.act;
                frame = 0;
            } else {
                const tempo =
                    act === 'conduct' ? beatsPerSecond(direction.average) / DRAWN_FOR_BEATS : 1;
                frame += step * FRAMES_PER_SECOND * tempo;
            }
            const sheet = SHEETS[act];
            // A sliver more, so that adding up frames never falls just short of one.
            return sheet[Math.floor(frame + 1e-6) % sheet.length] ?? RESTING;
        },
    };
}
