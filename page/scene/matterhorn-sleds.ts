import {
    BoxGeometry,
    BufferGeometry,
    Matrix4,
    type Curve,
    Float32BufferAttribute,
    SphereGeometry,
    Vector3,
} from 'three';

import { evenPace } from './even-pace';
import { FOOT } from './matterhorn-rock';
import { MATTERHORN_SIDES, matterhornCurve, type MatterhornSide } from './matterhorn-track';
import type { Put } from './pieces';
import { roll, shift, spin, type Beat, type Whirl } from './whirl';

// How long and high a sled is, how far apart the two of a train are, and how many trains a track has.
export const SLED = { long: 0.31, high: 0.15, apart: 0.35, trains: 8 } as const;

const STEP = 0.1;
// In map units a second: past the platform, up the lift, and down the mountain.
const PACE = { station: 0.55, lift: 0.75, slow: 1.1, fast: 1.75 } as const;

interface Circuit {
    readonly long: number;
    readonly lap: number;
    // How far along a sled is after each of many equal shares of a lap.
    readonly places: Float32Array;
    // Where the rail runs and which way it heads, six numbers for each of many equal steps along it.
    readonly rail: Float32Array;
}

const RAIL_STEP = 0.05;
function railOf(curve: Curve<Vector3>): Float32Array {
    const count = Math.ceil(curve.getLength() / RAIL_STEP);
    const [at, ahead] = [new Vector3(), new Vector3()];
    const rail = new Float32Array((count + 1) * 6);
    for (let i = 0; i <= count; i++) {
        curve.getPointAt((i % count) / count, at).toArray(rail, i * 6);
        curve.getTangentAt((i % count) / count, ahead).toArray(rail, i * 6 + 3);
    }
    return rail;
}

function paceOf(climb: number, along: number, long: number): number {
    if (along < 5.5 || along > long - 1.2) return PACE.station;
    if (climb > 0.12 && along < long * 0.25) return PACE.lift;
    return along < long * 0.25 ? PACE.slow : PACE.fast;
}

function circuitOf(side: MatterhornSide): Circuit {
    const curve = evenPace(matterhornCurve(side));
    const long = curve.getLength();
    const count = Math.ceil(long / STEP);
    const wanted = Array.from({ length: count }, (_, i) =>
        paceOf(curve.getTangentAt(i / count).y, (i / count) * long, long),
    );
    // Evened out along the way, so that nothing changes speed at once
    const paces = wanted.map((_, i) => {
        const around = Array.from({ length: 17 }, (__, k) => wanted.at((i + k - 8) % count) ?? 1);
        return around.reduce((sum, pace) => sum + pace, 0) / around.length;
    });
    const times = [0];
    paces.forEach((pace, i) => times.push((times[i] ?? 0) + long / count / pace));
    const lap = times.at(-1) ?? 1;
    let next = 1;
    const places = Float32Array.from({ length: 2049 }, (_, i) => {
        const time = (i / 2048) * lap;
        while (next < count && (times[next] ?? lap) < time) next++;
        const [from, to] = [times[next - 1] ?? 0, times[next] ?? lap];
        return ((next - 1 + (time - from) / (to - from || 1)) / count) * long;
    });
    return { long, lap, places, rail: railOf(curve) };
}

let circuits: readonly Circuit[] | undefined;

function alongAt({ places, lap, long }: Circuit, seconds: number): number {
    const share = seconds / lap;
    const laps = Math.floor(share);
    const at = (share - laps) * 2048;
    const [from, to] = [places[Math.floor(at)] ?? 0, places[Math.floor(at) + 1] ?? long];
    return laps * long + from + (to - from) * (at % 1);
}

const { trains, apart } = SLED;
// Closed, the trains of a track wait nose to tail behind this place at the end of its platform.
const PARKED = { tomorrow: 5.2, fantasy: 4.7 } as const;
const PARKED_GAP = apart * 2 + 0.03;

function placeAt({ rail, long }: Circuit, along: number, out: Matrix4): void {
    const at = ((((along / long) % 1) + 1) % 1) * (rail.length / 6 - 1);
    const [i, share] = [Math.floor(at) * 6, at % 1];
    const read = (k: number) => {
        const from = rail[i + k] ?? 0;
        return from + ((rail[i + k + 6] ?? from) - from) * share;
    };
    const [dx, dy, dz] = [read(3), read(4), read(5)];
    shift(out.identity(), read(0) - FOOT[0], read(1), read(2) - FOOT[1]);
    roll(spin(out, Math.atan2(-dz, dx)), Math.atan2(dy, Math.hypot(dx, dz)));
}

const isClosed = ({ power, seconds }: Beat) => power === 0 && seconds === 0;
const sledCount = MATTERHORN_SIDES.length * trains * 2;
const placed = Array.from({ length: sledCount }, () => new Matrix4());
let placedFor = NaN;
// Every part of a sled shares its place, so each is worked out once for a moment.
function placeAll(beat: Beat): void {
    const moment = isClosed(beat) ? -1 : beat.turned;
    if (moment === placedFor) return;
    placedFor = moment;
    circuits ??= MATTERHORN_SIDES.map(circuitOf);
    MATTERHORN_SIDES.forEach((side, k) => {
        const circuit = circuits?.[k];
        if (!circuit) return;
        for (let train = 0; train < trains; train++) {
            const front = isClosed(beat)
                ? PARKED[side] - train * PARKED_GAP
                : alongAt(circuit, beat.turned + ((trains - train) / trains) * circuit.lap);
            for (const second of [0, 1]) {
                const matrix = placed[(k * trains + train) * 2 + second];
                if (matrix) placeAt(circuit, front - second * apart, matrix);
            }
        }
    });
}

type Pose = Whirl['parts'][number]['pose'];
const poseSled: Pose = (out, i, beat) => {
    placeAll(beat);
    const place = placed[i];
    if (place) out.copy(place);
};
const poseRiders: Pose = (out, i, beat) => {
    if (isClosed(beat)) out.makeScale(0, 0, 0);
    else poseSled(out, i, beat);
};

// Rings of a hull from tail to nose, by their half width, foot and top.
const RINGS = [
    [-0.15, 0.028, 0.026, 0.058],
    [-0.13, 0.038, 0.018, 0.064],
    [0.07, 0.04, 0.016, 0.064],
    [0.125, 0.032, 0.022, 0.06],
    [0.155, 0.012, 0.036, 0.05],
] as const;

// A pointed tub between two shares of its height, closed at both ends and on top.
function tub(from: number, to: number): BufferGeometry {
    const rings = RINGS.map(([x, half, low, high]) => {
        const [foot, top] = [low + (high - low) * from, low + (high - low) * to];
        const flare = (share: number) => half * (0.78 + 0.22 * Math.min(1, share * 1.6));
        return [
            [x, foot, flare(from)],
            [x, top, flare(to)],
            [x, top, -flare(to)],
            [x, foot, -flare(from)],
        ] as const;
    });
    const corners: number[][] = [];
    rings.slice(1).forEach((ring, i) => {
        const last = rings[i];
        if (!last) return;
        for (const k of [0, 1, 2] as const) {
            const next = (k + 1) as 1 | 2 | 3;
            const [a, b, c, d] = [last[k], ring[k], ring[next], last[next]].map((p) => [...p]);
            if (a && b && c && d) corners.push(a, b, c, a, c, d);
        }
    });
    for (const [ring, order] of [
        [rings[0], [0, 1, 2, 0, 2, 3]],
        [rings.at(-1), [2, 1, 0, 3, 2, 0]],
    ] as const)
        for (const k of order) corners.push([...(ring?.[k] ?? [])]);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}

const SEATS = [-0.088, -0.022, 0.044] as const;
const SHIRTS = ['#d9b14a', '#8a5fa8', '#e7e2d6'] as const;

// The white belly, and black seats one behind another.
function fittings(put: Put): void {
    put(tub(-0.1, 0.46), '#e4e6e8', [0, 0, 0]);
    put(new BoxGeometry(0.2, 0.012, 0.03), '#2c2e32', [-0.02, 0.012, 0]);
    for (const x of SEATS)
        put(new BoxGeometry(0.014, 0.05, 0.044), '#24262a', [x - 0.026, 0.078, 0], (back) => {
            back.rotation.z = 0.28;
        });
}

function riders(put: Put): void {
    SEATS.forEach((x, i) => {
        put(new BoxGeometry(0.02, 0.034, 0.032), SHIRTS[i] ?? '#d9b14a', [x - 0.006, 0.08, 0]);
        put(new SphereGeometry(0.0135, 6, 4), '#d9a27c', [x - 0.004, 0.11, 0]);
    });
}

const COLOURS = ['#c8202c', '#1f54c4', '#1f8a4c'] as const;

export const MATTERHORN_SLEDS: Whirl = {
    ride: 'Matterhorn Bobsleds',
    at: FOOT,
    reach: 5.4,
    top: 5.6,
    // They follow each other all day long without a stop that could be seen from outside.
    cycle: { run: 86_400, rest: 1, ramp: 2 },
    into: 30,
    parts: [
        {
            name: 'bobsleds',
            count: sledCount,
            draw: (put) => put(tub(0.46, 1), '#ffffff', [0, 0, 0]),
            colours: Array.from(
                { length: sledCount },
                (_, i) => COLOURS[Math.floor(i / 2) % COLOURS.length] ?? COLOURS[0],
            ),
            pose: poseSled,
        },
        { name: 'bobsled seats', count: sledCount, draw: fittings, pose: poseSled },
        { name: 'bobsled riders', count: sledCount, draw: riders, pose: poseRiders },
    ],
};
