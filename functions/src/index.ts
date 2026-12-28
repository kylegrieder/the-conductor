import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';

import { handleApi, rememberSnapshot } from './api';
import { compress } from './compress';
import { createGuide } from './guide';
import { serveGuide } from './guide/serve';
import { GUIDE_PATHS } from './guide/http';
import { askUrl } from './guide/settings';
import { createSecrets } from './guide/secrets';
import { createFeedClient } from './feed/client';
import { rememberKey, THEMEPARKS_KEY } from './feed/parky-key';
import { poll as runPoll } from './poll';
import { REACH_WITHOUT_KEY } from './records/digest';
import { updateRecords } from './records/update';
import { updateRideData } from './ride-data';
import { createRecordStore, createRideDataStore, createStore } from './store';

const REGION = 'us-central1';
const PROJECT = process.env.GCLOUD_PROJECT ?? '';
const db = getFirestore(initializeApp());
const store = createStore(db);
const remembered = rememberSnapshot(store);
const rideData = createRideDataStore(db);
const rememberedRideData = rememberSnapshot(rideData);
const records = createRecordStore(db);
const rememberedRecords = rememberSnapshot(records);
const guide = createGuide(
    db,
    { project: PROJECT, askUrl: askUrl(REGION, PROJECT) },
    remembered,
    rememberedRideData,
);
const secret = createSecrets(PROJECT);
const parkyKey = rememberKey(() => secret('parky-api-key'));
const themeparksKey = rememberKey(() => secret('themeparks-api-key'), 'themeparks', THEMEPARKS_KEY);
// How many days back ThemeParks.wiki tells of to someone with a free key.
const REACH_WITH_KEY = 29;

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
        const reply = await handleApi(
            { method, path, hasQuery },
            {
                '/api/park': remembered,
                '/api/rides': rememberedRideData,
                '/api/records': rememberedRecords,
            },
        );
        const accepted = request.acceptsEncodings('gzip') === 'gzip';
        const { status, headers, body } = compress(reply, accepted);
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
        const [parky, themeparks] = await Promise.all([parkyKey(now), themeparksKey(now)]);
        const client = createFeedClient(fetch, parky, themeparks);
        const reach = themeparks ? REACH_WITH_KEY : REACH_WITHOUT_KEY;
        await runPoll(client, store, now);
        await Promise.all([
            updateRideData(client.rideData, rideData, now),
            updateRecords(client, records, now, reach),
            guide.sweep(),
        ]);
    },
);
