import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';

import { handleApi, rememberSnapshot } from './api';
import { createGuide } from './guide';
import { serveGuide } from './guide/serve';
import { GUIDE_PATHS } from './guide/http';
import { askUrl } from './guide/settings';
import { createSecrets } from './guide/secrets';
import { createFeedClient } from './feed/client';
import { rememberKey } from './feed/parky-key';
import { poll as runPoll } from './poll';
import { updateRideData } from './ride-data';
import { createRideDataStore, createStore } from './store';

const REGION = 'us-central1';
const PROJECT = process.env.GCLOUD_PROJECT ?? '';
const db = getFirestore(initializeApp());
const store = createStore(db);
const remembered = rememberSnapshot(store);
const rideData = createRideDataStore(db);
const rememberedRideData = rememberSnapshot(rideData);
const guide = createGuide(
    db,
    { project: PROJECT, askUrl: askUrl(REGION, PROJECT) },
    remembered,
    rememberedRideData,
);
const secret = createSecrets(PROJECT);
const parkyKey = rememberKey(() => secret('parky-api-key'));

export const api = onRequest(
    {
        region: REGION,
        maxInstances: 3,
        memory: '512MiB',
        timeoutSeconds: 60,
        // Claude trusts this account by name, so nothing else may run as it.
        serviceAccount: 'park-api@',
    },
    async (request, response) => {
        const { method, path, url } = request;
        if (GUIDE_PATHS.includes(path)) return serveGuide(request, response, guide);
        const hasQuery = url.includes('?');
        const { status, headers, body } = await handleApi(
            { method, path, hasQuery },
            remembered,
            rememberedRideData,
        );
        response.status(status).set(headers).send(body);
    },
);

export const poll = onSchedule(
    {
        schedule: '*/5 * * * *',
        region: REGION,
        maxInstances: 1,
        concurrency: 1,
        memory: '256MiB',
        timeoutSeconds: 60,
        retryCount: 0,
    },
    async () => {
        const now = Date.now();
        const client = createFeedClient(fetch, await parkyKey(now));
        await runPoll(client, store, now);
        await Promise.all([updateRideData(client.rideData, rideData, now), guide.sweep()]);
    },
);
