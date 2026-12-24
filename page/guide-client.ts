import type {
    GuideEvent,
    GuideQuestion,
    GuideStatus,
    SceneAction,
    StopReason,
} from '../shared/guide';

const UNAVAILABLE: GuideEvent = { type: 'stopped', reason: 'unavailable' };
const REASONS: readonly unknown[] = [
    'off_topic',
    'visitor_limit',
    'busy',
    'budget_spent',
    'unavailable',
] satisfies readonly StopReason[];

type Fields = Readonly<Record<string, unknown>>;

const fieldsOf = (value: unknown): Fields =>
    typeof value === 'object' && value !== null ? (value as Fields) : {};

function sceneAction(value: unknown): SceneAction | undefined {
    const { kind, ride, at, rides } = fieldsOf(value);
    if (kind === 'fly' && typeof ride === 'string') return { kind, ride };
    if (kind === 'time' && typeof at === 'number') return { kind, at };
    if (kind !== 'route' || !Array.isArray(rides)) return undefined;
    return rides.every((id) => typeof id === 'string') ? { kind, rides } : undefined;
}

function guideEvent(value: unknown): GuideEvent | undefined {
    const { type, tool, detail, delta, reason, action } = fieldsOf(value);
    if (type === 'done') return { type };
    if (type === 'text' && typeof delta === 'string') return { type, delta };
    if (type === 'step' && typeof tool === 'string' && typeof detail === 'string') {
        return { type, tool, detail };
    }
    if (type === 'stopped' && REASONS.includes(reason)) {
        return { type, reason: reason as StopReason };
    }
    const scene = type === 'scene' ? sceneAction(action) : undefined;
    return scene ? { type: 'scene', action: scene } : undefined;
}

// Lines starting with a colon only keep the connection alive.
function eventIn(block: string): GuideEvent | undefined {
    const data = block
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice('data:'.length).trimStart())
        .join('\n');
    return data ? guideEvent(JSON.parse(data)) : undefined;
}

export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<GuideEvent> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let waiting = '';
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) return;
            waiting += decoder.decode(value, { stream: true });
            const blocks = waiting.split(/\r?\n\r?\n/);
            waiting = blocks.pop() ?? '';
            for (const block of blocks) {
                const event = eventIn(block);
                if (event) yield event;
            }
        }
    } finally {
        // A stream that already failed rejects here too, and that failure is already on its way.
        reader.cancel().catch(() => undefined);
    }
}

export async function loadStatus(): Promise<GuideStatus> {
    try {
        const response = await fetch('/api/guide', { credentials: 'same-origin' });
        if (!response.ok) return { open: false };
        const { open, siteKey, usedToday } = fieldsOf(await response.json());
        if (open !== true) return { open: false };
        return {
            open,
            ...(typeof siteKey === 'string' && { siteKey }),
            ...(typeof usedToday === 'number' && { usedToday }),
        };
    } catch {
        return { open: false };
    }
}

const post = (question: GuideQuestion, signal: AbortSignal): Promise<Response> =>
    fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(question),
        signal,
    });

async function send(
    question: GuideQuestion,
    signal: AbortSignal,
    getToken: () => Promise<string>,
): Promise<Response> {
    const response = await post(question, signal);
    if (response.status !== 401) return response;
    const turnstileToken = await getToken();
    return post({ ...question, turnstileToken }, signal);
}

export async function* ask(
    question: GuideQuestion,
    signal: AbortSignal,
    getToken: () => Promise<string>,
): AsyncGenerator<GuideEvent> {
    try {
        const response = await send(question, signal, getToken);
        if (response.ok && response.body) {
            for await (const event of readEvents(response.body)) {
                if (signal.aborted) return;
                yield event;
                if (event.type === 'done' || event.type === 'stopped') return;
            }
        }
    } catch {
        // Every failure looks the same to the visitor, and is reported just below.
    }
    if (!signal.aborted) yield UNAVAILABLE;
}
