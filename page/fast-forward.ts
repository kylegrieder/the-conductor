import { SHOW_SPEED } from './shows';
import type { AppState } from './store';

// A day plays thousands of times too fast to see anybody walk, so past this pace the park only hurries.
export function fastForward(playing: AppState['playing'], riding = false): number {
    return playing && !riding ? SHOW_SPEED : 1;
}
