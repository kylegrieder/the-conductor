import { CatmullRomCurve3, Vector3 } from 'three';

import survey from '../map/matterhorn.json';
import { evenPace } from './even-pace';
import type { Put } from './pieces';
import { band } from './shapes';
import { beside, raise, type Line, type Point } from './timber';

// The side of Tomorrowland, and the side of Fantasyland.
export const MATTERHORN_SIDES = ['tomorrow', 'fantasy'] as const;
export type MatterhornSide = (typeof MATTERHORN_SIDES)[number];

// How tall a metre of the mountain is drawn, and how far its rails lie above the ground.
export const METRE = 0.125;
const BED = 0.035;
export const metresUp = (y: number): number => (y - BED) / METRE;

// Where each track is out in the open, by how far along from its station.
const OUTSIDE: Record<MatterhornSide, readonly (readonly [from: number, to: number])[]> = {
    tomorrow: [
        [0, 7.1],
        [15.9, 17.1],
        [27, 28.2],
        [32.7, 34.3],
        [38.7, 40.4],
        [44.2, 46],
        [47.1, 49.5],
        [51.9, 100],
    ],
    fantasy: [
        [0, 5.1],
        [20.1, 20.7],
        [28.8, 30],
        [34.3, 35.3],
        [37.5, 39],
        [41.2, 44],
        [47.8, 48.8],
        [56, 57.2],
        [58.2, 64.3],
    ],
};

export const isOutside = (side: MatterhornSide, along: number): boolean =>
    OUTSIDE[side].some(([from, to]) => along >= from && along <= to);

// Each step is three letters, whose codes are this much above how far it goes, to keep the file small.
const NOWHERE = 80;
// Steps are counted in hundredths of a map unit, and in tenths of a metre of height.
const [ACROSS, UPWARD] = [0.01, 0.1];

export function matterhornCurve(side: MatterhornSide): CatmullRomCurve3 {
    const { start, steps } = survey[side];
    const at = [...start];
    const stop = () => {
        const [x = 0, z = 0, high = 0] = at;
        return new Vector3(x * ACROSS, high * UPWARD * METRE + BED, z * ACROSS);
    };
    const stops = [stop()];
    for (let i = 0; i < steps.length; i++) {
        at[i % 3] = (at[i % 3] ?? 0) + steps.charCodeAt(i) - NOWHERE;
        if (i % 3 === 2) stops.push(stop());
    }
    return new CatmullRomCurve3(stops, true, 'centripetal');
}

export interface TrackSpot {
    readonly at: Vector3;
    readonly along: number;
    readonly outside: boolean;
}

function spotsOf(side: MatterhornSide): readonly TrackSpot[] {
    const curve = evenPace(matterhornCurve(side));
    const long = curve.getLength();
    const count = Math.ceil(long / 0.05);
    return Array.from({ length: count }, (_, i) => {
        const along = (i / count) * long;
        return { at: curve.getPointAt(i / count), along, outside: isOutside(side, along) };
    });
}
let known: readonly (readonly TrackSpot[])[] | undefined;
export const trackSpots = (): readonly (readonly TrackSpot[])[] =>
    (known ??= MATTERHORN_SIDES.map(spotsOf));

// The open stretches of a circuit, each starting and ending a little way inside the rock.
function openRuns(spots: readonly TrackSpot[]): readonly (readonly TrackSpot[])[] {
    const first = spots.findIndex(({ outside }) => !outside);
    const turned = [...spots.slice(first), ...spots.slice(0, first)];
    const runs: TrackSpot[][] = [];
    turned.forEach((spot, i) => {
        const near = [-6, 0, 6].some((step) => turned[i + step]?.outside);
        if (!near) return;
        const last = runs.at(-1);
        if (last?.at(-1) === turned[i - 1]) last?.push(spot);
        else runs.push([spot]);
    });
    return runs;
}

const [RAIL, TIES, SIDES] = ['#b9c2c8', '#6f7378', '#565a5e'];
const GAUGE = 0.062;

function addRun(put: Put, line: Line): void {
    const strip = (centre: number, width: number, up: number, colour: string) => {
        const lifted = raise(line, up);
        const right = beside(lifted, centre - width / 2);
        put(band(right, beside(lifted, centre + width / 2)), colour, [0, 0, 0]);
    };
    strip(0, 0.1, 0, TIES);
    for (const side of [-1, 1]) {
        strip((side * GAUGE) / 2, 0.016, 0.01, RAIL);
        const edge = beside(line, side * 0.05);
        const under = raise(edge, -0.04);
        put(side > 0 ? band(under, edge) : band(edge, under), SIDES, [0, 0, 0]);
    }
}

export function addMatterhornTrack(put: Put): void {
    for (const spots of trackSpots()) {
        for (const run of openRuns(spots)) {
            const line = run
                .filter((_, i) => i % 3 === 0 || i === run.length - 1)
                .map(({ at }): Point => [at.x, at.y - 0.012, at.z]);
            addRun(put, line);
        }
    }
}
