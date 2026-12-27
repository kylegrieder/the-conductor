import type { Mickey } from '../mickey';

export const wantsTopper = (search: string): boolean =>
    new URLSearchParams(search).get('conductor') === 'topper';

// Mickey stays until every one of Topper's drawings is ready, and for good if any cannot be had.
export function createConductor(
    mickey: Mickey,
    load: () => Promise<Mickey>,
    redraw: () => void,
): Mickey {
    let shown = mickey;
    let size: readonly [number, number] | undefined;
    let gone = false;
    load().then(
        (topper) => {
            if (gone) return topper.dispose();
            shown.dispose();
            shown = topper;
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
