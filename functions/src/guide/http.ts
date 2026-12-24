import { z } from 'zod';

import {
    LONGEST_QUESTION,
    SESSION_HEADER,
    type GuideEvent,
    type GuideStatus,
} from '../../../shared/guide';
import type { Asked } from './ask';
import { issue, readSession, visitorKey } from './session';

export interface GuideRequest {
    readonly method: string;
    readonly path: string;
    readonly headers: Readonly<Record<string, string | string[] | undefined>>;
    readonly address: string;
    readonly body: unknown;
}

export interface GuideResponse {
    start(status: number, headers: Readonly<Record<string, string>>): void;
    write(text: string): void;
    end(): void;
    readonly left: AbortSignal;
}

export interface GuideDeps {
    readonly status: () => Promise<GuideStatus>;
    readonly sessionSecret: () => Promise<string>;
    readonly isHuman: (token: string, address: string) => Promise<boolean>;
    readonly ask: (
        asked: Asked,
        send: (event: GuideEvent) => void,
        left: AbortSignal,
    ) => Promise<void>;
    // The site's own addresses, which may ask from another host.
    readonly origins: readonly string[];
    readonly now: () => number;
    readonly newId: () => string;
}

export const GUIDE_PATHS: readonly string[] = ['/api/guide', '/api/ask'];

const Question = z.object({
    question: z.string().trim().min(1).max(LONGEST_QUESTION),
    viewingAt: z.number().finite(),
    turnstileToken: z.string().max(2048).optional(),
});

const COMMON = {
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
};
const JSON_HEADERS = { ...COMMON, 'Content-Type': 'application/json; charset=utf-8' };

function reply(response: GuideResponse, status: number, body: unknown): void {
    response.start(status, JSON_HEADERS);
    response.write(JSON.stringify(body));
    response.end();
}

function header({ headers }: GuideRequest, name: string): string {
    const value = headers[name];
    return typeof value === 'string' ? value : '';
}

// Browsers set these headers themselves, so another site's page cannot pass as this one.
function isOurs(request: GuideRequest, origins: readonly string[]): boolean {
    const origin = header(request, 'origin');
    const site = header(request, 'sec-fetch-site');
    return origins.includes(origin) || site === 'same-origin' || (!origin && !site);
}

// Lets the page read a reply from another host, refusals included.
function shared(request: GuideRequest, response: GuideResponse, origins: readonly string[]) {
    const origin = header(request, 'origin');
    if (!origins.includes(origin)) return response;
    const allowed = {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Expose-Headers': SESSION_HEADER,
        Vary: 'Origin',
    };
    return {
        start: (status: number, headers: Readonly<Record<string, string>>) =>
            response.start(status, { ...headers, ...allowed }),
        write: (text: string) => response.write(text),
        end: () => response.end(),
        left: response.left,
    };
}

function preflight(response: GuideResponse): void {
    response.start(204, {
        ...COMMON,
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': `Content-Type, ${SESSION_HEADER}`,
        'Access-Control-Max-Age': '7200',
    });
    response.end();
}

function refusal(request: GuideRequest): readonly [number, string] | null {
    if (request.method !== 'POST') return [405, 'method_not_allowed'];
    if (!header(request, 'content-type').startsWith('application/json')) return [415, 'not_json'];
    return null;
}

async function answerQuestion(
    request: GuideRequest,
    response: GuideResponse,
    deps: GuideDeps,
): Promise<void> {
    const parsed = Question.safeParse(request.body);
    if (!parsed.success) return reply(response, 400, { error: 'bad_question' });
    const { question, viewingAt, turnstileToken: token } = parsed.data;
    const secret = await deps.sessionSecret();
    const visitor = visitorKey(request.address, deps.now(), secret);
    const given = header(request, SESSION_HEADER.toLowerCase());
    const known = readSession(given, visitor, deps.now(), secret);
    if (!known && !(token && (await deps.isHuman(token, request.address)))) {
        return reply(response, 401, { error: 'check_needed' });
    }
    const session = known ?? deps.newId();
    response.start(200, {
        ...COMMON,
        'Content-Type': 'text/event-stream; charset=utf-8',
        [SESSION_HEADER]: issue(session, visitor, deps.now(), secret),
    });
    const send = (event: GuideEvent) => response.write(`data: ${JSON.stringify(event)}\n\n`);
    await deps.ask({ question, viewingAt, session, visitor }, send, response.left);
    response.end();
}

export async function handleGuide(
    request: GuideRequest,
    response: GuideResponse,
    deps: GuideDeps,
): Promise<void> {
    const isQuestion = request.path !== '/api/guide';
    const reader = isQuestion ? shared(request, response, deps.origins) : response;
    if (isQuestion && !isOurs(request, deps.origins)) {
        return reply(reader, 403, { error: 'other_site' });
    }
    if (isQuestion && request.method === 'OPTIONS') return preflight(reader);
    const status = await deps.status();
    if (!isQuestion) return reply(reader, 200, status);
    if (!status.open) return reply(reader, 404, { error: 'not_found' });
    const refused = refusal(request);
    if (refused) return reply(reader, refused[0], { error: refused[1] });
    return answerQuestion(request, reader, deps);
}
