import type { Firestore } from 'firebase-admin/firestore';

import { NO_RIDE_DATA, type RideData } from '../../shared/ride-data';

import type { ParkState } from './park-state';
import type { Store } from './poll';

const COLLECTION = 'park';
const STATE = 'state-v1';
const SNAPSHOT = 'snapshot-v1';
const RIDE_DATA = 'rides-v1';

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
