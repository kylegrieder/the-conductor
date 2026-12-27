import { describe, expect, it } from 'vitest';

import { packQueues, unpackQueues } from '../page/map/packed-queues';
import packed from '../page/map/queues.json';
import { queueLines } from '../page/scene/queue-lines';
import { RESORT } from './map-fixture';

describe('the saved queues', () => {
    it('are those of the map as it is now, or `npm run queues` has to be run', () => {
        expect(packed).toEqual(packQueues(queueLines(RESORT)));
        // Working out every queue is slow on a busy machine.
    }, 20_000);

    it('come back as they were to within a centimetre', () => {
        const lines = new Map([['ride', [[1.23456, -7.5] as const, [1.3, -7.41] as const]]]);
        expect(unpackQueues(packQueues(lines)).get('ride')).toEqual([
            [1.235, -7.5],
            [1.3, -7.41],
        ]);
    });
});
