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
                path: `M${n(x - rx - 2)} ${n(y + 6)}Q${n(x)} ${n(y + 12)} ${n(x + rx + 2)} ${n(y + 6)}`,
                line: INK,
                width: 3,
            },
        ];
    const [dx, dy] = [lookX * 3, lookY * 3];
    const tall = ry * shut;
    const low = y + (ry - tall) * 0.7;
    // It narrows to nothing as he looks across, so that it never flips from side to side.
    const away = Math.min(Math.max((lookX + 0.3) * 8, -1), 1);
    const [cx, cy] = [x + dx, low + dy];
    return [
        { path: oval(cx, cy, rx, tall), fill: INK },
        {
            path: `M${n(cx + away * rx * 0.05)} ${n(cy - tall * 0.22)}L${n(cx + away * (rx + 2))} ${n(cy - tall * 0.62)}L${n(cx + away * (rx + 2))} ${n(cy - tall * 0.02)}Z`,
            fill: CREAM,
        },
    ];
}

function mouthStrokes(open: number, x: number): readonly Stroke[] {
    const y = 48 + open * 19;
    const smile = `M${x - 29} 13 C${x - 14} 39 ${x + 30} 47 ${x + 61} 24`;
    const cheek: Stroke = {
        path: `M${x - 36} 18 Q${x - 33} 11 ${x - 23} 10`,
        line: INK,
        width: 3.4,
    };
    if (open < 0.08) return [{ path: smile, line: INK, width: 3.7 }, cheek];
    return [
        {
            path: `${smile} C${x + 52} 34 ${x + 38} ${y} ${x + 15} ${y} Q${x - 7} ${y} ${x - 29} 13Z`,
            fill: INK,
            line: INK,
            width: 3,
        },
        cheek,
        {
            path: `M${x - 1} ${y - 7} Q${x + 4} ${y - 14} ${x + 14} ${y - 9} Q${x + 24} ${y - 14} ${x + 31} ${y - 6} Q${x + 16} ${y + 4} ${x - 1} ${y - 7}`,
            fill: TONGUE,
        },
    ];
}

// The cheek widens and the far eye comes into view as he turns toward the audience.
export function headStrokes({ turn, look, lids, mouth, surprise = 0 }: Pose): readonly Stroke[] {
    const x = 4 - turn * 8;
    const jaw = 57 + mouth * 18;
    const nose = x + 71 - turn * 6;
    const face = `M${x - 45} 19 C${x - 52} 3 ${x - 41} -9 ${x - 24} -5
C${x - 33} -44 ${x - 1} -64 ${x + 13} -32
C${x + 22} -57 ${x + 43} -40 ${x + 43} -9
Q${x + 47} -4 ${x + 56} -4
C${x + 94} -6 ${x + 85} 29 ${x + 54} 38
C${x + 44} ${jaw - 13} ${x + 35} ${jaw} ${x + 15} ${jaw}
C${x - 9} ${jaw} ${x - 38} 37 ${x - 45} 19Z`;
    return [
        { path: oval(-69 + turn * 6, -41 - turn * 12, 42, 42), fill: INK },
        { path: oval(29 + turn * 17, -68 + turn * 3, 39, 39), fill: INK },
        { path: oval(-3, 0, 61, 59), fill: INK },
        { path: face, fill: CREAM, line: INK, width: LINE },
        ...eye([x - 1, -15], [7.6, 17.5], look, lids),
        ...eye([x + 28, -16], [6.1 + turn, 13.5], look, lids),
        ...(surprise > 0.45
            ? [{ path: oval(x + 27, 33, 7 + surprise * 2, 6 + surprise * 6), fill: INK }]
            : mouthStrokes(mouth, x)),
        { path: `M${x + 12} 7 Q${x + 31} -2 ${x + 51} -2`, line: INK, width: 3 },
        {
            path: `M${nose - 18} -6 C${nose - 18} -19 ${nose + 17} -25 ${nose + 18} -12 C${nose + 19} 3 ${nose - 15} 11 ${nose - 18} -6Z`,
            fill: INK,
        },
        { path: oval(nose - 2, -13, 5, 2.2), fill: CREAM },
    ];
}
