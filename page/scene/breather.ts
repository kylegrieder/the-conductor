const LONGEST_STRETCH = 25;

// A message, because browsers hold timers back by up to a second in tabs nobody is looking at.
function nextTurn(): Promise<void> {
    return new Promise((resolve) => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = () => {
            port1.close();
            resolve();
        };
        port2.postMessage(undefined);
    });
}

// Lets the page answer its visitor between long stretches of work.
export function createBreather(
    now: () => number = () => performance.now(),
    pause: () => Promise<void> = nextTurn,
): () => Promise<void> {
    let since = now();
    return async () => {
        if (now() - since < LONGEST_STRETCH) return;
        await pause();
        since = now();
    };
}
