import { CatmullRomCurve3, Vector3 } from 'three';

import { RACE, RACE_SPEED, SCENIC, SCENIC_SPEED } from './racers-road';

const through = (...stops: readonly (readonly [x: number, z: number])[]): CatmullRomCurve3 => {
    const line = stops.map(([x, z]) => new Vector3(x, 0.11, z));
    const curve = new CatmullRomCurve3(line, false, 'centripetal');
    curve.arcLengthDivisions = 800;
    return curve;
};

// Wide bends through the show building, whose ends a blink joins to the roads outside.
export const TOWN = through(
    [-3.2, 50.2],
    [-3.3, 52],
    [-2.7, 54],
    [-1.1, 55.5],
    [1.1, 55.5],
    [2.7, 54],
    [3.3, 52],
    [3.3, 50.6],
);
// From the finish through the caverns to the station.
export const HOME = through(
    [4.9, 53.1],
    [4.9, 55],
    [3.8, 56.9],
    [1.8, 57.7],
    [-0.3, 56.9],
    [-1.5, 55],
    [-1.6, 53.4],
);

const SCENIC_S = SCENIC.length / SCENIC_SPEED;
const RACE_S = RACE.length / RACE_SPEED;
// Each road has evenly spaced cars, so one sets out this often.
const SCENIC_EVERY = SCENIC_S / 4;
const RACE_EVERY = RACE_S / 5;
const TOWN_LEAST_S = 30;
const HOME_S = 22;
// The station comes a little before the end of the road, and the last of it is left for pulling away.
const STATION = 0.9;
const PULL_AWAY_S = 1.5;
const LAP_S =
    Math.ceil(
        (SCENIC_S + TOWN_LEAST_S + RACE_EVERY + RACE_S + HOME_S + PULL_AWAY_S) / SCENIC_EVERY,
    ) * SCENIC_EVERY;

export type Leg = 'scenic' | 'town' | 'race' | 'home';
export interface Place {
    readonly leg: Leg;
    // The share of that leg that is behind the guest.
    readonly share: number;
}

const gently = (share: number) => share * (2 - share);

// Where a guest is who changes from a car on one road to the next one that sets out on the other.
export function lapAt(seconds: number): Place {
    const start = Math.floor(seconds / LAP_S) * LAP_S;
    const since = seconds - start;
    if (since < SCENIC_S) return { leg: 'scenic', share: since / SCENIC_S };
    const ready = start + SCENIC_S + TOWN_LEAST_S;
    const off = Math.ceil(ready / RACE_EVERY) * RACE_EVERY - start;
    if (since < off) return { leg: 'town', share: (since - SCENIC_S) / (off - SCENIC_S) };
    if (since < off + RACE_S) return { leg: 'race', share: (since - off) / RACE_S };
    const arriving = gently(Math.min(1, (since - off - RACE_S) / HOME_S));
    const leaving = Math.max(0, 1 - (LAP_S - since) / PULL_AWAY_S) ** 2;
    return { leg: 'home', share: STATION * arriving + (1 - STATION) * leaving };
}
