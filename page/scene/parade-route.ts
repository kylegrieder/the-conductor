import { CatmullRomCurve3, Vector3 } from 'three';

import type { Show } from '../../shared/contract';
import { calendarDay } from '../../shared/ride-rows';

type Spot = readonly [x: number, z: number];
export type ParadeName = 'christmas' | 'navidad' | 'magic' | 'mulan' | 'frightful';

const MINUTE_MS = 60_000;

const curveOf = (spots: readonly Spot[]) => {
    const curve = new CatmullRomCurve3(
        spots.map(([x, z]) => new Vector3(x, 0, z)),
        false,
        'centripetal',
    );
    curve.arcLengthDivisions = 1200;
    return curve;
};

// From the gate beside the small world, past Alice and the Matterhorn, to the one by the Opera House.
const DOWN_THE_PARK = curveOf([
    [15.4, -58.1],
    [13.5, -58],
    [11, -57.9],
    [9.8, -57.2],
    [9.4, -55.7],
    [9.3, -54],
    [9.25, -52.2],
    [9.1, -50.4],
    [8.65, -48.9],
    [8.05, -47.5],
    [7.58, -46.4],
    [7.45, -45.4],
    [6.96, -44.55],
    [6.6, -43.5],
    [6.55, -42],
    [6.55, -40.6],
    [6.3, -39.4],
    [5.6, -38.95],
    [4.75, -38.47],
    [4.05, -38],
    [3.4, -37.57],
    [2.8, -37],
    [2.35, -36.2],
    [2.3, -35.2],
    [2.6, -34.2],
    [2.6, -33.1],
    [2.15, -31.9],
    [1.1, -30.95],
    [0.5, -29.9],
    [0.39, -28.6],
    ...[-27, -25, -23, -21, -19, -17.4].map((z): Spot => [0.39, z]),
    [0.5, -16.4],
    [1, -15.5],
    [1.8, -14.85],
    [2.7, -14.6],
    [3.4, -15.05],
    [3.6, -15.55],
]);
// The terrace in front of Paradise Gardens.
const TERRACE = curveOf([
    [-17.4, 34],
    [-19.5, 34],
    [-22, 34],
    [-25, 34],
]);
// Past Paradise Gardens, round Carthay Circle and along Hollywood Boulevard.
const CORRIDOR: readonly Spot[] = [
    [-26, 33.7],
    [-23.6, 33.9],
    [-21, 33.75],
    [-18.4, 33.3],
    [-16.4, 32.85],
    [-14.4, 32.5],
    [-12, 32.1],
    [-10, 31.7],
    [-8, 31],
    [-6.3, 30.1],
    [-5.2, 28.8],
    [-4.55, 27.2],
    [-4.2, 25.7],
    [-4.1, 24],
    [-3.85, 22.7],
    [-3.4, 21.6],
    [-2.85, 20.6],
    [-2.35, 19.7],
    [-2.32, 18.95],
    [-2.22, 18.35],
    [-1.85, 17.85],
    [-1.35, 17.42],
    [-0.9, 17.05],
    [-0.35, 16.6],
    [0.5, 16.22],
    [1.6, 16.12],
    ...[4, 6.5, 9, 11.5, 14, 16.5].map((x): Spot => [x, 16.1]),
];
const TO_HOLLYWOOD = curveOf(CORRIDOR);
const FROM_HOLLYWOOD = curveOf(CORRIDOR.toReversed());

export interface Programme {
    readonly name: ParadeName;
    // What the park's own list of shows calls it.
    readonly listed: string;
    readonly curve: CatmullRomCurve3;
    // How long the first of it takes to reach the far end, and how far it is from first to last.
    readonly crossesMs: number;
    readonly long: number;
    // How long it stops to perform half-way.
    readonly staysMs: number;
    // Whether every other one that day goes the other way.
    readonly alternates: boolean;
}

export const PROGRAMMES: readonly Programme[] = [
    {
        name: 'christmas',
        listed: 'A Christmas Fantasy Parade',
        curve: DOWN_THE_PARK,
        crossesMs: 30 * MINUTE_MS,
        long: 25,
        staysMs: 0,
        alternates: true,
    },
    {
        name: 'navidad',
        listed: '¡Viva Navidad!',
        curve: TERRACE,
        crossesMs: 3 * MINUTE_MS,
        long: 3.4,
        staysMs: 7 * MINUTE_MS,
        alternates: false,
    },
    {
        name: 'magic',
        listed: 'Magic Happens',
        curve: DOWN_THE_PARK,
        crossesMs: 30 * MINUTE_MS,
        long: 20,
        staysMs: 0,
        alternates: true,
    },
    {
        name: 'mulan',
        listed: 'Mulan’s Lunar New Year Procession',
        curve: FROM_HOLLYWOOD,
        crossesMs: 22 * MINUTE_MS,
        long: 6,
        staysMs: 0,
        alternates: false,
    },
    {
        name: 'frightful',
        listed: 'Frightfully Fun Parade',
        curve: TO_HOLLYWOOD,
        crossesMs: 20 * MINUTE_MS,
        long: 13,
        staysMs: 0,
        alternates: false,
    },
];

export interface Running {
    readonly programme: Programme;
    // How far along its way the first of it has come, which runs on past the end for the rest.
    readonly head: number;
    readonly back: boolean;
    // How far guests have been moved off its way, from 0 to 1.
    readonly closed: number;
}

// The way is roped off over the minute before a parade, and opened over the one after it.
export const ROPES_MS = MINUTE_MS;

const pace = ({ curve, crossesMs }: Programme) => curve.getLength() / crossesMs;
export const lastsMs = (programme: Programme): number =>
    (programme.curve.getLength() + programme.long) / pace(programme) + programme.staysMs;

function headAt(programme: Programme, sinceMs: number): number {
    const speed = pace(programme);
    // It stops once its middle is half-way along.
    const stopsMs = (programme.curve.getLength() + programme.long) / 2 / speed;
    const moving = sinceMs - Math.min(Math.max(sinceMs - stopsMs, 0), programme.staysMs);
    return moving * speed;
}

// Where the parades are is worked out from the clock alone, so any moment of the day can be shown.
export function paradesAt(shows: readonly Show[], now: number, marginMs = 0): readonly Running[] {
    return PROGRAMMES.flatMap((programme) => {
        const lasts = lastsMs(programme);
        const all = shows.filter(({ name }) => name === programme.listed);
        const show = all.find(({ at }) => now >= at - marginMs && now < at + lasts + marginMs);
        if (!show) return [];
        const today = all.filter(({ at }) => calendarDay(at) === calendarDay(show.at));
        const nth = new Set(today.map(({ at }) => at).filter((at) => at < show.at)).size;
        const back = programme.alternates && nth % 2 === 1;
        const since = now - show.at;
        const head = headAt(programme, Math.min(Math.max(since, 0), lasts));
        const closed = Math.min(1 + since / ROPES_MS, 1 + (lasts - since) / ROPES_MS, 1);
        return [{ programme, head, back, closed }];
    });
}

// The moment to show of a parade that would flash past, which keeps it near the middle of its way.
export function lingerAt(shows: readonly Show[], now: number, slowed: number): number {
    for (const programme of PROGRAMMES) {
        const lasts = lastsMs(programme);
        const show = shows.find(
            ({ name, at }) => name === programme.listed && now >= at && now < at + lasts,
        );
        const half = show && show.at + lasts / 2;
        if (half) return half + (now - half) * slowed;
    }
    return now;
}

const CLEARS_MS = 20 * MINUTE_MS;
// Main Street is cleared of its vehicles a while before a parade comes down it.
export const streetIsClosed = (shows: readonly Show[], now: number): boolean =>
    PROGRAMMES.some(
        (programme) =>
            programme.curve === DOWN_THE_PARK &&
            shows.some(
                ({ name, at }) =>
                    name === programme.listed &&
                    now > at - CLEARS_MS &&
                    now < at + lastsMs(programme),
            ),
    );

// Points all along both ways, for the trees to keep off.
export const PARADE_WAY: readonly Spot[] = PROGRAMMES.flatMap(({ curve }) =>
    curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.3)).map(({ x, z }): Spot => [x, z]),
);
