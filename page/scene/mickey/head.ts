import { CREAM, INK, LINE, type Stroke } from './hands';
import type { Point, Pose } from './pose';

const TONGUE = '#dd4a41';
const n = (value: number) => value.toFixed(1);
const oval = (x: number, y: number, rx: number, ry: number) =>
    `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 1 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 1 ${n(-rx * 2)} 0Z`;

// A tall black eye with a slice cut out of it, on the side that he looks away from.
function eye(
    [x, y]: Point,
    [rx, ry]: Point,
    [lookX, lookY]: Point,
    lids: number,
): readonly Stroke[] {
    const shut = 1 - lids;
    if (shut < 0.3)
        return [
            {
                path: `M${n(x - rx - 2)} ${n(y + 8)}Q${n(x)} ${n(y + 15)} ${n(x + rx + 2)} ${n(y + 8)}`,
                line: INK,
                width: 3,
            },
        ];
    const [dx, dy] = [lookX * 2, lookY * 2.4];
    const tall = ry * shut;
    const low = y + (ry - tall) * 0.7;
    // It narrows to nothing as he looks across, so that it never flips from side to side.
    const away = Math.min(Math.max((lookX + 0.8) * 4, -1), 1);
    const [cx, cy] = [x + dx, low + dy];
    return [
        { path: oval(cx, cy, rx, tall), fill: INK },
        {
            path: `M${n(cx + away * rx * 0.05)} ${n(cy - tall * 0.22)}L${n(cx + away * (rx + 2))} ${n(cy - tall * 0.62)}L${n(cx + away * (rx + 2))} ${n(cy - tall * 0.02)}Z`,
            fill: CREAM,
        },
    ];
}

// The smile starts above the cheek. Its far corner disappears under the muzzle in profile.
function mouthStrokes(open: number, turn: number, pucker: number): readonly Stroke[] {
    const left = -30 - turn * 5;
    const right = 57 - turn * 16;
    const lip = 10 - turn * 9;
    const bottom = 42 + open * 24;
    const smile = `M${left} ${5 + turn * 14} C${left + 5} 32 ${lip} 58 ${right} ${32 - 12 * turn}`;
    const cheek: Stroke = {
        path: `M${left - 6} ${10 + 14 * turn} Q${left - 4} ${3 + 14 * turn} ${left + 7} ${5 + 14 * turn}`,
        line: INK,
        width: 3.3,
    };
    if (pucker > 0.35)
        return [{ path: oval(lip + 11, 38, 6 + pucker * 3, 5 + pucker * 4), fill: INK }];
    if (open < 0.12) return [{ path: smile, line: INK, width: 3.7 }, cheek];
    const tongue = lip - 5;
    return [
        {
            path: `${smile} C${right - 9} 42 ${lip + 17} ${bottom} ${lip} ${bottom} C${lip - 24} ${bottom} ${left + 4} 29 ${left} ${5 + turn * 14}Z`,
            fill: INK,
            line: INK,
            width: 3,
        },
        cheek,
        ...(open > 0.28
            ? [
                  {
                      path: `M${tongue - 10} ${bottom - 6} Q${tongue - 7} ${bottom - 15} ${tongue + 2} ${bottom - 9} Q${tongue + 10} ${bottom - 13} ${tongue + 17} ${bottom - 4} Q${tongue + 5} ${bottom + 2} ${tongue - 10} ${bottom - 6}`,
                      fill: TONGUE,
                  },
              ]
            : []),
    ];
}

export function headStrokes({ turn, look, lids, mouth, surprise = 0 }: Pose): readonly Stroke[] {
    const x = 19 - turn * 19;
    const jaw = 54 + mouth * 23 + surprise * 2;
    const nose = 71 - 69 * turn ** 1.55;
    const high = -6 + turn * 27;
    const slant = 6 * (1 - turn);
    const brow = x + 5;
    const far = 48 - turn * 13;
    const cheek = -44 - turn * 9;
    const end = 80 - turn * 26;
    const face = `M${cheek} 24 C${cheek - 11} 2 ${cheek + 3} -13 ${x - 38} 0
C${x - 46} -39 ${x - 19} -66 ${brow} -32
C${brow + 12} -55 ${far - 3} -33 ${far} -5
Q${far + 4} ${-2 - turn * 12} ${end - 14 + turn * 9} ${-turn * 7}
C${end + 6} 2 ${end + 6} 35 ${end - 20} 39
C${end - 26 + turn * 12} ${44 + turn * 6} ${x + 18 + turn * 4} ${jaw} ${x - 4 + turn * 4} ${jaw}
C${x - 27 + turn * 6} ${jaw} ${cheek + 6} 39 ${cheek} 24Z`;
    return [
        { path: oval(-72 + turn * 13, -34 - turn * 25, 40, 40), fill: INK },
        { path: oval(26 + turn * 35, -68 + turn * 9, 40, 40), fill: INK },
        { path: oval(-6, -1, 60, 58), fill: INK },
        { path: face, fill: CREAM, line: INK, width: LINE },
        ...eye([x - 11, -9], [7.8, 18 + surprise], look, lids),
        ...eye([x + 13, -12], [6.2 + turn * 1.6, 16 + turn * 2], look, lids),
        ...mouthStrokes(mouth, turn, surprise),
        { path: `M${x - 36} 6 Q${x - 39} -1 ${x - 38} -7`, line: INK, width: 2.7 },
        {
            path: `M${x + 3 - turn * 22} 18 Q${x + 18 - turn * 18} ${-1 + turn * 8} ${nose + 2 + turn * 18} ${2 + turn * 15}`,
            line: INK,
            width: 3.3,
        },

        {
            path: `M${nose - 16} ${high + slant} C${nose - 20} ${high - 15 + slant} ${nose + 17} ${high - 15 - slant} ${nose + 16} ${high - slant} C${nose + 15} ${high + 14 - slant} ${nose - 13} ${high + 15 + slant} ${nose - 16} ${high + slant}Z`,
            fill: INK,
        },
        { path: oval(nose - 3, high - 5, 4, 1.6), fill: CREAM },
    ];
}
