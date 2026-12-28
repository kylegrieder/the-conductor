import type { RideData } from '../shared/ride-data';

const REFRESH_MS = 60_000;
const TIMEOUT_MS = 20_000;

function isRideData(value: unknown): value is RideData {
    if (typeof value !== 'object' || value === null) return false;
    const { version, records, lanes, reliability } = value as Partial<RideData>;
    return version === 1 && !!records && !!lanes && !!reliability;
}

export interface RideDataFeed {
    latest(): RideData | undefined;
    // Asks for a newer copy if it is time for one.
    want(): void;
    stop(): void;
}

export function startRideData(onChange: () => void): RideDataFeed {
    let data: RideData | undefined;
    let asked = -Infinity;
    let stopped = false;

    async function ask(): Promise<void> {
        try {
            const response = await fetch('/api/rides', { signal: AbortSignal.timeout(TIMEOUT_MS) });
            const answer: unknown = response.ok ? await response.json() : undefined;
            if (stopped || !isRideData(answer)) return;
            data = answer;
            onChange();
        } catch {
            /* The card is whole without this, and asks again in a minute. */
        }
    }

    return {
        latest: () => data,
        want() {
            const now = performance.now();
            if (now - asked < REFRESH_MS) return;
            asked = now;
            void ask();
        },
        stop() {
            stopped = true;
        },
    };
}
