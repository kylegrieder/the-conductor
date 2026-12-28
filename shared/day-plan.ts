import type { Park } from './contract';

const MINUTE = 60_000;
const STEP = 5 * MINUTE;
// Estimates, and generous ones, so that nobody has to run.
const WALK = { land: 5, park: 10, resort: 20 } as const;
const ON_BOARD = 10;

export interface PlanRide {
    readonly id: string;
    readonly park: Park;
    readonly land: string;
    // Nothing for a time when it is not expected to run.
    waitAt(at: number): number | undefined;
    // When it next starts to run after a time, for a ride that opens late or pauses.
    nextAt?(at: number): number | undefined;
}

export interface PlanStop {
    readonly ride: string;
    // When to join the line.
    readonly at: number;
    readonly wait: number;
}

export interface DayPlan {
    readonly stops: readonly PlanStop[];
    readonly end: number;
    readonly left: readonly string[];
}

export function walkBetween(from: PlanRide | undefined, to: PlanRide): number {
    if (!from) return 0;
    if (from.park !== to.park) return WALK.resort;
    return from.land === to.land ? WALK.land : WALK.park;
}

const onStep = (at: number) => Math.ceil(at / STEP) * STEP;

// Tries every order, which is quick enough for the few rides that fit in a day.
export function planDay(rides: readonly PlanRide[], from: number, until = Infinity): DayPlan {
    let best: Pick<DayPlan, 'stops' | 'end'> = { stops: [], end: from };

    function visit(stops: readonly PlanStop[], end: number, left: readonly PlanRide[]): void {
        const longer = stops.length - best.stops.length;
        if (longer > 0 || (longer === 0 && end < best.end)) best = { stops, end };
        const most = stops.length + left.length;
        if (most < best.stops.length || (most === best.stops.length && end >= best.end)) return;
        const last = stops.at(-1);
        const here = last && rides.find(({ id }) => id === last.ride);
        for (const ride of left) {
            const there = end + walkBetween(here, ride) * MINUTE;
            const soonest = onStep(there);
            const isRunning = ride.waitAt(soonest) !== undefined;
            const at = isRunning ? soonest : onStep(ride.nextAt?.(soonest) ?? soonest);
            const wait = ride.waitAt(at);
            if (wait === undefined) continue;
            const done = at + (wait + ON_BOARD) * MINUTE;
            if (done > until) continue;
            const rest = left.filter((other) => other !== ride);
            visit([...stops, { ride: ride.id, at, wait }], done, rest);
        }
    }

    visit([], from, rides);
    const fitted = new Set(best.stops.map(({ ride }) => ride));
    return { ...best, left: rides.map(({ id }) => id).filter((id) => !fitted.has(id)) };
}
