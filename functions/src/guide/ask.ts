import type { ParkSnapshot } from '../../../shared/contract';
import type { GuideEvent, GuidePlan, StopReason } from '../../../shared/guide';
import type { RideData } from '../../../shared/ride-data';
import { RIDES } from '../../../shared/rides';
import { reserve, settle } from './budget';
import { LIMITS } from './limits';
import { FIXED_TOKENS, ModelFailure, tokensIn, type Message, type Model } from './model';
import { situation } from './prompt';
import type { Exchange, Keys, Records } from './records';
import { createReferences, UnknownReference } from './references';
import { runTool, type ToolContext } from './tools';

export interface AskDeps {
    readonly model: Model;
    readonly records: Records;
    readonly snapshot: () => Promise<ParkSnapshot | null>;
    // Only needed to plan tomorrow, so an answer goes ahead without it.
    readonly rideData: () => Promise<RideData | undefined>;
    readonly now: () => number;
    readonly newId: () => string;
}

export interface Asked extends Keys {
    readonly question: string;
    readonly viewingAt: number;
}

export interface Outcome {
    readonly ended: 'done' | 'left' | StopReason;
    readonly cost: number;
    readonly rounds: number;
    // Figures Claude typed for itself, which its instructions forbid.
    readonly typedFigures: number;
    // Why it went wrong, without anything the visitor wrote.
    readonly fault?: string;
}

type Send = (event: GuideEvent) => void;

const KEPT_EXCHANGES = 3;
const KEPT_LENGTH = 1200;
const TYPED = /\b\d+\s*-?\s*(?:min|mins|minutes?|hrs?|hours?)\b/gi;
const NO_ROOM = 'There is no room for this result. Answer with what you already have.';

class Stopped extends Error {
    constructor(readonly reason: StopReason) {
        super(reason);
    }
}

function begin(asked: Asked, id: string, { records, now }: AskDeps) {
    return records.change<StopReason | readonly Exchange[]>(asked, (page) => {
        const at = now();
        const session = page.session && page.session.expireAt > at ? page.session : undefined;
        if (session?.busy && session.busy.until > at) return { result: 'busy' };
        const reservation = reserve(page, id, at);
        if (!reservation.ok) return { result: reservation.reason };
        const exchanges = session?.exchanges ?? [];
        const busy = { id, until: at + LIMITS.reservationMs };
        const expireAt = at + LIMITS.sessionMs;
        return {
            page: { ...reservation.books, session: { busy, exchanges, expireAt } },
            result: exchanges,
        };
    });
}

function finish(
    asked: Asked,
    id: string,
    cost: number,
    exchange: Exchange | undefined,
    deps: AskDeps,
) {
    return deps.records.change(asked, (page) => {
        const at = deps.now();
        const { session } = page;
        const mine = session?.busy?.id === id;
        const exchanges = [...(session?.exchanges ?? []), ...(exchange ? [exchange] : [])];
        return {
            page: {
                ...settle(page, id, cost, at),
                session: mine
                    ? {
                          exchanges: exchanges.slice(-KEPT_EXCHANGES),
                          expireAt: at + LIMITS.sessionMs,
                      }
                    : session,
            },
            result: undefined,
        };
    });
}

const earlier = (exchanges: readonly Exchange[]): Message[] =>
    exchanges.flatMap(({ question, answer }) => [
        { role: 'user' as const, content: question },
        { role: 'assistant' as const, content: answer },
    ]);

function createTab() {
    let cost = 0;
    let rounds = 0;
    return {
        add: (amount: number) => (cost += amount),
        count: () => (rounds += 1),
        cost: () => cost,
        rounds: () => rounds,
    };
}
type Tab = ReturnType<typeof createTab>;

function faultOf(err: unknown, signal: AbortSignal): string {
    if (signal.aborted) return 'out of time';
    if (err instanceof UnknownReference) return 'unknown reference';
    if (err instanceof ModelFailure) return err.reason;
    return 'no answer';
}

async function charged<T extends { readonly cost: number }>(
    tab: Tab,
    call: Promise<T>,
): Promise<T> {
    try {
        const result = await call;
        tab.add(result.cost);
        return result;
    } catch (err) {
        if (err instanceof ModelFailure) tab.add(err.cost);
        throw err;
    }
}

// Runs the tools Claude asked for, and leaves out results that would make the next round too long.
function answerTools(
    content: Message['content'],
    sent: Message[],
    context: ToolContext,
    send: Send,
) {
    const uses =
        typeof content === 'string'
            ? []
            : content.flatMap((block) => (block.type === 'tool_use' ? [block] : []));
    let room = LIMITS.inputTokens - FIXED_TOKENS - tokensIn([sent, content]) - 200;
    return uses.map(({ id, name, input }) => {
        const result = runTool(name, input, context);
        const size = tokensIn(result.content) + 60;
        const fits = size <= room;
        room -= fits ? size : tokensIn(NO_ROOM) + 60;
        if (fits && result.step) send({ type: 'step', ...result.step });
        if (fits && result.scene) send({ type: 'scene', action: result.scene });
        if (fits && result.plan) send({ type: 'plan', plan: result.plan });
        return {
            type: 'tool_result' as const,
            tool_use_id: id,
            content: fits ? result.content : NO_ROOM,
            is_error: !fits || result.failed === true,
        };
    });
}

// The list is not among Claude's own words, and a follow-up such as "add Dumbo" needs it.
function planWords({ day, stops }: GuidePlan): string {
    const names = stops.map(({ ride }) => RIDES.find(({ id }) => id === ride)?.name ?? '');
    return ` (The plan shown for ${day}: ${names.join(', ')}.)`;
}

async function answer(
    asked: Asked,
    exchanges: readonly Exchange[],
    deps: AskDeps,
    tab: Tab,
    send: Send,
    signal: AbortSignal,
) {
    const [snapshot, rideData] = await Promise.all([deps.snapshot(), deps.rideData()]);
    if (!snapshot) throw new Stopped('unavailable');
    const now = deps.now();
    const { viewingAt, question } = asked;
    const references = createReferences();
    const context = { snapshot, rideData, now, viewingAt, references };
    let planned = '';
    const sendOn = (event: GuideEvent) => {
        if (event.type === 'plan') planned = planWords(event.plan);
        send(event);
    };
    const filler = references.filler();
    const say = (delta: string) => delta && send({ type: 'text', delta });
    let typed = 0;
    let messages = [
        ...earlier(exchanges),
        { role: 'user' as const, content: `${situation(now, viewingAt)}\n\n${question}` },
    ] satisfies Message[] as Message[];

    for (let round = 1; round <= LIMITS.rounds; round++) {
        signal.throwIfAborted();
        const size = FIXED_TOKENS + tokensIn(messages);
        if (size > LIMITS.inputTokens) throw new Stopped('unavailable');
        // Another set of results would leave no room for a round after this one.
        const final = round === LIMITS.rounds || size > LIMITS.inputTokens * 0.8;
        tab.count();
        const request = { messages, final };
        const reply = await charged(
            tab,
            deps.model.round(request, (delta) => say(filler.push(delta)), signal),
        );
        typed +=
            reply.content
                .flatMap((block) => (block.type === 'text' ? [block.text] : []))
                .join(' ')
                .match(TYPED)?.length ?? 0;
        if (reply.stop === 'tool_use' && !final) {
            if (filler.kept().trim() && !/\s$/.test(filler.kept())) say(filler.push(' '));
            const results = answerTools(reply.content, messages, context, sendOn);
            messages = [
                ...messages,
                { role: 'assistant', content: reply.content },
                { role: 'user', content: results },
            ];
            continue;
        }
        say(filler.end());
        // An answer cut short at its limit is still worth reading, but a refusal is not an answer.
        const spoke = filler.kept().trim() !== '';
        if (!spoke || (reply.stop !== 'end_turn' && reply.stop !== 'max_tokens')) break;
        return { said: `${filler.kept().slice(0, KEPT_LENGTH)}${planned}`, typed };
    }
    throw new Stopped('unavailable');
}

export async function askGuide(
    asked: Asked,
    deps: AskDeps,
    send: Send,
    left: AbortSignal,
): Promise<Outcome> {
    const id = deps.newId();
    const begun = await begin(asked, id, deps);
    if (typeof begun === 'string') {
        send({ type: 'stopped', reason: begun });
        return { ended: begun, cost: 0, rounds: 0, typedFigures: 0 };
    }
    const signal = AbortSignal.any([left, AbortSignal.timeout(LIMITS.answerMs)]);
    const tab = createTab();
    const end = (ended: Outcome['ended'], typedFigures = 0): Outcome => ({
        ended,
        cost: tab.cost(),
        rounds: tab.rounds(),
        typedFigures,
    });
    let exchange: Exchange | undefined;
    try {
        const previous = begun.at(-1)?.question;
        const { disney } = await charged(tab, deps.model.topic(asked.question, previous, signal));
        if (!disney) throw new Stopped('off_topic');
        const { said, typed } = await answer(asked, begun, deps, tab, send, signal);
        exchange = { question: asked.question, answer: said };
        send({ type: 'done' });
        return end('done', typed);
    } catch (err) {
        if (left.aborted) return end('left');
        const known =
            err instanceof Stopped ||
            err instanceof ModelFailure ||
            err instanceof UnknownReference;
        const reason = err instanceof Stopped ? err.reason : 'unavailable';
        send({ type: 'stopped', reason });
        if (!known && !signal.aborted) throw err;
        const fault = reason === 'unavailable' && { fault: faultOf(err, signal) };
        return { ...end(reason), ...fault };
    } finally {
        await finish(asked, id, tab.cost(), exchange, deps);
    }
}
