import type { AppState } from '../../store';
import type { Act } from './acts';

type Seen = Pick<AppState, 'facts' | 'panel' | 'telling' | 'asking' | 'intro'>;

const TELLS_FACT = 4;
// Long enough to welcome whoever opens Ask Mickey, before they start to type.
const GREETS = 2.4;

export interface Attention {
    notice(before: Seen, after: Seen): void;
    move(step: number, seen: Seen, raise: number): Act;
}

// Works out what anyone has asked of Mickey, who idles until somebody does.
export function createAttention(): Attention {
    let talking = 0;
    let greeting = 0;
    return {
        notice(before, after) {
            if (after.facts !== before.facts) talking = TELLS_FACT;
            if (after.panel !== before.panel) greeting = GREETS;
        },
        move(step, { telling, panel, asking, intro }, raise) {
            talking = telling ? Math.max(talking - step, 0) : 0;
            greeting = panel === 'ask' ? Math.max(greeting - step, 0) : 0;
            if (talking > 0) return 'dance';
            if (asking || (intro === 'opening' && raise > 0.5)) return 'conduct';
            return greeting > 0 ? 'greet' : 'idle';
        },
    };
}
