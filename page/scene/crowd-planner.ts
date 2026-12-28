import type { ResortMap } from '../map/types';
import { planCrowd, type CrowdPlan } from './crowd-plan';
import type { CrowdOrder } from './crowd-worker';

// Far longer than any device should need, so only a worker that has stalled gets there.
const LONGEST_WAIT_MS = 15_000;

export type Hire = () => Worker;
const hireWorker: Hire = () =>
    new Worker(new URL('./crowd-worker.ts', import.meta.url), { type: 'module' });

// Plans the guests while the rest of the park is built, or right here where a worker cannot.
export async function planInBackground(
    map: ResortMap,
    seed: number,
    count: number,
    hire: Hire = hireWorker,
): Promise<CrowdPlan> {
    let worker: Worker | undefined;
    let late: ReturnType<typeof setTimeout> | undefined;
    try {
        const hired = (worker = hire());
        return await new Promise<CrowdPlan>((resolve, reject) => {
            const fail = () => reject(new Error('The crowd worker failed'));
            hired.addEventListener('message', ({ data }: MessageEvent<CrowdPlan>) => resolve(data));
            hired.addEventListener('error', fail);
            hired.addEventListener('messageerror', fail);
            late = setTimeout(fail, LONGEST_WAIT_MS);
            hired.postMessage({ map, seed, count } satisfies CrowdOrder);
        });
    } catch (error) {
        console.warn('Planning the crowd on the page instead', error);
        return planCrowd(map, seed, count);
    } finally {
        clearTimeout(late);
        worker?.terminate();
    }
}
