import type { Grip } from './pose';

// One shape to ink: filled if it has a fill, and lined if it has a width.
export interface Stroke {
    readonly path: string;
    readonly fill?: string;
    readonly line?: string;
    readonly width?: number;
}

export const INK = '#14110f';
export const CREAM = '#fff6e6';
export const LINE = 3.4;

const lined = (path: string, width = 2.6): Stroke => ({ path, line: INK, width });
const CUFF: Stroke = {
    path: 'M-3 -11C4 -14 8 -10 7 0C8 10 4 14 -3 11C-9 7 -9 -7 -3 -11Z',
    fill: CREAM,
    line: INK,
    width: LINE,
};
const glove = (path: string): Stroke => ({ path, fill: CREAM, line: INK, width: LINE });
// Fingers are drawn as fat lines, all their edges before any of their insides, so that they join.
const fingers = (paths: readonly string[], wide: number): readonly Stroke[] => [
    ...paths.map((path) => ({ path, line: INK, width: wide + LINE * 2 })),
    ...paths.map((path) => ({ path, line: CREAM, width: wide })),
];

// A gloved hand with its wrist at the origin and its fingers toward the right.
export const HANDS: Readonly<Record<Grip, readonly Stroke[]>> = {
    loose: [
        glove(
            'M2 -12C12 -19 24 -17 32 -13C43 -13 48 -8 45 -4C50 -1 50 6 44 8C46 13 40 18 33 15C24 20 10 18 2 12C-3 6 -3 -6 2 -12Z',
        ),
        glove('M9 -13C12 -25 25 -29 29 -21C31 -15 25 -13 21 -9C17 -5 9 -6 9 -13Z'),
        lined('M45 -4C40 -5 36 -5 32 -4M44 8C39 7 35 6 31 6'),
        lined('M12 -1L20 -1M12 6L19 6'),
        CUFF,
    ],
    fist: [
        glove('M2 -13C10 -21 27 -22 33 -12C38 -5 38 7 33 13C26 21 10 20 2 13C-3 6 -3 -6 2 -13Z'),
        lined('M35 -5C29 -7 24 -6 21 -4M36 3C30 1 25 2 21 4M34 11C29 9 25 9 22 11'),
        glove('M7 -13C10 -23 23 -25 27 -17C28 -10 20 -8 14 -8C9 -8 6 -9 7 -13Z'),
        CUFF,
    ],
    open: [
        ...fingers(
            ['M20 -5L43 -21', 'M22 0L49 -2', 'M20 6L43 17', 'M12 -8L15 -29', 'M12 -3L18 3'],
            13.5,
        ),
        { path: 'M2 -10C14 -17 27 -12 28 0C27 13 14 17 2 10Z', fill: CREAM },
        lined('M13 -2L22 -4M13 5L21 5'),
        CUFF,
    ],
};
