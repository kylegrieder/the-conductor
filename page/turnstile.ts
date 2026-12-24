const SOURCE = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const GIVE_UP_MS = 60_000;

interface Turnstile {
    render(container: HTMLElement, options: Readonly<Record<string, unknown>>): string;
    remove(widget: string): void;
}

declare global {
    interface Window {
        turnstile?: Turnstile;
    }
}

function loader(): () => Promise<Turnstile> {
    let loading: Promise<Turnstile> | undefined;
    const load = () =>
        new Promise<Turnstile>((resolve, reject) => {
            const script = document.createElement('script');
            const fail = () => {
                loading = undefined;
                script.remove();
                reject(new Error('The human check did not load'));
            };
            script.src = SOURCE;
            script.onerror = fail;
            script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
            document.head.append(script);
        });
    return () => (loading ??= load());
}

interface Check {
    readonly container: HTMLElement;
    readonly siteKey: string;
    readonly signal: AbortSignal;
    // Told whether the visitor has a box to tick.
    readonly prompt: (needed: boolean) => void;
}

function solve(
    load: () => Promise<Turnstile>,
    { container, siteKey, signal, prompt }: Check,
): Promise<string> {
    return new Promise((resolve, reject) => {
        let remove: (() => void) | undefined;
        let settled = false;
        const settle = (finish: () => void) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            signal.removeEventListener('abort', cancel);
            remove?.();
            prompt(false);
            finish();
        };
        const fail = (cause?: unknown) =>
            settle(() => reject(new Error('The human check failed', { cause })));
        const cancel = () => fail(signal.reason);
        const timer = setTimeout(fail, GIVE_UP_MS);
        signal.addEventListener('abort', cancel);
        if (signal.aborted) return cancel();
        load().then((turnstile) => {
            if (settled) return;
            const widget = turnstile.render(container, {
                sitekey: siteKey,
                appearance: 'interaction-only',
                action: 'ask',
                theme: 'dark',
                callback: (token: string) => settle(() => resolve(token)),
                'error-callback': () => {
                    fail();
                    return true;
                },
                'before-interactive-callback': () => !settled && prompt(true),
                'after-interactive-callback': () => !settled && prompt(false),
                'timeout-callback': () => fail(),
                'unsupported-callback': () => fail(),
            });
            remove = () => turnstile.remove(widget);
        }, fail);
    });
}

export function createTurnstile(
    container: HTMLElement,
    siteKey: string,
    prompt: (needed: boolean) => void,
): (signal: AbortSignal) => Promise<string> {
    const load = loader();
    return (signal) => solve(load, { container, siteKey, signal, prompt });
}
