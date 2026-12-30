import type { Flat, ResortMap } from '../map/types';
import { edgeDistance, segments } from './outline';
import type { Put } from './pieces';
import { railroadCurve } from './railroad-line';
import { band } from './shapes';
import { inTunnel } from './railroad-tunnel';
import {
    addBents,
    addFence,
    addPlanks,
    addTimber,
    alongLine,
    beside,
    raise,
    spaced,
    type Line,
    type Point,
} from './timber';

interface Trestle {
    readonly name: string;
    readonly west: number;
    readonly east: number;
    readonly north: number;
    readonly south: number;
    readonly side: 'boards' | 'truss' | 'rail';
}

// Every bridge of the railroad round the Rivers of America.
export const TRESTLES: readonly Trestle[] = [
    {
        name: 'over the way into Bayou Country',
        west: -35,
        east: -33.6,
        north: -38,
        south: -34.4,
        side: 'boards',
    },
    {
        name: 'over the way to Galaxy’s Edge',
        west: -36,
        east: -35,
        north: -45.7,
        south: -43.7,
        side: 'rail',
    },
    {
        name: 'on the north-west bank',
        west: -35,
        east: -33.7,
        north: -49.7,
        south: -48.2,
        side: 'rail',
    },
    {
        name: 'over the head of the river',
        west: -30.4,
        east: -24.5,
        north: -53,
        south: -52,
        side: 'rail',
    },
    {
        name: 'over the Big Thunder Trail',
        west: -19.7,
        east: -17.3,
        north: -51,
        south: -50,
        side: 'truss',
    },
    {
        name: 'over the way to Fantasyland',
        west: -11.4,
        east: -10.4,
        north: -55.1,
        south: -53.5,
        side: 'truss',
    },
];

const [TIMBER, TIES, BANK] = ['#43342a', '#33291f', '#a8967c'];
// The train is 0.31 wide, and leans out a little on the curves.
const WIDE = 0.42;
const STEP = 0.45;
// The rails are drawn round the middle of the track.
const BELOW_RAILS = 0.075;
const FOOT = 0.42;
// The station's bank in embankment.ts lies south of here.
const SOUTH_END = -20;
// The rise over the way in to Mickey's Toontown, drawn in toontown-railway.ts, lies east of here.
const EAST_END = -8;

const trestleAt = (x: number, z: number) =>
    TRESTLES.find(({ west, east, north, south }) => x > west && x < east && z > north && z < south);

type RailroadMap = Pick<ResortMap, 'railroad'>;

interface Section {
    readonly trestle?: Trestle;
    readonly line: Line;
}

// The raised part of the railroad, cut where its trestles begin and end.
export function raisedSections(
    { railroad }: RailroadMap,
    curve = railroadCurve(railroad),
): readonly Section[] {
    const steps = Math.ceil(curve.getLength() / STEP);
    const line = curve.getSpacedPoints(steps).map(({ x, y, z }): Point => [x, y - BELOW_RAILS, z]);
    const sections: { trestle?: Trestle; line: Point[] }[] = [];
    let last: Trestle | 'none' | undefined = 'none';
    let mouth: Point | undefined;
    for (const point of line) {
        const [x, y, z] = point;
        const buried = inTunnel(x, z);
        if (buried || y < 0.06 || z > SOUTH_END || x > EAST_END) {
            if (last !== 'none') sections.at(-1)?.line.push(point);
            last = 'none';
            mouth = buried ? point : undefined;
            continue;
        }
        const trestle = trestleAt(x, z);
        const open = sections.at(-1);
        if (last === 'none' || trestle !== last || !open) {
            if (last !== 'none') open?.line.push(point);
            sections.push({
                ...(trestle && { trestle }),
                line: [...(mouth ? [mouth] : []), point],
            });
            mouth = undefined;
        } else open.line.push(point);
        last = trestle;
    }
    return sections.filter((section) => section.line.length > 1);
}

function addTruss(put: Put, line: Line, wide: number): void {
    const high = 0.3;
    for (const side of [-wide / 2, wide / 2]) {
        const low = spaced(beside(line, side), 0.36);
        alongLine(raise(low, high), (from, to) => addTimber(put, TIMBER, from, to, 0.03));
        low.forEach(([x, y, z], i) => {
            addTimber(put, TIMBER, [x, y, z], [x, y + high, z], 0.024);
            const next = low[i + 1];
            if (!next) return;
            const [from, to] = i % 2 ? [0, high] : [high, 0];
            addTimber(put, TIMBER, [x, y + from, z], [next[0], next[1] + to, next[2]], 0.02);
        });
    }
}

function addTrestle(
    put: Put,
    { side }: Trestle,
    line: Line,
    stands: (x: number, z: number) => boolean,
): void {
    const wide = side === 'truss' ? 0.5 : WIDE;
    addPlanks(put, TIES, line, wide, 0.05);
    for (const offset of [-0.1, 0.1]) {
        addPlanks(put, TIMBER, raise(beside(line, offset), -0.05), 0.05, 0.07);
    }
    addBents(put, raise(line, -0.09), {
        colour: TIMBER,
        width: 0.36,
        gap: 0.5,
        thick: 0.045,
        stands,
    });
    if (side === 'truss') return addTruss(put, line, wide);
    const fence =
        side === 'boards'
            ? { bars: 4, height: 0.15, gap: 0.42 }
            : { bars: 2, height: 0.12, gap: 0.42 };
    for (const offset of [-WIDE / 2, WIDE / 2]) {
        addFence(put, beside(line, offset), { colour: TIMBER, thick: 0.016, ...fence });
    }
}

function addBank(put: Put, line: Line): void {
    const [left, right] = [beside(line, 0.17), beside(line, -0.17)];
    const foot = (offset: number) => beside(line, offset).map(([x, , z]): Point => [x, -0.02, z]);
    put(band(right, left), '#8a7a64', [0, 0, 0]);
    put(band(left, foot(FOOT)), BANK, [0, 0, 0]);
    put(band(foot(-FOOT), right), BANK, [0, 0, 0]);
}

export function addRailroadTrestles(
    put: Put,
    map: ResortMap,
    curve = railroadCurve(map.railroad),
): void {
    const paths = map.paths.flatMap(segments);
    const stands = (x: number, z: number) => !paths.some((path) => edgeDistance(path, x, z) < 0.26);
    for (const { trestle, line } of raisedSections(map, curve)) {
        if (trestle) addTrestle(put, trestle, line, stands);
        else addBank(put, line);
    }
}

// The banks between the trestles, which nobody can walk through.
export function bankFootprints(map: RailroadMap): readonly Flat[] {
    return raisedSections(map)
        .filter(({ trestle }) => !trestle)
        .map(({ line }) =>
            [...beside(line, 0.3), ...beside(line, -0.3).toReversed()].flatMap(([x, , z]) => [
                x,
                z,
            ]),
        );
}
