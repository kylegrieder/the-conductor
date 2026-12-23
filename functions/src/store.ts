import type { Firestore } from 'firebase-admin/firestore';

import type { ParkState } from './park-state';
import type { Store } from './poll';

const COLLECTION = 'park';
const STATE = 'state-v1';
const SNAPSHOT = 'snapshot-v1';

// Firestore cannot hold arrays inside arrays, so each document holds one JSON string.
export function createStore(db: Firestore): Store {
    const read = async (id: string): Promise<string | null> => {
        const json: unknown = (await db.collection(COLLECTION).doc(id).get()).get('json');
        return typeof json === 'string' ? json : null;
    };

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
