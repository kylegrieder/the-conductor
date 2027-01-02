import { CatmullRomCurve3, Vector3 } from 'three';

// The top of the water in ground.ts.
export const WATER = 0.035;

// A place on the way, how high the water is there, and the pace that boats keep from there on.
export type Buoy = readonly [x: number, z: number, water?: number, pace?: number];

export interface Route {
    readonly line: readonly Buoy[];
    // In tens of metres a second.
    readonly pace: number;
    // How many seconds a boat takes to come round, most of what is left over going to its halts.
    readonly lap: number;
    // Half the width that its boats need.
    readonly beam: number;
    // Which places along the line it stops at, which is only its dock unless given.
    readonly halts?: readonly number[];
}

export interface Course {
    readonly curve: CatmullRomCurve3;
    readonly length: number;
    readonly lap: number;
    // How long a boat stands at each halt.
    readonly wait: number;
    // How far along the course a boat has come, some seconds after reaching its first halt.
    alongAt(seconds: number): number;
    // Where the water's surface is, some way along.
    pointAt(along: number, at: Vector3): Vector3;
}

const STEP = 0.05;
const TICK = 0.1;
// How hard water pulls a boat down a drop, once the flume has taken its share.
const PULL = 0.6;
// How far a boat runs on before it is back to its usual pace.
const RUN_ON = 0.6;
// How gently boats stop and set off, and the pace at which they touch the dock.
const [BRAKING, TOUCH] = [0.02, 0.02];

const wrap = (value: number, whole: number) => ((value % whole) + whole) % whole;

function measured(line: readonly Buoy[]) {
    const curve = new CatmullRomCurve3(
        line.map(([x, z, water = WATER]) => new Vector3(x, water, z)),
        true,
        'centripetal',
    );
    curve.arcLengthDivisions = line.length * 40;
    const count = Math.ceil(curve.getLength() / STEP);
    const points = curve.getSpacedPoints(count);
    const buoyAt = Array.from({ length: count }, (_, i) =>
        Math.floor(curve.getUtoTmapping(i / count, 0) * line.length + 1e-6),
    );
    return { curve, length: curve.getLength(), count, points, buoyAt };
}

function pacesOf(line: readonly Buoy[], pace: number, buoyAt: readonly number[]): number[] {
    const kept = line.reduce<number[]>(
        (all, [, , , own]) => [...all, own ?? all.at(-1) ?? pace],
        [],
    );
    return buoyAt.map((buoy) => kept[buoy % line.length] ?? pace);
}

// The speed over each step, after a second time round has carried the first one's drops through.
function speedsOf(points: readonly Vector3[], paces: readonly number[], halts: readonly number[]) {
    const count = paces.length;
    const step = (i: number) => Math.abs(wrap(i + count / 2, count) - count / 2);
    let speed = paces[0] ?? 0;
    const speeds: number[] = [];
    for (let i = 0; i < count * 2; i++) {
        const here = i % count;
        const fall = (points[here]?.y ?? 0) - (points[here + 1]?.y ?? 0);
        speed += ((paces[here] ?? 0) - speed) * (STEP / RUN_ON);
        if (fall > 0) speed = Math.sqrt(speed ** 2 + 2 * PULL * fall);
        const toDock = Math.min(...halts.map((halt) => step(here - halt))) * STEP;
        speeds[here] = Math.min(speed, Math.sqrt(TOUCH ** 2 + 2 * BRAKING * toDock));
    }
    return speeds;
}

// Works out a whole lap beforehand, so that finding a boat's place later takes a lookup.
export function chartCourse({ line, pace, lap, halts = [0] }: Route): Course {
    const { curve, length, count, points, buoyAt } = measured(line);
    const stops = halts.map((halt) => buoyAt.findIndex((buoy) => buoy >= halt));
    const speeds = speedsOf(points, pacesOf(line, pace, buoyAt), stops);
    const each = length / count;
    const running = speeds.reduce((sum, speed) => sum + each / speed, 0);
    const wait = stops.length ? (lap - running) / stops.length : 0;
    // Without a dock to use up what is left, the whole lap is stretched a little instead.
    const stretch = stops.length ? 1 : lap / running;
    const ticks = Math.round(lap / TICK);
    const alongs = new Float32Array(ticks + 1);
    let [time, tick] = [0, 0];
    speeds.forEach((speed, i) => {
        if (stops.includes(i)) time += wait;
        for (; tick <= ticks && tick * TICK <= time; tick++) alongs[tick] = i * each;
        const took = (each / speed) * stretch;
        for (; tick <= ticks && tick * TICK <= time + took; tick++) {
            alongs[tick] = (i + (tick * TICK - time) / took) * each;
        }
        time += took;
    });
    alongs.fill(length, tick);
    return {
        curve,
        length,
        lap,
        wait,
        alongAt(seconds) {
            const at = (wrap(seconds, lap) / lap) * ticks;
            const [low, share] = [Math.floor(at), at % 1];
            return (alongs[low] ?? 0) * (1 - share) + (alongs[low + 1] ?? length) * share;
        },
        pointAt(along, at) {
            const place = wrap(along, length) / each;
            const [from, to] = [points[Math.floor(place)], points[Math.floor(place) + 1]];
            return from && to ? at.lerpVectors(from, to, place % 1) : at;
        },
    };
}

const [bow, stern] = [new Vector3(), new Vector3()];

// Rests both ends of a boat on the water, which tips it over the edge of a drop by itself.
export function floatBoat(
    course: Course,
    along: number,
    reach: number,
    at: Vector3,
    ahead: Vector3,
): void {
    course.pointAt(along + reach, bow);
    course.pointAt(along - reach, stern);
    at.addVectors(bow, stern).multiplyScalar(0.5);
    ahead.subVectors(bow, stern).normalize();
}
