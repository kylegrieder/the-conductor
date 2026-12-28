import type { AppState } from '../../store';

type Seen = Pick<AppState, 'facts' | 'panel' | 'telling' | 'asking' | 'intro'>;

const TELLS_FACT = 4;
// Long enough to welcome whoever opens Ask Mickey, before they start to type.
const GREETS = 2;

export interface Attention {
    notice(before: Seen, after: Seen): void;
    move(
        step: number,
        seen: Seen,
        raise: number,
    ): { readonly talking: boolean; readonly performing: boolean };
}

// Works out whether anyone has asked for Mickey, who rests until somebody does.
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
            const conducting = intro === 'opening' && raise > 0.5;
            const performing = conducting || talking > 0 || greeting > 0 || asking;
            return { talking: talking > 0, performing };
        },
    };
}
