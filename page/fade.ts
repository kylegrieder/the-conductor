export const FADE_MS = 600;
const LINGER_MS = 4000;

export interface Fade {
    start(ms: number): void;
    hold(by: 'pointer' | 'focus', held: boolean): void;
    stop(): void;
}

// Closes something after a while, but never while somebody is pointing at it or has the focus in it.
export function createFade(setFading: (fading: boolean) => void, close: () => void): Fade {
    const holding = new Set<string>();
    let ends: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function wait(least: number): void {
        clearTimeout(timer);
        setFading(false);
        if (ends === undefined || holding.size) return;
        const left = Math.max(ends - Date.now(), least);
        timer = setTimeout(() => {
            setFading(true);
            timer = setTimeout(close, FADE_MS);
        }, left);
    }

    return {
        start(ms) {
            ends = Date.now() + ms;
            wait(0);
        },
        hold(by, held) {
            if (holding.has(by) === held) return;
            if (held) holding.add(by);
            else holding.delete(by);
            wait(LINGER_MS);
        },
        stop() {
            ends = undefined;
            holding.clear();
            wait(0);
        },
    };
}
