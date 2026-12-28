import { describe, expect, it, vi } from 'vitest';

import { planCrowd } from '../page/scene/crowd-plan';
import { planInBackground } from '../page/scene/crowd-planner';
import { RESORT } from './map-fixture';

type Reply = (
    worker: EventTarget,
    order: { map: typeof RESORT; seed: number; count: number },
) => void;

function hired(reply: Reply) {
    const worker = Object.assign(new EventTarget(), {
        terminate: vi.fn(),
        postMessage: (order: Parameters<Reply>[1]) => reply(worker, structuredClone(order)),
    });
    return worker as unknown as Worker & { terminate: ReturnType<typeof vi.fn> };
}

describe('planning the crowd in the background', () => {
    it('gets the very same guests from a worker', async () => {
        const worker = hired((self, { map, seed, count }) => {
            const data = structuredClone(planCrowd(map, seed, count));
            self.dispatchEvent(Object.assign(new Event('message'), { data }));
        });
        const plan = await planInBackground(RESORT, 13, 300, () => worker);
        expect(plan).toEqual(planCrowd(RESORT, 13, 300));
        // Stops that share their rides must still do so, because each list is only weighed once.
        const lists = ({ stops }: typeof plan) =>
            new Set(stops.flat().map(({ near }) => near)).size;
        expect(lists(plan)).toBe(lists(planCrowd(RESORT, 13, 300)));
        expect(worker.terminate).toHaveBeenCalled();
    });

    it.each([
        [
            'cannot be made',
            () => {
                throw new Error('blocked');
            },
        ],
        ['fails', () => hired((self) => self.dispatchEvent(new Event('error')))],
    ])('plans on the page when a worker %s', async (_, hire) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const plan = await planInBackground(RESORT, 13, 50, hire);
        expect(plan.guests).toHaveLength(50);
        warn.mockRestore();
    });
});
