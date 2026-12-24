import type { Level } from './quality';

export interface Figures {
    readonly fps: number;
    readonly draws: number;
    readonly triangles: number;
    readonly level: Level;
}

const REPORT_MS = 500;

export function createMeter(): { add(ms: number): number | undefined; reset(): void } {
    let frames = 0;
    let total = 0;
    const reset = () => {
        frames = total = 0;
    };
    return {
        reset,
        add(ms) {
            frames += 1;
            total += ms;
            if (total < REPORT_MS) return undefined;
            const fps = (frames * 1000) / total;
            reset();
            return fps;
        },
    };
}
