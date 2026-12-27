import type { RideLook } from '../../shared/park-now';
import type { ResortMap } from '../map/types';

const REACH = 14;
const SPREAD = 5;
const OPEN_MINUTES = 5;
// Leaves room for the busiest corners to fill beyond their park's average.
const USUAL = 0.8;
const [CALM, DRAW, MOST] = [0.6, 0.4, 2.2];

export interface NearRide {
    readonly id: string;
    readonly share: number;
}

// The rides that draw guests to a spot, the closest of them most strongly.
export function nearRides({ rides }: Pick<ResortMap, 'rides'>, x: number, z: number): NearRide[] {
    return rides.flatMap((ride) => {
        const away = Math.hypot(ride.x - x, ride.z - z);
        return away < REACH ? [{ id: ride.id, share: 1 / (1 + (away / SPREAD) ** 2) }] : [];
    });
}

function minutesOf(look: RideLook): number | undefined {
    if ('minutes' in look) return look.minutes;
    if (look.kind === 'open') return OPEN_MINUTES;
    return look.kind === 'unknown' || look.kind === 'no-forecast' ? undefined : 0;
}

// How busy a spot is beside the rest of its park, by the waits around it.
export function pullOf(looks: readonly RideLook[]): (near: readonly NearRide[]) => number {
    const waits = new Map(
        looks.flatMap((look) => {
            const minutes = minutesOf(look);
            return minutes === undefined ? [] : [[look.id, minutes] as const];
        }),
    );
    const average = [...waits.values()].reduce((sum, wait) => sum + wait, 0) / (waits.size || 1);
    if (!waits.size) return () => 1;
    return (near) => {
        let [sum, shares] = [0, 0];
        for (const { id, share } of near) {
            const wait = waits.get(id);
            if (wait === undefined) continue;
            sum += wait * share;
            shares += share;
        }
        if (!shares || !average) return USUAL;
        return USUAL * (CALM + DRAW * Math.min(sum / shares / average, MOST));
    };
}
