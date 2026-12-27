export type Level = 'high' | 'medium' | 'low' | 'lowest';

export interface LevelSettings {
    readonly pixels: number;
    readonly groundScale: number;
    readonly pixelRatio: number;
    // Samples per pixel, where 0 softens the edges of the finished picture instead.
    readonly smoothing: 0 | 4;
    readonly shadowSize: number;
    readonly plantShare: number;
    readonly people: number;
    readonly cars: number;
    readonly glow: boolean;
}

export const LEVELS: Readonly<Record<Level, LevelSettings>> = {
    high: {
        pixelRatio: 1.75,
        pixels: 3000000,
        groundScale: 24,
        smoothing: 4,
        shadowSize: 4096,
        plantShare: 1,
        people: 13_000,
        cars: 900,
        glow: true,
    },
    medium: {
        pixelRatio: 1.25,
        pixels: 1800000,
        groundScale: 16,
        smoothing: 0,
        shadowSize: 2048,
        plantShare: 0.7,
        people: 7000,
        cars: 600,
        glow: true,
    },
    low: {
        pixelRatio: 1,
        pixels: 1000000,
        groundScale: 10,
        smoothing: 0,
        shadowSize: 512,
        plantShare: 0.35,
        people: 3000,
        cars: 250,
        glow: false,
    },
    lowest: {
        pixelRatio: 0.7,
        pixels: 600000,
        groundScale: 7,
        smoothing: 0,
        shadowSize: 0,
        plantShare: 0.15,
        people: 1200,
        cars: 80,
        glow: false,
    },
};

const LOWER: Readonly<Record<Level, Level>> = {
    high: 'medium',
    medium: 'low',
    low: 'lowest',
    lowest: 'lowest',
};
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
    let severe = 0;
    let slowBefore = false;
    let pausedBefore = false;
    let paused = false;

    function restart(): void {
        severe = 0;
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
        severe =
            ms > Math.max(50, (ascending(screen)[SCREEN_FRAMES >> 1] ?? 0) * 1.5)
                ? severe + Math.min(ms, 200)
                : 0;
        if (severe >= 1000) {
            level = ms > 83 ? 'lowest' : LOWER[level];
            restart();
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

export function renderRatio(width: number, height: number, dpr: number, settings: LevelSettings) {
    return Math.min(dpr, settings.pixelRatio, Math.sqrt(settings.pixels / (width * height)));
}
export function initialQuality(phone: boolean, cores?: number, memory?: number): Level {
    return phone || (cores && cores <= 4) || (memory && memory <= 4) ? 'low' : 'medium';
}
const KEY = 'park-quality-v1';
export function remember(level: Level) {
    try {
        localStorage.setItem(KEY, JSON.stringify({ level, until: Date.now() + 86400000 }));
    } catch {
        /* Storage is optional. */
    }
}
function previous(start: Level): Level {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        if (saved?.until > Date.now() && (saved.level === 'lowest' || saved.level === 'low'))
            return saved.level;
    } catch {
        /* Storage is optional. */
    }
    return start;
}
export function governorFor(
    search: string,
    phone: boolean,
    start: Level = initialQuality(phone),
): Governor {
    const wanted = new URLSearchParams(search).get('quality');
    const fixed = (['high', 'medium', 'low', 'lowest'] as const).find((level) => level === wanted);
    if (!fixed) return createGovernor(previous(start), phone);
    return {
        level: () => fixed,
        frame: () => fixed,
        timing: () => false,
        restart: () => {},
        pause: () => {},
    };
}

// When detail cannot fall any further, trade a little resolution for responsiveness.
// Judge only continuously rendered frames. Slow and fast thresholds are deliberately far apart.
export function createResolution() {
    let scale = 1;
    let slow = 0,
        fast = 0;
    return {
        scale: () => scale,
        frame(ms: number) {
            slow = ms > 45 && ms < 250 ? slow + ms : 0;
            fast = ms > 0 && ms < 22 ? fast + ms : 0;
            if (slow >= 1500 && scale > 0.8) scale = 0.8;
            else if (fast >= 10000 && scale < 1) scale = 1;
            else return false;
            slow = fast = 0;
            return true;
        },
    };
}
