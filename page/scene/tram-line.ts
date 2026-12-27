import { CatmullRomCurve3, Vector3 } from 'three';

import type { ResortMap } from '../map/types';
import { evenPace } from './even-pace';
import { points } from './outline';

export const TRAM = { width: 0.24, height: 0.33, cars: 5, pitch: 0.78, fleet: 4 } as const;
// From the front of the tractor to the back of the last car, measured from the tractor's middle.
export const TRAM_REACH = { ahead: 0.32, behind: TRAM.cars * TRAM.pitch + 0.4 } as const;
// Both ways share one road, where the trams keep to the left of its middle.
const ASIDE = 0.2;
const SPEED = 1.15;
const PICK_UP = 0.35;
const WAIT = 9;
// Where the middle of a waiting tram stands: at the structures, then on both sides of the Esplanade.
const STOPS = [
    [-21.2, -0.76],
    [-21.2, 1],
    [-51.12, -53.9],
] as const;

export interface TramLine {
    readonly curve: CatmullRomCurve3;
    readonly length: number;
    // How far along the loop the tractor waits at each stop.
    readonly stops: readonly number[];
    // Seconds for a tram to come round again.
    readonly period: number;
    // How far along the loop a tractor is, some seconds after the first tram set out.
    along(seconds: number): number;
}

function laneOf({ surroundings: { tramway } }: Pick<ResortMap, 'surroundings'>): Vector3[] {
    const middle = points(tramway);
    const shared = middle.map((a, i) => middle.some((b, j) => i !== j && a.distanceTo(b) < 0.05));
    return middle.map(({ x, y }, i) => {
        const count = middle.length;
        const [before, after] = [middle[(i + count - 1) % count], middle[(i + 1) % count]];
        if (!shared[i] || !before || !after) return new Vector3(x, 0, y);
        const ahead = new Vector3(after.x - before.x, 0, after.y - before.y).normalize();
        return new Vector3(x + ahead.z * ASIDE, 0, y - ahead.x * ASIDE);
    });
}

function nearestAlong(curve: CatmullRomCurve3, length: number, [x, z]: readonly number[]): number {
    const count = Math.ceil(length / 0.05);
    const gaps = curve
        .getSpacedPoints(count)
        .map((at) => Math.hypot(at.x - (x ?? 0), at.z - (z ?? 0)));
    return (gaps.indexOf(Math.min(...gaps)) / count) * length;
}

// How far a tram has come from one stop towards the next, speeding up and slowing down evenly.
function between(leg: number, seconds: number): number {
    const ramp = SPEED / PICK_UP;
    const whole = leg / SPEED + ramp;
    const t = Math.min(Math.max(seconds, 0), whole);
    if (t < ramp) return (PICK_UP * t * t) / 2;
    if (t > whole - ramp) return leg - (PICK_UP * (whole - t) ** 2) / 2;
    return (SPEED * ramp) / 2 + SPEED * (t - ramp);
}

export function tramLine(map: Pick<ResortMap, 'surroundings'>): TramLine {
    const curve = evenPace(new CatmullRomCurve3(laneOf(map), true, 'centripetal'));
    const length = curve.getLength();
    const half = (TRAM_REACH.behind - TRAM_REACH.ahead) / 2;
    const stops = STOPS.map((stop) => (nearestAlong(curve, length, stop) + half) % length);
    const legs = stops.map((from, i) => {
        const to = stops[(i + 1) % stops.length] ?? from;
        const leg = (((to - from) % length) + length) % length;
        return { from, leg, lasts: WAIT + leg / SPEED + SPEED / PICK_UP };
    });
    const period = legs.reduce((sum, { lasts }) => sum + lasts, 0);
    return {
        curve,
        length,
        stops,
        period,
        along(seconds) {
            let left = ((seconds % period) + period) % period;
            for (const { from, leg, lasts } of legs) {
                if (left < lasts) return (from + between(leg, left - WAIT)) % length;
                left -= lasts;
            }
            return stops[0] ?? 0;
        },
    };
}

// Where the tractor and each of its cars are, as distances along the loop.
export function tramParts(line: TramLine, tram: number, seconds: number): readonly number[] {
    const front = line.along(seconds + (tram / TRAM.fleet) * line.period);
    return Array.from({ length: TRAM.cars + 1 }, (_, i) => {
        return (front - i * TRAM.pitch + line.length) % line.length;
    });
}
