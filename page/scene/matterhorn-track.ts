import { CatmullRomCurve3, Vector3 } from 'three';

import survey from '../map/matterhorn.json';
import type { Flat } from '../map/types';
import { evenPace } from './even-pace';
import { METRE as PARK_METRE } from './levels';
import type { Put } from './pieces';
import { band } from './shapes';
import { beside, raise, strip, type Line, type Point } from './timber';

// The side of Tomorrowland, and the side of Fantasyland.
export const MATTERHORN_SIDES = ['tomorrow', 'fantasy'] as const;
export type MatterhornSide = (typeof MATTERHORN_SIDES)[number];

// How far its rails lie above the ground.
const BED = 0.035;
// The summit is 147 feet up, and stands as tall as that is anywhere else in the park.
export const SUMMIT = 44.8;
// Near the ground a metre is a little taller, so that the tracks clear each other.
const [LOW, METRE] = [6, 0.125];
const UPPER_METRE = (SUMMIT * PARK_METRE - LOW * METRE) / (SUMMIT - LOW);
export const drawnAt = (metres: number): number =>
    Math.min(metres, LOW) * METRE + Math.max(0, metres - LOW) * UPPER_METRE;
export function metresUp(y: number): number {
    const metres = (y - BED) / METRE;
    return metres < LOW ? metres : LOW + (y - BED - LOW * METRE) / UPPER_METRE;
}

// Where each track is out in the open, by how far along from its station.
const OUTSIDE: Record<MatterhornSide, readonly (readonly [from: number, to: number])[]> = {
    tomorrow: [
        [0, 6.45],
        [15.9, 16.5],
        [26.95, 27.3],
        [32.7, 34.35],
        [38.7, 42.1],
        [44, 46.1],
        [47.1, 49.5],
        [50.2, 100],
    ],
    fantasy: [
        [0, 5.65],
        [19.8, 20.35],
        [28.75, 29.3],
        [34.3, 35],
        [36.2, 39],
        [41.15, 43.25],
        [47.8, 48.8],
        [56, 57.2],
        [58.2, 100],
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
        return new Vector3(x * ACROSS, drawnAt(high * UPWARD) + BED, z * ACROSS);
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
    // Whether the rock is cut round it, which is only near the ends of a tunnel.
    readonly bored: boolean;
}

// How far the rock is cut back from the end of a tunnel, in front and inside.
const MOUTH = 0.3;
function spotsOf(side: MatterhornSide): readonly TrackSpot[] {
    const curve = evenPace(matterhornCurve(side));
    const long = curve.getLength();
    const count = Math.ceil(long / 0.05);
    return Array.from({ length: count }, (_, i) => {
        const along = (i / count) * long;
        const near = [along, along - MOUTH, along + MOUTH].map((at) =>
            isOutside(side, (at + long) % long),
        );
        return {
            at: curve.getPointAt(i / count),
            along,
            outside: near[0] ?? true,
            bored: near.includes(false) && near.includes(true),
        };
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

// Anybody walking would hit a track that is lower than this.
const OVERHEAD = 0.35;
// Where nobody can walk because of the tracks, in short lengths so that few are ever near a place.
export function trackFootprints(): readonly Flat[] {
    return trackSpots().flatMap((spots) =>
        Array.from({ length: Math.ceil(spots.length / 12) }, (_, i) =>
            spots
                .slice(i * 12, i * 12 + 13)
                .filter(({ at, outside }) => outside && at.y < OVERHEAD)
                .map(({ at }): Point => [at.x, 0, at.z]),
        )
            .filter((line) => line.length > 1)
            .map((line) => strip(line, 0.07)),
    );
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
