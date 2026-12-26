import type { CatmullRomCurve3 } from 'three';

const RUNNING = 78;
const STOPPED = 14;
export const CYCLE = RUNNING + STOPPED;
export const CARS = 5;
// From the tip of the cowcatcher back to the first car's middle, then from car to car.
export const FIRST_CAR = 1.26;
export const CAR_PITCH = 0.66;
export const TRAIN_LENGTH = FIRST_CAR + (CARS - 0.5) * CAR_PITCH;
// The trains leave a few seconds apart, so that they don't move as one.
const LATE = [0, 5, 2, 7] as const;
// The share of each run spent gathering speed, and again slowing down.
const GATHERING = 0.12;

const PLATFORMS = [
    { name: 'tomorrowland', x: 27.5, z: -29.8 },
    { name: 'main street', x: 0, z: -9 },
    { name: 'new orleans square', x: -26.78, z: -22.96 },
    { name: 'toontown', x: 2.26, z: -64.16 },
] as const;

export interface Stop {
    readonly name: string;
    // How far along the track the middle of its platform is.
    readonly at: number;
}

export function railroadStops(curve: CatmullRomCurve3): readonly Stop[] {
    const length = curve.getLength();
    const spots = curve.getSpacedPoints(2000);
    return PLATFORMS.map(({ name, x, z }) => {
        let [nearest, gap] = [0, Infinity];
        spots.forEach((spot, i) => {
            const away = Math.hypot(spot.x - x, spot.z - z);
            if (away < gap) [nearest, gap] = [i, away];
        });
        return { name, at: (nearest / 2000) * length };
    });
}

function eased(share: number): number {
    const top = 2 * GATHERING * (1 - GATHERING);
    if (share < GATHERING) return share ** 2 / top;
    if (share > 1 - GATHERING) return 1 - (1 - share) ** 2 / top;
    return (share - GATHERING / 2) / (1 - GATHERING);
}

// How far along the track each train's front is. All four move on by one station together, so one
// of them is always at or between each pair of stations.
export function timetable(
    stops: readonly Stop[],
    length: number,
): (train: number, seconds: number) => number {
    const station = (i: number) =>
        (stops[i % stops.length]?.at ?? 0) + Math.floor(i / stops.length) * length;
    return (train, seconds) => {
        const since = seconds + CYCLE - (LATE[train] ?? 0);
        const run = Math.floor(since / CYCLE);
        const share = Math.max(0, (since % CYCLE) - STOPPED) / RUNNING;
        const [from, to] = [station(train + run), station(train + run + 1)];
        return from + (to - from) * eased(share) + TRAIN_LENGTH / 2;
    };
}
