type Hints = Readonly<Record<number, readonly [x: number, y: number]>>;

// The drawings, counted from the clip's 69th frame, in the order the loop holds them.
const FIRST = 68;
const TURN = [
    0, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 11, 12, 13, 46, 47, 48, 17, 18, 51, 20, 21, 22, 23,
    24, 57, 26, 59, 28, 29, 30, 31,
];
const BETWEEN = [61, 62, 63];
const SECOND = [
    32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 18, 51, 52, 53, 54, 55,
    24, 25, 26, 27, 28, 29, 30, 31,
].map((drawing) => drawing + 64);
export const REEL: readonly number[] = [...TURN, ...BETWEEN, ...SECOND].map((d) => FIRST + d);

// The rest are places, in film units, where the film leaves no line to go by, by frame.
// Gaps in his outline that open onto the wall.
export const OUTSIDE: Hints = {
    71: [235, 73],
    76: [233, 77],
    85: [258, 71],
    92: [274, 76],
    103: [231, 76],
    117: [262, 65],
    124: [264, 75],
    134: [279, 73],
    166: [273, 67],
};
export const SHORTS: Hints = {
    68: [291, 211],
    69: [296, 215],
    100: [296, 211],
    101: [300, 222],
    102: [302, 222],
    109: [346, 265],
    110: [292, 217],
};
export const BUTTONS: Hints = { 109: [322, 236], 110: [316, 225] };

type Marks<T> = Readonly<Record<number, readonly T[]>>;
// Scratches and smears to clear away, as the corners of boxes.
export const FLAWS: Marks<readonly [x0: number, y0: number, x1: number, y1: number]> = {
    108: [[125, 360, 150, 378]],
    114: [[242, 261, 259, 273]],
    115: [[242, 261, 259, 273]],
    127: [[274, 275, 300, 299]],
};
// Lines that the film has lost, from end to end.
export const LINES: Marks<readonly [ax: number, ay: number, bx: number, by: number, wide: number]> =
    {
        160: [[331, 319, 318, 320, 5]],
        174: [[294, 293, 293, 306, 12]],
    };
