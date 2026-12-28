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
        const planned = planCrowd(RESORT, 13, 300);
        const worker = hired((self, { map, seed, count }) => {
            expect([map, seed, count]).toEqual([RESORT, 13, 300]);
            const data = structuredClone(planned);
            self.dispatchEvent(Object.assign(new Event('message'), { data }));
        });
        const plan = await planInBackground(RESORT, 13, 300, () => worker)();
        expect(plan).toEqual(planned);
        // Stops that share their rides must still do so, because each list is only weighed once.
        const lists = ({ stops }: typeof plan) =>
            new Set(stops.flat().map(({ near }) => near)).size;
        expect(lists(plan)).toBe(lists(planned));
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
        const plan = await planInBackground(RESORT, 13, 50, hire)();
        expect(plan.guests).toHaveLength(50);
        warn.mockRestore();
    });

    it('waits only briefly for a stalled worker once the park needs its guests', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        vi.useFakeTimers();
        const worker = hired(() => {});
        const finish = planInBackground(RESORT, 13, 50, () => worker);
        await vi.advanceTimersByTimeAsync(60_000);
        expect(worker.terminate).not.toHaveBeenCalled();
        const plan = finish();
        await vi.advanceTimersByTimeAsync(3000);
        expect((await plan).guests).toHaveLength(50);
        expect(worker.terminate).toHaveBeenCalled();
        vi.useRealTimers();
        warn.mockRestore();
    });
});
