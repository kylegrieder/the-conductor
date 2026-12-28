import type { Park } from '../../../shared/contract';
import type { RecordBook } from '../../../shared/record-book';
import type { FeedClient } from '../feed/client';
import { attempt } from '../feed/sources';
import { parseHistory } from '../feed/themeparks';
import { log } from '../log';
import {
    addDay,
    daysFrom,
    digestDay,
    dueDate,
    isLastChance,
    type DayDigest,
    type Tried,
} from './digest';

const PARKS: readonly Park[] = ['dl', 'dca'];

export interface Records {
    readonly book: RecordBook;
    // When each day that could not be read was last asked for.
    readonly tried: Tried;
}

export interface RecordStore {
    load(): Promise<Records>;
    // Keeps the book and the day that was added to it together, or neither.
    save(records: Records, added?: DayDigest): Promise<void>;
    snapshot(): Promise<string | null>;
}

type History = Pick<FeedClient, 'history' | 'knownGaps'>;

async function readDay(client: History, date: string, now: number): Promise<DayDigest> {
    const parks = await Promise.all(
        PARKS.map(async (park) => {
            const [day, next, gaps] = await Promise.all([
                client.history(park, date),
                // Its first hours are the end of a park day that ran past midnight.
                client.history(park, daysFrom(date, 1)),
                client.knownGaps(park),
            ]);
            const readings = [day, next].flatMap((payload) => parseHistory(payload).readings);
            return { readings, gaps };
        }),
    );
    return digestDay(
        date,
        parks.flatMap(({ readings }) => readings),
        parks.flatMap(({ gaps }) => gaps),
        isLastChance(date, now),
    );
}

// The waits are already saved by now, and nothing here is worth failing the whole run for.
export async function updateRecords(
    client: History,
    store: RecordStore,
    now: number,
    reach: number,
): Promise<void> {
    await attempt('record book', async () => {
        const { book, tried } = await store.load();
        const date = dueDate(book, tried, now, reach);
        if (!date) return;
        const day = await attempt(`history of ${date}`, () => readDay(client, date, now));
        if (!day) return store.save({ book, tried: { ...tried, [date]: now } });
        const { [date]: _, ...others } = tried;
        await store.save({ book: addDay(book, day), tried: others }, day);
        log('info', 'records.day_added', { date, days: book.days.length + 1 });
    });
}
