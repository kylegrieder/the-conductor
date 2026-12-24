import { z } from 'zod';

import { LONGEST_QUESTION, type GuideEvent, type GuideStatus } from '../../../shared/guide';
import type { Asked } from './ask';
import { LIMITS } from './limits';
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

function refusal(request: GuideRequest): readonly [number, string] | null {
    if (request.method !== 'POST') return [405, 'method_not_allowed'];
    // Browsers set this header themselves, so another site's page cannot spend a visitor's session.
    const site = header(request, 'sec-fetch-site');
    if (site && site !== 'same-origin') return [403, 'other_site'];
    if (!header(request, 'content-type').startsWith('application/json')) return [415, 'not_json'];
    return null;
}

function cookieOf(request: GuideRequest): string {
    const pairs = header(request, 'cookie').split(/;\s*/);
    return pairs.find((pair) => pair.startsWith('__session='))?.slice('__session='.length) ?? '';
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
    const known = readSession(cookieOf(request), visitor, deps.now(), secret);
    if (!known && !(token && (await deps.isHuman(token, request.address)))) {
        return reply(response, 401, { error: 'check_needed' });
    }
    const session = known ?? deps.newId();
    const cookie = [
        `__session=${issue(session, visitor, deps.now(), secret)}`,
        `Max-Age=${LIMITS.sessionMs / 1000}`,
        'Path=/api',
        'HttpOnly',
        'Secure',
        'SameSite=Strict',
    ].join('; ');
    response.start(200, {
        ...COMMON,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Set-Cookie': cookie,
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
    const status = await deps.status();
    if (request.path === '/api/guide') return reply(response, 200, status);
    if (!status.open) return reply(response, 404, { error: 'not_found' });
    const refused = refusal(request);
    if (refused) return reply(response, refused[0], { error: refused[1] });
    return answerQuestion(request, response, deps);
}
