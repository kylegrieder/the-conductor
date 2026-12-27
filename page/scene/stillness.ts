const FRAMES_AFTER_A_CHANGE = 4;
const SKY_MS = 30_000;

export interface Stillness {
    wake(): void;
    due(at: number, fps?: number): boolean;
}

// With reduced motion most frames would match the last, so they are skipped to save the battery.
export function createStillness(calm: boolean): Stillness {
    let left = FRAMES_AFTER_A_CHANGE;
    let lastDrawn = 0;
    return {
        wake() {
            left = FRAMES_AFTER_A_CHANGE;
        },
        due(at, fps = Infinity) {
            if (!calm && at - lastDrawn + 1 < 1000 / fps) return false;
            if (!calm) lastDrawn = at;
            if (!calm) return true;
            if (at - lastDrawn > SKY_MS) left = FRAMES_AFTER_A_CHANGE;
            if (left === 0) return false;
            left--;
            lastDrawn = at;
            return true;
        },
    };
}
