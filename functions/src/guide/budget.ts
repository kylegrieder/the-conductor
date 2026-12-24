import type { StopReason } from '../../../shared/guide';
import { LIMITS } from './limits';

export interface Spending {
    readonly month: string;
    readonly monthSpent: number;
    readonly day: string;
    readonly daySpent: number;
    // Questions in progress, each holding the most it could cost.
    readonly open: Readonly<Record<string, { readonly at: number; readonly held: number }>>;
}

export interface Visitor {
    readonly day: string;
    readonly spent: number;
    readonly asked: readonly number[];
    readonly open?: readonly string[];
}

export interface Books {
    readonly spending: Spending | undefined;
    readonly visitor: Visitor | undefined;
}

export type Reservation =
    | { readonly ok: true; readonly books: Books }
    | { readonly ok: false; readonly reason: StopReason };

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' });
export const dayOf = (now: number): string => dayFormat.format(now);

export function usedToday(spending: Spending | undefined, now: number): number {
    const day = dayOf(now);
    const inMonth = spending?.month === day.slice(0, 7);
    if (inMonth && spending.monthSpent > LIMITS.siteMonth - LIMITS.reserved) return 1;
    if (spending?.day !== day) return 0;
    // Questions stop once the most that one could cost no longer fits.
    return Math.min(spending.daySpent / (LIMITS.siteDay - LIMITS.reserved), 1);
}

// Turns the page on a new day or month, and charges questions whose server never reported back.
function brought(spending: Spending | undefined, now: number): Spending {
    const day = dayOf(now);
    const month = day.slice(0, 7);
    const entries = Object.entries(spending?.open ?? {});
    const isLost = ({ at }: { readonly at: number }) => now - at > LIMITS.reservationMs;
    const lost = entries
        .filter(([, entry]) => isLost(entry))
        .reduce((sum, [, { held }]) => sum + held, 0);
    return {
        month,
        monthSpent: (spending?.month === month ? spending.monthSpent : 0) + lost,
        day,
        daySpent: (spending?.day === day ? spending.daySpent : 0) + lost,
        open: Object.fromEntries(entries.filter(([, entry]) => !isLost(entry))),
    };
}

function visitorToday(visitor: Visitor | undefined, now: number): Visitor {
    const day = dayOf(now);
    return visitor?.day === day ? visitor : { day, spent: 0, asked: [] };
}

function visitorRefusal(visitor: Visitor, spending: Spending, now: number): StopReason | null {
    const recent = visitor.asked.filter((at) => now - at < LIMITS.windowMs);
    const overAsked = recent.length >= LIMITS.perWindow || visitor.asked.length >= LIMITS.perDay;
    if (overAsked || visitor.spent >= LIMITS.visitorDay) return 'visitor_limit';
    const inProgress = (visitor.open ?? []).filter((id) => id in spending.open);
    const held = inProgress.reduce((sum, id) => sum + (spending.open[id]?.held ?? 0), 0);
    const atMost = inProgress.length >= LIMITS.openPerVisitor;
    return atMost || visitor.spent + held >= LIMITS.visitorDay ? 'busy' : null;
}

function siteRefusal({ daySpent, monthSpent, open }: Spending): StopReason | null {
    const over = (held: number) =>
        daySpent + held + LIMITS.reserved > LIMITS.siteDay ||
        monthSpent + held + LIMITS.reserved > LIMITS.siteMonth;
    if (over(0)) return 'budget_spent';
    return over(Object.values(open).reduce((sum, { held }) => sum + held, 0)) ? 'busy' : null;
}

export function reserve(books: Books, id: string, now: number): Reservation {
    const spending = brought(books.spending, now);
    const visitor = visitorToday(books.visitor, now);
    const reason = visitorRefusal(visitor, spending, now) ?? siteRefusal(spending);
    if (reason) return { ok: false, reason };
    const open = (visitor.open ?? []).filter((other) => other in spending.open);
    return {
        ok: true,
        books: {
            spending: {
                ...spending,
                open: { ...spending.open, [id]: { at: now, held: LIMITS.reserved } },
            },
            visitor: { ...visitor, asked: [...visitor.asked, now], open: [...open, id] },
        },
    };
}

export function settle(books: Books, id: string, cost: number, now: number): Books {
    // Nothing is held for a question already settled, or already charged as lost.
    if (!books.spending || !(id in books.spending.open)) return books;
    const { [id]: _done, ...rest } = books.spending.open;
    const spending = brought({ ...books.spending, open: rest }, now);
    const visitor = visitorToday(books.visitor, now);
    return {
        spending: {
            ...spending,
            daySpent: spending.daySpent + cost,
            monthSpent: spending.monthSpent + cost,
        },
        visitor: {
            ...visitor,
            spent: visitor.spent + cost,
            open: (visitor.open ?? []).filter((other) => other !== id),
        },
    };
}
