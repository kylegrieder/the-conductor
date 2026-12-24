const TICK_MS = 30;
// Letters a second: about as fast as people read, so the words seem to be written as they look.
const SLOWEST = 75;
// A long backlog runs faster, so the words never trail far behind Claude.
const CATCH_UP_S = 2;
// How far the pace moves towards its target each tick, so a new burst speeds it up gently.
const EASE = 0.08;

export interface Reveal {
    push(text: string): void;
    // Settles once every word is on the page.
    finish(): Promise<void>;
    flush(): void;
    // Runs once the words so far are on the page, unless more arrive first.
    rest(then: () => void): void;
}

export function createReveal(show: (text: string) => void, calm: boolean): Reveal {
    let waiting = '';
    let ending = false;
    let pace = SLOWEST;
    let credit = 0;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let finished: (() => void) | undefined;
    let rested: (() => void) | undefined;

    function nextWord(): string | undefined {
        // The last word has no space after it, so only the end of the answer completes it.
        return (ending ? /^\s*\S*\s*/ : /^\s*\S+\s+/).exec(waiting)?.[0] || undefined;
    }

    function stop(): void {
        clearTimeout(timer);
        timer = undefined;
        // Time saved up while there was nothing to write must not become a burst later.
        credit = 0;
        rested?.();
        rested = undefined;
        if (ending && !waiting) finished?.();
    }

    function tick(): void {
        const now = Date.now();
        const target = Math.max(SLOWEST, waiting.length / CATCH_UP_S);
        pace += (target - pace) * EASE;
        credit += (pace * (now - last)) / 1000;
        last = now;
        let word = nextWord();
        while (word && credit >= word.length) {
            credit -= word.length;
            waiting = waiting.slice(word.length);
            show(word);
            word = nextWord();
        }
        if (word) timer = setTimeout(tick, TICK_MS);
        else stop();
    }

    function start(): void {
        if (timer !== undefined || !nextWord()) return;
        last = Date.now();
        timer = setTimeout(tick, TICK_MS);
    }

    function flush(): void {
        if (waiting) show(waiting);
        waiting = '';
        stop();
    }

    return {
        flush,
        push(text) {
            rested = undefined;
            waiting += text;
            if (calm) flush();
            else start();
        },
        rest(then) {
            if (timer === undefined) then();
            else rested = then;
        },
        finish() {
            ending = true;
            return new Promise((resolve) => {
                finished = resolve;
                if (waiting) start();
                else stop();
            });
        },
    };
}
