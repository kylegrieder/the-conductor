import { conduct, dance, ease, greet, idle, type Act } from './acts';
import { blend, type Pose } from './pose';

export interface Direction {
    readonly act: Act;
    // The average wait in minutes, which sets the tempo.
    readonly average: number;
    readonly calm: boolean;
}

// Seconds from the pose he is in to the act that he takes up.
export const CHANGE = 0.38;
// Quiet parks are conducted slowly, and busy ones briskly.
export const beatsPerSecond = (average: number): number =>
    Math.min(Math.max(1.55 + average / 45, 1.55), 2.9);

// Calm visitors see him stand still.
const STILL = idle(0);

// Moves from one act to another without a jump, whatever he was in the middle of.
export function createPerformer() {
    let act: Act = 'idle';
    let [since, beats, changing] = [0, 0, 1];
    let shown = STILL;
    let left = shown;

    const pose = (): Pose => {
        if (act === 'conduct') return conduct(since, beats);
        if (act === 'dance') return dance(since, beats);
        return act === 'greet' ? greet(since) : idle(since);
    };
    return {
        move(step: number, direction: Direction): Pose {
            if (direction.calm) return STILL;
            // Finish a throw already in the air, even if an answer arrives mid-spin.
            if (direction.act !== act && shown.spin === undefined) {
                act = direction.act;
                left = shown;
                since = beats = changing = 0;
            }
            since += step;
            beats += step * beatsPerSecond(direction.average);
            changing = Math.min(changing + step / CHANGE, 1);
            shown = blend(left, pose(), ease(changing));
            return shown;
        },
    };
}
