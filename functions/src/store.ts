import type { Firestore } from 'firebase-admin/firestore';

import { EMPTY_BOOK, type RecordBook } from '../../shared/record-book';
import { NO_RIDE_DATA, type RideData } from '../../shared/ride-data';

import type { ParkState } from './park-state';
import type { Store } from './poll';
import type { RecordStore } from './records/update';

const COLLECTION = 'park';
const STATE = 'state-v1';
const SNAPSHOT = 'snapshot-v1';
const RIDE_DATA = 'rides-v1';
const RECORDS = 'records-v1';
const DAYS = 'days';

// Firestore cannot hold arrays inside arrays, so each document holds one JSON string.
export interface RideDataStore {
    load(): Promise<RideData>;
    save(data: RideData): Promise<void>;
    snapshot(): Promise<string | null>;
}

const readJson = async (db: Firestore, id: string): Promise<string | null> => {
    const json: unknown = (await db.collection(COLLECTION).doc(id).get()).get('json');
    return typeof json === 'string' ? json : null;
};

export function createRideDataStore(db: Firestore): RideDataStore {
    return {
        async load() {
            const json = await readJson(db, RIDE_DATA);
            return json === null ? NO_RIDE_DATA : (JSON.parse(json) as RideData);
        },
        async save(data) {
            await db
                .collection(COLLECTION)
                .doc(RIDE_DATA)
                .set({ json: JSON.stringify(data) });
        },
        snapshot: () => readJson(db, RIDE_DATA),
    };
}

export function createRecordStore(db: Firestore): RecordStore {
    const records = db.collection(COLLECTION).doc(RECORDS);
    return {
        async load() {
            const saved = await records.get();
            const { json, tried } = (saved.data() ?? {}) as { json?: string; tried?: string };
            return {
                book: json ? (JSON.parse(json) as RecordBook) : EMPTY_BOOK,
                tried: tried ? (JSON.parse(tried) as Record<string, number>) : {},
            };
        },
        async save({ book, tried }, added) {
            const batch = db.batch();
            batch.set(records, { json: JSON.stringify(book), tried: JSON.stringify(tried) });
            if (added) {
                batch.set(db.collection(DAYS).doc(added.date), { json: JSON.stringify(added) });
            }
            await batch.commit();
        },
        snapshot: () => readJson(db, RECORDS),
    };
}

export function createStore(db: Firestore): Store {
    const read = (id: string) => readJson(db, id);

    return {
        async load() {
            const json = await read(STATE);
            return json === null ? null : (JSON.parse(json) as ParkState);
        },
        async save(state, snapshot) {
            const batch = db.batch();
            batch.set(db.collection(COLLECTION).doc(STATE), { json: JSON.stringify(state) });
            batch.set(db.collection(COLLECTION).doc(SNAPSHOT), { json: JSON.stringify(snapshot) });
            await batch.commit();
        },
        snapshot: () => read(SNAPSHOT),
    };
}
