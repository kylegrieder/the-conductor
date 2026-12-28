import type { ResortMap } from '../map/types';
import { planCrowd } from './crowd-plan';

export interface CrowdOrder {
    readonly map: ResortMap;
    readonly seed: number;
    readonly count: number;
}

self.addEventListener('message', ({ data }: MessageEvent<CrowdOrder>) => {
    const plan = planCrowd(data.map, data.seed, data.count);
    const transfer = [plan.positions.buffer, plan.gaits.buffer, plan.colours.buffer];
    self.postMessage(plan, { transfer });
});
