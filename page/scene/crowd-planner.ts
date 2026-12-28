import type { ResortMap } from '../map/types';
import { planCrowd, type CrowdPlan } from './crowd-plan';
import type { CrowdOrder } from './crowd-worker';

// Counted from when everything else is ready, because only then does the wait hold anyone up.
const LONGEST_WAIT_MS = 3000;

export type Hire = () => Worker;
const hireWorker: Hire = () =>
    new Worker(new URL('./crowd-worker.ts', import.meta.url), { type: 'module' });

function ask(order: CrowdOrder, hire: Hire) {
    let worker: Worker | undefined;
    const plan = new Promise<CrowdPlan | undefined>((resolve) => {
        const fail = () => resolve(undefined);
        try {
            worker = hire();
            worker.addEventListener('message', ({ data }: MessageEvent<CrowdPlan>) =>
                resolve(data),
            );
            worker.addEventListener('error', fail);
            worker.addEventListener('messageerror', fail);
            worker.postMessage(order);
        } catch {
            fail();
        }
    });
    return { plan, stop: () => worker?.terminate() };
}

// Plans the guests while the rest of the park is built, or on the page where a worker cannot.
export function planInBackground(
    map: ResortMap,
    seed: number,
    count: number,
    hire: Hire = hireWorker,
): () => Promise<CrowdPlan> {
    const { plan, stop } = ask({ map, seed, count }, hire);
    return async () => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const late = new Promise<undefined>((resolve) => {
            timer = setTimeout(() => resolve(undefined), LONGEST_WAIT_MS);
        });
        const planned = await Promise.race([plan, late]);
        clearTimeout(timer);
        stop();
        if (planned) return planned;
        console.warn('The crowd worker failed, so the crowd is planned on the page');
        return planCrowd(map, seed, count);
    };
}
