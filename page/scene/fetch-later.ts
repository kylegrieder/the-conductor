const RETRY_MS = 60_000;

export interface Later<T> {
    // The thing once it is here, and asks for it if it is not.
    get(): T | undefined;
    stop(): void;
}

// Something that is only downloaded once it is wanted, and asked for again if that fails.
export function fetchLater<T>(
    name: string,
    load: () => Promise<T>,
    onArrive: () => void = () => undefined,
): Later<T> {
    let arrived: T | undefined;
    let [asked, stopped] = [-Infinity, false];

    async function ask(): Promise<void> {
        asked = Infinity;
        try {
            const loaded = await load();
            if (stopped) return;
            arrived = loaded;
            onArrive();
        } catch (error) {
            // The park is worth seeing without it, and it is asked for again before long.
            asked = performance.now();
            console.warn(`${name} did not arrive`, error);
        }
    }

    return {
        get() {
            if (!arrived && !stopped && performance.now() - asked > RETRY_MS) void ask();
            return arrived;
        },
        stop() {
            stopped = true;
        },
    };
}
