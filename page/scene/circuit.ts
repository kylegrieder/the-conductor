import { Vector3, type CatmullRomCurve3, type Matrix4 } from 'three';

import { evenPace } from './even-pace';
import { roll, shift, spin } from './whirl';

const STEP = 0.1;
const RAIL_STEP = 0.05;
const SHARES = 2048;
// How many steps either way a change of speed is spread over.
const EASE = 8;

export interface Circuit {
    readonly long: number;
    readonly lap: number;
    // How far along a car is after each of many equal shares of a lap.
    readonly places: Float32Array;
    // Where the rail runs and which way it heads, six numbers for each of many equal steps along it.
    readonly rail: Float32Array;
}

function railOf(curve: CatmullRomCurve3): Float32Array {
    const count = Math.ceil(curve.getLength() / RAIL_STEP);
    const [at, ahead] = [new Vector3(), new Vector3()];
    const rail = new Float32Array((count + 1) * 6);
    for (let i = 0; i <= count; i++) {
        curve.getPointAt((i % count) / count, at).toArray(rail, i * 6);
        curve.getTangentAt((i % count) / count, ahead).toArray(rail, i * 6 + 3);
    }
    return rail;
}

// A closed track on which cars go at the pace that its slope and the distance along it ask for.
export function circuitOf(
    line: CatmullRomCurve3,
    paceOf: (climb: number, along: number, long: number) => number,
): Circuit {
    const curve = evenPace(line);
    const long = curve.getLength();
    const count = Math.ceil(long / STEP);
    const wanted = Array.from({ length: count }, (_, i) =>
        paceOf(curve.getTangentAt(i / count).y, (i / count) * long, long),
    );
    // Evened out along the way, so that nothing changes speed at once
    const paces = wanted.map((_, i) => {
        const around = Array.from(
            { length: 2 * EASE + 1 },
            (__, k) => wanted.at((i + k - EASE) % count) ?? 1,
        );
        return around.reduce((sum, pace) => sum + pace, 0) / around.length;
    });
    const times = [0];
    paces.forEach((pace, i) => times.push((times[i] ?? 0) + long / count / pace));
    const lap = times.at(-1) ?? 1;
    let next = 1;
    const places = Float32Array.from({ length: SHARES + 1 }, (_, i) => {
        const time = (i / SHARES) * lap;
        while (next < count && (times[next] ?? lap) < time) next++;
        const [from, to] = [times[next - 1] ?? 0, times[next] ?? lap];
        return ((next - 1 + (time - from) / (to - from || 1)) / count) * long;
    });
    return { long, lap, places, rail: railOf(curve) };
}

export function alongAt({ places, lap, long }: Circuit, seconds: number): number {
    const share = seconds / lap;
    const laps = Math.floor(share);
    const at = (share - laps) * SHARES;
    const [from, to] = [places[Math.floor(at)] ?? 0, places[Math.floor(at) + 1] ?? long];
    return laps * long + from + (to - from) * (at % 1);
}

// Where a car that faces along its first axis stands, seen from the middle of its ride.
export function placeOn(
    { rail, long }: Circuit,
    along: number,
    [x, z]: readonly [number, number],
    out: Matrix4,
): void {
    const at = ((((along / long) % 1) + 1) % 1) * (rail.length / 6 - 1);
    const [i, share] = [Math.floor(at) * 6, at % 1];
    const read = (k: number) => {
        const from = rail[i + k] ?? 0;
        return from + ((rail[i + k + 6] ?? from) - from) * share;
    };
    const [dx, dy, dz] = [read(3), read(4), read(5)];
    shift(out.identity(), read(0) - x, read(1), read(2) - z);
    roll(spin(out, Math.atan2(-dz, dx)), Math.atan2(dy, Math.hypot(dx, dz)));
}
