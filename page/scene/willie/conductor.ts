import type { Mickey } from '../mickey';

export const wantsWillie = (search: string): boolean =>
    new URLSearchParams(search).get('conductor') === 'willie';

// The present Mickey stays until every drawing of the 1928 one is ready, and for good if any cannot be had.
export function createConductor(
    mickey: Mickey,
    load: () => Promise<Mickey>,
    redraw: () => void,
): Mickey {
    let shown = mickey;
    let size: readonly [number, number] | undefined;
    let gone = false;
    load().then(
        (willie) => {
            if (gone) return willie.dispose();
            shown.dispose();
            shown = willie;
            if (size) shown.resize(...size);
            redraw();
        },
        () => undefined,
    );
    return {
        resize(width, height) {
            size = [width, height];
            shown.resize(width, height);
        },
        move: (step, direction, filmed) => shown.move(step, direction, filmed),
        dispose() {
            gone = true;
            shown.dispose();
        },
    };
}
