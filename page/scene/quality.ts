export type Level = 'high' | 'medium' | 'low';

export interface LevelSettings {
    readonly pixelRatio: number;
    readonly smoothing: 0 | 2 | 4;
    readonly shadowSize: number;
    readonly plantShare: number;
    readonly people: number;
    readonly glow: boolean;
}

export const LEVELS: Readonly<Record<Level, LevelSettings>> = {
    high: {
        pixelRatio: 1.75,
        smoothing: 4,
        shadowSize: 4096,
        plantShare: 1,
        people: 13_000,
        glow: true,
    },
    medium: {
        pixelRatio: 1.25,
        smoothing: 2,
        shadowSize: 2048,
        plantShare: 0.5,
        people: 7000,
        glow: true,
    },
    low: {
        pixelRatio: 1,
        smoothing: 0,
        shadowSize: 1024,
        plantShare: 0.35,
        people: 3000,
        glow: false,
    },
};

const LOWER: Readonly<Record<Level, Level>> = { high: 'medium', medium: 'low', low: 'low' };
const SETTLING_FRAMES = 30;
const MEASURED_FRAMES = 60;
const HITCHES = 6;
const PAUSE_MS = 250;
// Low looks much barer than medium, so it takes a slower screen to get there.
const SLOW_MS: Readonly<Record<Level, number>> = { high: 17.5, medium: 22, low: Infinity };
const SLOW_ON_PHONE_MS = 40;

export interface Governor {
    frame(ms: number): Level;
}

// An average, because a struggling screen mixes on-time frames with ones twice as long.
function usualTime(times: readonly number[]): number {
    const usual = times.toSorted((a, b) => a - b).slice(0, -HITCHES);
    return usual.reduce((total, time) => total + time, 0) / usual.length;
}

// Only ever goes down, because a level that rose and fell again would make the park flicker.
export function createGovernor(start: Level, phone: boolean): Governor {
    let level = start;
    let times: number[] = [];
    let settling = SETTLING_FRAMES;
    return {
        frame(ms) {
            if (level === 'low' || ms > PAUSE_MS) return level;
            if (settling > 0) {
                settling--;
                return level;
            }
            times.push(ms);
            if (times.length < MEASURED_FRAMES) return level;
            const average = usualTime(times);
            times = [];
            if (average > (phone ? SLOW_ON_PHONE_MS : SLOW_MS[level])) {
                level = LOWER[level];
                settling = SETTLING_FRAMES;
            }
            return level;
        },
    };
}

export function chosenLevel(search: string): Level | undefined {
    const wanted = new URLSearchParams(search).get('quality');
    return (['high', 'medium', 'low'] as const).find((level) => level === wanted);
}
