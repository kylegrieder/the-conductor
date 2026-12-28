import type { Point } from '../../page/scene/mickey/reel';

// A point in each patch, by drawing, where the tracing took the wall behind him for his face.
export const GAPS: ReadonlyMap<number, readonly Point[]> = new Map([
    [
        4,
        [
            [362, 174],
            [399, 277],
        ],
    ],
    [16, [[347, 155]]],
    [18, [[324, 102]]],
    [19, [[339, 96]]],
    [24, [[338, 98]]],
    [25, [[332, 96]]],
    [35, [[381, 178]]],
    [36, [[378, 180]]],
    [37, [[373, 173]]],
    [38, [[368, 175]]],
    [40, [[360, 147]]],
    [47, [[362, 163]]],
    [57, [[363, 167]]],
]);
