import { CatmullRomCurve3, CylinderGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import type { Put } from './pieces';
import { sweep } from './sweep';
import { addTimber } from './timber';
import { PASSING_TRACK, RAIL_GAUGE, TROLLEY_CURVE, TROLLEY_LENGTH, wireHigh } from './trolley-line';

const POST_GREEN = '#2f4a40';
const STEPS = 330;
const SIDING_STEPS = 40;

// Where the poles of the wire stand: how far along the track, and how far to its right.
const POLES: readonly (readonly [along: number, aside: number])[] = [
    [0.5, 0.34],
    [2.75, 0.72],
    [4.9, 0.72],
    [6.4, 0.72],
    [7.9, 0.72],
    [10.2, 0.4],
    [11.9, 0.4],
    [13.4, 0.4],
    [14.9, 0.4],
    [16.4, 0.4],
    [18.4, 0.4],
    [20.6, -0.42],
    [22.5, -0.42],
    [25, 0.62],
    [27.4, 0.74],
    [29.6, 0.82],
    [31.8, 0.82],
    [34, 0.72],
    [36.6, 0.54],
    [38.8, 0.54],
    [41, 0.54],
];

interface Pole {
    readonly foot: Vector3;
    readonly wire: Vector3;
}

export function trolleyPoles(): readonly Pole[] {
    return POLES.map(([along, aside]) => {
        const share = along / TROLLEY_LENGTH;
        const at = TROLLEY_CURVE.getPointAt(share);
        const wire = at.setY(wireHigh(at.z));
        const ahead = TROLLEY_CURVE.getTangentAt(share);
        const right = new Vector3(-ahead.z, 0, ahead.x);
        return { wire, foot: wire.clone().addScaledVector(right, aside).setY(0) };
    });
}

// The line that runs a little to one side of the track, at some height.
function beside(
    aside: number,
    heightAt: (z: number) => number,
    track: CatmullRomCurve3 = TROLLEY_CURVE,
    steps = STEPS,
): CatmullRomCurve3 {
    const stops = Array.from({ length: steps + 1 }, (_, i) => {
        const at = track.getPointAt(i / steps);
        const { x, z } = track.getTangentAt(i / steps);
        return at.add(new Vector3(-z * aside, heightAt(at.z), x * aside));
    });
    return new CatmullRomCurve3(stops, false, 'centripetal');
}

const onRoad = () => 0.006;
export function addTrolleyRails(put: Put): void {
    for (const side of [-1, 1]) {
        const rail = beside((side * RAIL_GAUGE) / 2, onRoad);
        put(sweep(rail, STEPS, 0.016, 0.012), '#6f6a66', [0, 0, 0]);
        const siding = beside((side * RAIL_GAUGE) / 2, onRoad, PASSING_TRACK, SIDING_STEPS);
        put(sweep(siding, SIDING_STEPS, 0.016, 0.012), '#6f6a66', [0, 0, 0]);
    }
    put(sweep(beside(0, wireHigh), STEPS, 0.007, 0.007), '#3a3a3a', [0, 0, 0]);
    for (const { foot, wire } of trolleyPoles()) {
        const top = wire.y + 0.1;
        put(new CylinderGeometry(0.012, 0.017, top, 6), POST_GREEN, [foot.x, top / 2, foot.z]);
        put(new CylinderGeometry(0.024, 0.032, 0.1, 6), POST_GREEN, [foot.x, 0.05, foot.z]);
        const arm = wire.y + 0.045;
        addTimber(put, POST_GREEN, [foot.x, arm, foot.z], [wire.x, arm, wire.z], 0.012);
        addTimber(put, POST_GREEN, [wire.x, arm, wire.z], [wire.x, wire.y, wire.z], 0.008);
    }
}

export const trolleyFootprints = (): readonly Flat[] =>
    trolleyPoles().map(({ foot }) => circle(foot.x, foot.z, 0.035));
