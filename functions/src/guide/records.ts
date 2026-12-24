import type { Firestore } from 'firebase-admin/firestore';

import type { Books, Spending, Visitor } from './budget';

export interface Exchange {
    readonly question: string;
    readonly answer: string;
}

export interface Session {
    readonly busy?: { readonly id: string; readonly until: number } | undefined;
    readonly exchanges: readonly Exchange[];
    readonly expireAt: number;
}

export interface Page extends Books {
    readonly session: Session | undefined;
}

export interface Keys {
    readonly visitor: string;
    readonly session: string;
}

export interface Records {
    // Reads and writes as one step, so two questions cannot spend the same money.
    change<T>(
        keys: Keys,
        turn: (page: Page) => { readonly page?: Page; readonly result: T },
    ): Promise<T>;
    spending(): Promise<Spending | undefined>;
    sweep(now: number): Promise<void>;
}

const DAY = 24 * 3_600_000;
const SWEPT_AT_ONCE = 200;

export function memoryRecords(): Records & { peek(visitor: string): Books } {
    let spending: Spending | undefined;
    const visitors = new Map<string, Visitor | undefined>();
    const sessions = new Map<string, Session | undefined>();
    return {
        async change(keys, turn) {
            const { page, result } = turn({
                spending,
                visitor: visitors.get(keys.visitor),
                session: sessions.get(keys.session),
            });
            if (page) {
                spending = page.spending;
                visitors.set(keys.visitor, page.visitor);
                sessions.set(keys.session, page.session);
            }
            return result;
        },
        spending: async () => spending,
        async sweep() {},
        peek: (visitor) => ({ spending, visitor: visitors.get(visitor) }),
    };
}

export function firestoreRecords(db: Firestore, now: () => number = Date.now): Records {
    const spendingRef = db.collection('guide').doc('spending');
    const visitorRef = (id: string) => db.collection('guide-visitors').doc(id);
    const sessionRef = (id: string) => db.collection('guide-sessions').doc(id);
    const read = <T>(json: unknown): T | undefined =>
        typeof json === 'string' ? (JSON.parse(json) as T) : undefined;

    return {
        change: (keys, turn) =>
            db.runTransaction(async (transaction) => {
                const refs = [spendingRef, visitorRef(keys.visitor), sessionRef(keys.session)];
                const [spending, visitor, session] = await transaction.getAll(...refs);
                const { page, result } = turn({
                    spending: read<Spending>(spending?.get('json')),
                    visitor: read<Visitor>(visitor?.get('json')),
                    session: read<Session>(session?.get('json')),
                });
                if (page) {
                    transaction.set(spendingRef, { json: JSON.stringify(page.spending) });
                    transaction.set(visitorRef(keys.visitor), {
                        json: JSON.stringify(page.visitor),
                        expireAt: now() + DAY,
                    });
                    transaction.set(sessionRef(keys.session), {
                        json: JSON.stringify(page.session),
                        expireAt: page.session?.expireAt ?? now(),
                    });
                }
                return result;
            }),
        spending: async () => read<Spending>((await spendingRef.get()).get('json')),
        async sweep(at) {
            const batch = db.batch();
            for (const name of ['guide-visitors', 'guide-sessions']) {
                const old = db.collection(name).where('expireAt', '<', at).limit(SWEPT_AT_ONCE);
                (await old.get()).docs.forEach(({ ref }) => batch.delete(ref));
            }
            await batch.commit();
        },
    };
}
