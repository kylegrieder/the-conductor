export type Level = 'high' | 'medium' | 'low' | 'lowest';

export interface LevelSettings {
    readonly pixelRatio: number;
    // The most pixels to draw, which only screens larger than Full HD ever reach.
    readonly pixels: number;
    // Samples per pixel, where 0 softens the edges of the finished picture instead.
    readonly smoothing: 0 | 4;
    readonly shadowSize: number;
    readonly plantShare: number;
    readonly cars: number;
    readonly glow: boolean;
    // Soft shade in corners, leafy trees and weathered walls, which cost too much for weak devices.
    readonly fine: boolean;
}

export const LEVELS: Readonly<Record<Level, LevelSettings>> = {
    high: {
        pixelRatio: 1.75,
        pixels: 6_500_000,
        smoothing: 4,
        shadowSize: 4096,
        plantShare: 1,
        cars: 900,
        glow: true,
        fine: true,
    },
    medium: {
        pixelRatio: 1.25,
        pixels: 3_300_000,
        smoothing: 0,
        shadowSize: 2048,
        plantShare: 0.7,
        cars: 600,
        glow: true,
        fine: false,
    },
    low: {
        pixelRatio: 1,
        pixels: 2_100_000,
        smoothing: 0,
        shadowSize: 1024,
        plantShare: 0.35,
        cars: 250,
        glow: false,
        fine: false,
    },
    lowest: {
        pixelRatio: 0.7,
        pixels: 1_100_000,
        smoothing: 0,
        shadowSize: 1024,
        plantShare: 0.15,
        cars: 80,
        glow: false,
        fine: false,
    },
};

const LOWER: Readonly<Record<Level, Level>> = {
    high: 'medium',
    medium: 'low',
    low: 'lowest',
    lowest: 'lowest',
};
interface Size {
    readonly width: number;
    readonly height: number;
}

export const renderRatio = (
    { width, height }: Size,
    screen: number,
    { pixelRatio, pixels }: LevelSettings,
): number => Math.min(screen, pixelRatio, Math.sqrt(pixels / (width * height)));

// About thirty frames a second, with slack for screens whose own rate does not divide evenly.
const SAVING_MS = 26;
export const isEarly = (ms: number, saving: boolean): boolean => saving && ms < SAVING_MS;

const SCREEN_FRAMES = 12;
const SCREEN_SLACK = 1.05;
const SETTLING_MS = 1000;
const WINDOW_FRAMES = 60;
const WINDOW_MS = 3000;
const FEWEST_FRAMES = 5;
const HITCHES = 0.1;
const PAUSE_MS = 250;
// Each step down looks barer than the last, so it takes a slower screen to get there.
const SLOW_MS: Readonly<Record<Level, number>> = {
    high: 17.5,
    medium: 22,
    low: 30,
    lowest: Infinity,
};
const SLOW_ON_PHONE_MS = 40;

export interface Governor {
    level(): Level;
    frame(ms: number): Level;
    // While this is true nothing should be drawn, so the frames show the speed of the screen alone.
    timing(): boolean;
    restart(): void;
    // Lines cost more than solid shapes, which says nothing about how the park itself runs.
    pause(paused: boolean): void;
}

const ascending = (times: readonly number[]) => times.toSorted((a, b) => a - b);

// An average, because a struggling screen mixes on-time frames with ones twice as long.
function usualTime(times: readonly number[]): number {
    const usual = ascending(times).slice(0, times.length - Math.floor(times.length * HITCHES));
    return usual.reduce((total, time) => total + time, 0) / usual.length;
}

function createWindow() {
    let times: number[] = [];
    let total = 0;
    return {
        clear() {
            times = [];
            total = 0;
        },
        add(ms: number): number | undefined {
            times.push(ms);
            total += ms;
            const enough = times.length >= FEWEST_FRAMES && total >= WINDOW_MS;
            if (times.length < WINDOW_FRAMES && !enough) return undefined;
            const usual = usualTime(times);
            this.clear();
            return usual;
        },
    };
}

// Only ever goes down, because a level that rose and fell again would make the park flicker.
export function createGovernor(start: Level, phone: boolean): Governor {
    const screen: number[] = [];
    const recent = createWindow();
    let level = start;
    let settling = SETTLING_MS;
    let slowBefore = false;
    let pausedBefore = false;
    let paused = false;

    function restart(): void {
        recent.clear();
        settling = SETTLING_MS;
        slowBefore = false;
    }

    function isSlow(usual: number): boolean {
        const refresh = ascending(screen)[SCREEN_FRAMES >> 1] ?? 0;
        return usual > Math.max(phone ? SLOW_ON_PHONE_MS : SLOW_MS[level], refresh * SCREEN_SLACK);
    }

    function judge(ms: number): void {
        const lonePause = ms > PAUSE_MS && !pausedBefore;
        pausedBefore = ms > PAUSE_MS;
        if (level === 'lowest' || lonePause) return;
        if (settling > 0) {
            settling -= ms;
            return;
        }
        const usual = recent.add(ms);
        if (usual === undefined) return;
        const slow = isSlow(usual);
        if (slow && slowBefore) {
            level = LOWER[level];
            restart();
        } else slowBefore = slow;
    }

    const timing = () => screen.length < SCREEN_FRAMES;
    return {
        level: () => level,
        timing,
        restart,
        pause(next) {
            paused = next;
            restart();
        },
        frame(ms) {
            if (timing()) screen.push(ms);
            else if (!paused) judge(ms);
            return level;
        },
    };
}

// The slowest that any screen shows frames which are held back on purpose.
const SAVING_PACE = 42;

// Judges the frames of the battery saver, which would all look slow to the usual governor.
export function createSavingGovernor(phone: boolean): Governor {
    const governor = createGovernor('low', phone);
    while (governor.timing()) governor.frame(SAVING_PACE);
    return governor;
}

export const savingLevel = (usual: Level, saving: Level): Level =>
    usual === 'lowest' ? usual : saving;

export function governorFor(search: string, phone: boolean): Governor {
    const wanted = new URLSearchParams(search).get('quality');
    const fixed = (['high', 'medium', 'low', 'lowest'] as const).find((level) => level === wanted);
    if (!fixed) return createGovernor(phone ? 'medium' : 'high', phone);
    return {
        level: () => fixed,
        frame: () => fixed,
        timing: () => false,
        restart: () => {},
        pause: () => {},
    };
}
