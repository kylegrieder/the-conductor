import { randomUUID } from 'node:crypto';

import type { Firestore } from 'firebase-admin/firestore';
import { z } from 'zod';

import type { ParkSnapshot } from '../../../shared/contract';
import type { GuideStatus } from '../../../shared/guide';
import { log } from '../log';
import type { Store } from '../poll';
import { askGuide } from './ask';
import { usedToday } from './budget';
import type { GuideDeps } from './http';
import { createModel } from './model';
import { firestoreRecords, type Records } from './records';
import { createSecrets } from './secrets';
import { isHuman } from './turnstile';

const Settings = z.object({ open: z.literal(true), siteKey: z.string().min(1) });
const REMEMBER_MS = 30_000;

async function shareUsed(records: Records): Promise<Pick<GuideStatus, 'usedToday'>> {
    try {
        return { usedToday: usedToday(await records.spending(), Date.now()) };
    } catch (err) {
        // Only a figure to show, so it must not stop the guide from opening.
        log('warn', 'guide.spending_unread', { error: String(err) });
        return {};
    }
}

// Closed unless the settings document says otherwise, so it can be shut without a deploy.
function createStatus(db: Firestore, records: Records): () => Promise<GuideStatus> {
    let held: { readonly at: number; readonly status: GuideStatus } | undefined;
    return async () => {
        if (held && Date.now() - held.at < REMEMBER_MS) return held.status;
        const found = Settings.safeParse((await db.doc('guide/settings').get()).data());
        const status: GuideStatus = found.success
            ? { ...found.data, ...(await shareUsed(records)) }
            : { open: false };
        held = { at: Date.now(), status };
        return held.status;
    };
}

export function createGuide(
    db: Firestore,
    project: string,
    store: Pick<Store, 'snapshot'>,
): GuideDeps & { sweep(): Promise<void> } {
    const secret = createSecrets(project);
    const records = firestoreRecords(db);
    const snapshot = async () => {
        const json = await store.snapshot();
        return json === null ? null : (JSON.parse(json) as ParkSnapshot);
    };
    return {
        status: createStatus(db, records),
        sessionSecret: () => secret('guide-session-secret'),
        isHuman: async (token, address) =>
            isHuman(token, address, await secret('guide-turnstile-secret')),
        async ask(asked, send, left) {
            const model = createModel(await secret('guide-anthropic-key'));
            const deps = { model, records, snapshot, now: Date.now, newId: randomUUID };
            const outcome = await askGuide(asked, deps, send, left);
            log('info', 'guide.answered', { ...outcome });
        },
        now: Date.now,
        newId: randomUUID,
        sweep: () => records.sweep(Date.now()),
    };
}
