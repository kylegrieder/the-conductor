import {
    SESSION_HEADER,
    type GuideEvent,
    type GuidePlan,
    type GuideQuestion,
    type GuideStatus,
    type SceneAction,
    type StopReason,
} from '../shared/guide';

const UNAVAILABLE: GuideEvent = { type: 'stopped', reason: 'unavailable' };
const UNCHECKED: GuideEvent = { type: 'stopped', reason: 'unchecked' };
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

function guidePlan(value: unknown): GuidePlan | undefined {
    const { day, stops, end, left } = fieldsOf(value);
    if ((day !== 'today' && day !== 'tomorrow') || typeof end !== 'number') return undefined;
    if (!Array.isArray(stops) || !Array.isArray(left)) return undefined;
    if (!left.every((id) => typeof id === 'string')) return undefined;
    const read = stops.flatMap((stop) => {
        const { ride, at, wait, trouble } = fieldsOf(stop);
        const isWhole =
            typeof ride === 'string' && typeof at === 'number' && typeof wait === 'number';
        const known: GuidePlan['stops'][number]['trouble'] =
            trouble === 'down' || trouble === 'closed' ? trouble : undefined;
        return isWhole ? [{ ride, at, wait, ...(known && { trouble: known }) }] : [];
    });
    return read.length === stops.length ? { day, stops: read, end, left } : undefined;
}

function guideEvent(value: unknown): GuideEvent | undefined {
    const { type, tool, detail, delta, reason, action, plan } = fieldsOf(value);
    if (type === 'done') return { type };
    if (type === 'text' && typeof delta === 'string') return { type, delta };
    if (type === 'step' && typeof tool === 'string' && typeof detail === 'string') {
        return { type, tool, detail };
    }
    if (type === 'stopped' && REASONS.includes(reason)) {
        return { type, reason: reason as StopReason };
    }
    const planned = type === 'plan' ? guidePlan(plan) : undefined;
    if (planned) return { type: 'plan', plan: planned };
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
        const { open, siteKey, askUrl, usedToday } = fieldsOf(await response.json());
        if (open !== true) return { open: false };
        return {
            open,
            ...(typeof siteKey === 'string' && { siteKey }),
            ...(typeof askUrl === 'string' && { askUrl }),
            ...(typeof usedToday === 'number' && { usedToday }),
        };
    } catch {
        return { open: false };
    }
}

class CheckFailed extends Error {}

export type Ask = (question: GuideQuestion, signal: AbortSignal) => AsyncGenerator<GuideEvent>;

export function createAsk(url: string, getToken: (signal: AbortSignal) => Promise<string>): Ask {
    // Kept only in memory: browsers drop another host's cookies, and a reload is cheap to check.
    let session = '';

    async function post(question: GuideQuestion, signal: AbortSignal): Promise<Response> {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(session && { [SESSION_HEADER]: session }),
            },
            body: JSON.stringify(question),
            signal,
        });
        session = response.headers.get(SESSION_HEADER) ?? session;
        return response;
    }

    async function send(question: GuideQuestion, signal: AbortSignal): Promise<Response> {
        const response = await post(question, signal);
        if (response.status !== 401) return response;
        const turnstileToken = await getToken(signal).catch((err: unknown) => {
            throw new CheckFailed('No token', { cause: err });
        });
        const checked = await post({ ...question, turnstileToken }, signal);
        if (checked.status === 401) throw new CheckFailed('The server refused the token');
        return checked;
    }

    return async function* ask(question, signal) {
        let ending = UNAVAILABLE;
        try {
            const response = await send(question, signal);
            if (response.ok && response.body) {
                for await (const event of readEvents(response.body)) {
                    if (signal.aborted) return;
                    yield event;
                    if (event.type === 'done' || event.type === 'stopped') return;
                }
            }
        } catch (err) {
            // Every other failure looks the same to the visitor.
            if (err instanceof CheckFailed) ending = UNCHECKED;
        }
        if (!signal.aborted) yield ending;
    };
}
