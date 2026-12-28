import { randomUUID } from 'node:crypto';

import type { Firestore } from 'firebase-admin/firestore';

import type { ParkSnapshot } from '../../../shared/contract';
import type { GuideStatus } from '../../../shared/guide';
import type { RideData } from '../../../shared/ride-data';
import { log } from '../log';
import type { Store } from '../poll';
import { askGuide } from './ask';
import { usedToday } from './budget';
import type { GuideDeps } from './http';
import { createModel, type Model } from './model';
import { firestoreRecords, type Records } from './records';
import { createSecrets } from './secrets';
import { readSettings, statusOf, type GuideSettings } from './settings';
import { googleSignIn } from './sign-in';
import { isHuman } from './turnstile';

const REMEMBER_MS = 30_000;
const SITE = 'https://disneyland.kyleg.net';

export interface GuidePlace {
    readonly project: string;
    readonly askUrl: string;
}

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
function createStatus(
    settings: () => Promise<GuideSettings | undefined>,
    records: Records,
    askUrl: string,
): () => Promise<GuideStatus> {
    let held: { readonly at: number; readonly status: GuideStatus } | undefined;
    return async () => {
        if (held && Date.now() - held.at < REMEMBER_MS) return held.status;
        const told = statusOf(await settings());
        const status = told.open ? { ...told, askUrl, ...(await shareUsed(records)) } : told;
        held = { at: Date.now(), status };
        return held.status;
    };
}

// Kept between questions, because the client holds a sign-in that lasts several minutes.
function createSignedIn(settings: () => Promise<GuideSettings | undefined>): () => Promise<Model> {
    let held: { readonly ids: string; readonly model: Model } | undefined;
    return async () => {
        const claude = (await settings())?.claude;
        if (!claude) throw new Error('The guide closed');
        const ids = JSON.stringify(claude);
        if (held?.ids !== ids)
            held = { ids, model: createModel({ credentials: googleSignIn(claude) }) };
        return held.model;
    };
}

export function createGuide(
    db: Firestore,
    { project, askUrl }: GuidePlace,
    store: Pick<Store, 'snapshot'>,
    rides: Pick<Store, 'snapshot'>,
): GuideDeps & { sweep(): Promise<void> } {
    const secret = createSecrets(project);
    const records = firestoreRecords(db);
    const settings = async () => readSettings((await db.doc('guide/settings').get()).data());
    const signedIn = createSignedIn(settings);
    const snapshot = async () => {
        const json = await store.snapshot();
        return json === null ? null : (JSON.parse(json) as ParkSnapshot);
    };
    const rideData = async () => {
        try {
            const json = await rides.snapshot();
            return json === null ? undefined : (JSON.parse(json) as RideData);
        } catch (err) {
            log('warn', 'guide.ride_data_unread', { error: String(err) });
            return undefined;
        }
    };
    return {
        status: createStatus(settings, records, askUrl),
        sessionSecret: () => secret('guide-session-secret'),
        isHuman: async (token, address) =>
            isHuman(token, address, await secret('guide-turnstile-secret')),
        async ask(asked, send, left) {
            const deps = {
                model: await signedIn(),
                records,
                snapshot,
                rideData,
                now: Date.now,
                newId: randomUUID,
            };
            const outcome = await askGuide(asked, deps, send, left);
            log('info', 'guide.answered', { ...outcome });
        },
        origins: [SITE, `https://${project}.web.app`, `https://${project}.firebaseapp.com`],
        now: Date.now,
        newId: randomUUID,
        sweep: () => records.sweep(Date.now()),
    };
}
