import type { RideDataClient } from './feed/client';
import { readRideData } from './feed/ride-data';
import { attempt } from './feed/sources';
import type { RideDataStore } from './store';

// The waits are already saved by now, and nothing here is worth failing the whole run for.
export async function updateRideData(
    client: RideDataClient | null,
    store: RideDataStore,
    now: number,
): Promise<void> {
    if (!client) return;
    await attempt('ride data', async () => {
        await store.save(await readRideData(client, await store.load(), now));
    });
}
