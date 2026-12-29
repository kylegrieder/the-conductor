import { BoxGeometry, IcosahedronGeometry } from 'three';

import type { ResortMap } from '../map/types';
import { alongAt, circuitOf, placeOn, type Circuit } from './circuit';
import { pierCoasters } from './pier-coaster';
import type { Put } from './pieces';
import { prism } from './shapes';
import type { Whirl } from './whirl';

// The track has a block for each car, and every car runs on its own with two rows of two.
export const SKY_CARS = 7;
const MIDDLE = [-37.8, 30.2] as const;
// In map units a second: past the platform, up the lift, round the flat hairpins and down.
const PACE = { station: 0.32, lift: 0.42, hairpins: 0.8, dives: 1.05 } as const;
// How long the ride has been running when the page opens.
const INTO = 30;
// Closed, the cars wait nose to tail behind this place at the end of the platform.
const PARKED = { front: 0.95, gap: 0.29 } as const;

function paceOf(climb: number, along: number, long: number): number {
    if (along < 1.1 || along > long - 1.5) return PACE.station;
    if (climb > 0.12 && along < 5) return PACE.lift;
    return along < 18 ? PACE.hairpins : PACE.dives;
}

export const skyCircuit = (map: ResortMap): Circuit => circuitOf(pierCoasters(map).sky, paceOf);

// How far round the track the middle of a car is, the first being the one that guests ride along in.
export const skyAlong = (circuit: Circuit, seconds: number, car = 0): number =>
    alongAt(circuit, seconds + INTO + (1 - car / SKY_CARS) * circuit.lap);

const [BLACK, SEAT, CHROME, LIME] = ['#1d1f24', '#33363c', '#aab2ba', '#a4e04a'];

// The rounded plan of a car, from its tail to its nose.
const PLAN = [
    [-0.125, -0.042],
    [-0.108, -0.06],
    [0.07, -0.062],
    [0.112, -0.05],
    [0.13, -0.024],
    [0.13, 0.024],
    [0.112, 0.05],
    [0.07, 0.062],
    [-0.108, 0.06],
    [-0.125, 0.042],
] as const;
const grown = (by: number) => PLAN.map(([x, z]) => [x * by, z * by] as const);

function carBody(put: Put): void {
    put(prism(grown(1), [0.042, 0.1], 0.88), '#ffffff', [0, 0, 0]);
}

function carFittings(put: Put): void {
    put(prism(grown(1.04), [0.03, 0.046]), BLACK, [0, 0, 0]);
    put(prism(grown(1.03), [0.098, 0.11]), BLACK, [0, 0, 0]);
    put(new BoxGeometry(0.17, 0.02, 0.06), CHROME, [0, 0.02, 0]);
    for (const x of [-0.085, 0.012])
        for (const z of [-0.027, 0.027])
            put(new BoxGeometry(0.016, 0.06, 0.044), SEAT, [x, 0.132, z], (back) => {
                back.rotation.z = 0.16;
            });
    // The words on the tail that call its riders student pilots
    for (const [y, wide] of [
        [0.084, 0.058],
        [0.068, 0.04],
    ] as const)
        put(new BoxGeometry(0.004, 0.01, wide), LIME, [-0.123, y, 0]);
}

const SHIRTS = ['#d8453a', '#f0ece2', '#e0b23c', '#5a9a62'] as const;
function carRiders(put: Put): void {
    SHIRTS.forEach((shirt, i) => {
        const [x, z] = [i < 2 ? 0.034 : -0.062, i % 2 ? 0.027 : -0.027];
        put(new BoxGeometry(0.022, 0.044, 0.034), shirt, [x, 0.13, z]);
        put(new IcosahedronGeometry(0.0145, 0), '#d9a27c', [x + 0.002, 0.166, z]);
    });
}

type Pose = Whirl['parts'][number]['pose'];

// The cars of Goofy's Sky School, which follow each other round all day without joining up.
export function skySchoolWhirl(map: ResortMap): Whirl {
    const circuit = skyCircuit(map);
    const isClosed: (beat: Parameters<Pose>[2]) => boolean = ({ power, seconds }) =>
        power === 0 && seconds === 0;
    const pose: Pose = (out, i, beat) => {
        const along = isClosed(beat)
            ? PARKED.front - i * PARKED.gap
            : skyAlong(circuit, beat.seconds - INTO, i);
        placeOn(circuit, along, MIDDLE, out);
    };
    const count = SKY_CARS;
    return {
        ride: "Goofy's Sky School",
        at: MIDDLE,
        reach: 2.4,
        top: 0,
        cycle: { run: 86_400, rest: 1, ramp: 2 },
        into: INTO,
        parts: [
            {
                name: 'sky school cars',
                count,
                draw: carBody,
                colours: Array.from({ length: count }, (_, i) => (i % 2 ? '#2f9a4a' : '#1f62c0')),
                pose,
            },
            { name: 'sky school fittings', count, draw: carFittings, pose },
            {
                name: 'sky school riders',
                count,
                draw: carRiders,
                pose(out, i, beat) {
                    if (isClosed(beat)) out.makeScale(0, 0, 0);
                    else pose(out, i, beat);
                },
            },
        ],
    };
}
