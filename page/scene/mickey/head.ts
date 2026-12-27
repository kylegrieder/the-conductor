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
    const smile = `M${n(x - 21)} 18C${n(x - 12)} 40 ${n(x + 24)} 51 ${n(x + 66)} 34`;
    const cheek: Stroke = {
        path: `M${n(x - 27)} 21Q${n(x - 21)} 17 ${n(x - 16)} 13`,
        line: INK,
        width: 3,
    };
    if (open < 0.06) return [{ path: smile, line: INK, width: 3 }, cheek];
    const drop = open * 27;
    const inside = `${smile}C${n(x + 52)} ${n(42 + drop)} ${n(x + 26)} ${n(50 + drop)} ${n(x + 8)} ${n(46 + drop * 0.8)}C${n(x - 8)} ${n(42 + drop * 0.5)} ${n(x - 18)} 30 ${n(x - 21)} 18Z`;
    const [ty, tall] = [45 + drop * 0.72, drop * 0.34];
    return [
        { path: inside, fill: INK, line: INK, width: 3 },
        { path: oval(x + 24, ty, 17, Math.max(tall, 0.5)), fill: TONGUE },
        cheek,
    ];
}

// His head about the middle of its skull. The ears are always round, whichever way he faces.
export function headStrokes({ turn, look, lids, mouth }: Pose): readonly Stroke[] {
    const x = -turn * 11;
    const chin = 58 + mouth * 22;
    const face = `M${n(x - 27)} 34C${n(x - 42)} 20 ${n(x - 34)} 2 ${n(x - 17)} 5C${n(x - 26)} -40 ${n(x - 2)} -53 ${n(x + 12)} -42C${n(x + 18)} -37 ${n(x + 21)} -28 ${n(x + 22)} -21C${n(x + 25)} -39 ${n(x + 39)} -38 ${n(x + 43)} -18C${n(x + 45)} -8 ${n(x + 50)} -1 ${n(x + 60)} 1C${n(x + 84)} 2 ${n(x + 92)} 26 ${n(x + 72)} 40C${n(x + 60)} ${n(chin - 6)} ${n(x + 34)} ${n(chin + 2)} ${n(x + 14)} ${n(chin)}C${n(x - 4)} ${n(chin - 3)} ${n(x - 18)} 46 ${n(x - 27)} 34Z`;
    return [
        { path: oval(-60 - turn * 2, -30, 40, 40), fill: INK, line: INK, width: 1 },
        { path: oval(24 - turn * 2, -66, 40, 40), fill: INK, line: INK, width: 1 },
        { path: oval(0, 0, 51, 50), fill: INK, line: INK, width: 1 },
        { path: face, fill: CREAM, line: INK, width: LINE },
        ...eye([x + 5, -15], [6.8, 17], look, lids),
        ...eye([x + 33, -13], [5.6, 15], look, lids),
        ...mouthStrokes(mouth, x),
        // The bridge of his nose, and the nose on the end of it
        {
            path: `M${n(x + 20)} 8C${n(x + 32)} -3 ${n(x + 48)} -3 ${n(x + 58)} 2`,
            line: INK,
            width: 3,
        },
        {
            path: `M${n(x + 58)} -4C${n(x + 66)} -15 ${n(x + 88)} -14 ${n(x + 91)} -2C${n(x + 92)} 9 ${n(x + 74)} 13 ${n(x + 64)} 8C${n(x + 58)} 5 ${n(x + 55)} 1 ${n(x + 58)} -4Z`,
            fill: INK,
        },
        { path: oval(x + 73, -6, 5, 2.4), fill: CREAM },
    ];
}
