import { STEP_MS, type ParkSnapshot } from '../../shared/contract';
import { lampsAt } from '../../shared/park-now';

// How far the lamps of the parks go down before the last bus turns in.
const DIMMED = 0.5;

export interface BusHours {
    // `shown` is the moment on the map, and nobody knows more than that about the minute after it.
    areOn(snapshot: ParkSnapshot | undefined, now: number, at: number, shown?: number): boolean;
}

export function createBusHours(): BusHours {
    let known: ParkSnapshot | undefined;
    // Every bus asks in every picture, and the answer changes only from one sample to the next.
    const answers = new Map<string, boolean>();
    return {
        areOn(snapshot, now, at, shown = at) {
            if (snapshot !== known) answers.clear();
            known = snapshot;
            if (!snapshot) return true;
            const asked = shown <= now ? Math.min(at, now) : at;
            const step = Math.round((asked - snapshot.end) / STEP_MS);
            const key = `${step} ${asked > now} ${asked === now}`;
            const found = answers.get(key);
            if (found !== undefined) return found;
            const answer = lampsAt(snapshot, now, asked) >= DIMMED;
            answers.set(key, answer);
            return answer;
        },
    };
}
