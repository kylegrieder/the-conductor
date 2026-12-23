import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';

import { handleApi, rememberSnapshot } from './api';
import { createFeedClient } from './feed/client';
import { poll as runPoll } from './poll';
import { createStore } from './store';

const REGION = 'us-central1';
const store = createStore(getFirestore(initializeApp()));
const remembered = rememberSnapshot(store);

export const api = onRequest(
    { region: REGION, maxInstances: 3, memory: '256MiB', timeoutSeconds: 10 },
    async (request, response) => {
        const { method, path, url } = request;
        const hasQuery = url.includes('?');
        const { status, headers, body } = await handleApi({ method, path, hasQuery }, remembered);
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
    () => runPoll(createFeedClient(), store, Date.now()),
);
