import { SAMPLES, STEP_MS, type ParkSnapshot } from '../../shared/contract';
import { paceAt } from '../../shared/traffic';
import { daySeconds } from './motion';

const LAST = SAMPLES - 1;
// How long the latest measurement stands while a new one is awaited.
const STANDS_MS = 1_200_000;
// Further than this from the moment before, the visitor has chosen another one.
const NEAR_MS = 60_000;

type Gone = (at: number) => number;

function measured({ end, traffic = [] }: ParkSnapshot): Gone {
    // Each measurement belongs to the middle of its five minutes
    const start = end - (LAST + 0.5) * STEP_MS;
    const paces = Array.from({ length: SAMPLES }, (_, i) => paceAt(traffic[i]));
    let total = 0;
    const before = paces.map((pace) => (total += pace * STEP_MS) - pace * STEP_MS);
    const since = (at: number) => {
        const step = Math.min(Math.floor((at - start) / STEP_MS), LAST);
        if (step < 0) return at - start;
        const into = at - start - step * STEP_MS;
        const late = Math.max(at - end - STANDS_MS, 0);
        return (before[step] ?? 0) + (into - late) * (paces[step] ?? 1) + late;
    };
    // Counted from a time that every snapshot of the same day holds
    const morning = since(end - daySeconds(end) * 1000);
    return (at) => (since(at) - morning) / 1000;
}

export interface Road {
    // How far traffic has gone by then, in seconds on a clear road.
    gone(snapshot: ParkSnapshot | undefined, at: number): number;
}

export function createRoad(): Road {
    let known: ParkSnapshot | undefined;
    let measure: Gone = daySeconds;
    let [last, reached, shift] = [NaN, 0, 0];
    return {
        gone(snapshot, at) {
            if (snapshot !== known) {
                known = snapshot;
                measure = snapshot?.traffic ? measured(snapshot) : daySeconds;
                // A new measurement also covers minutes already driven, which would move every car aside
                shift = Number.isNaN(last) ? 0 : reached - measure(last);
            }
            if (!(Math.abs(at - last) < NEAR_MS)) shift = 0;
            last = at;
            reached = measure(at) + shift;
            return reached;
        },
    };
}
