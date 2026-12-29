import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage } from 'node:http';
import { extname, join, normalize } from 'node:path';

import type { ParkSnapshot } from '../shared/contract';
import { handleApi } from '../functions/src/api';
import { compress } from '../functions/src/compress';
import { GUIDE_PATHS } from '../functions/src/guide/http';
import { serveGuide } from '../functions/src/guide/serve';
import { createFeedClient } from '../functions/src/feed/client';
import type { ParkState } from '../functions/src/park-state';
import { poll, type Store } from '../functions/src/poll';
import config from '../firebase.json';
import { inventedDay } from './invented-day';
import { inventedRecords } from './invented-records';
import { inventedRideData } from './invented-ride-data';
import { LOCAL_SERVER, localGuide } from './local-guide';

let saved: { state: ParkState; snapshot: ParkSnapshot } | null = null;
const store: Store = {
    load: async () => saved?.state ?? null,
    save: async (state, snapshot) => {
        saved = { state, snapshot };
    },
    snapshot: async () => saved && JSON.stringify(saved.snapshot),
};
// An invented day shows any hour without asking the live services for anything.
const invented = process.argv.includes('--invented');
const served: Pick<Store, 'snapshot'> = invented
    ? { snapshot: async () => JSON.stringify(inventedDay(Date.now())) }
    : store;
// Real ride data takes a Parky key, which nothing here has.
const rideData: Pick<Store, 'snapshot'> = {
    snapshot: async () => (invented ? JSON.stringify(inventedRideData(Date.now())) : null),
};
const records: Pick<Store, 'snapshot'> = {
    snapshot: async () => (invented ? JSON.stringify(inventedRecords(Date.now())) : null),
};
const run = () =>
    poll(createFeedClient(), store, Date.now()).catch((err: unknown) => {
        process.stderr.write(`${String(err)}\n`);
    });

const TYPES: Readonly<Record<string, string>> = {
    '.bin': 'application/octet-stream',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.mp3': 'audio/mpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
};
const FUNCTIONS = 'https://us-central1-the-conductor-kyleg.cloudfunctions.net';
// The same headers as production, so a blocked script or font shows up before a deploy.
const headersAt = (...sources: readonly string[]) =>
    Object.fromEntries(
        config.hosting.headers
            .filter(({ source }) => sources.includes(source))
            .flatMap(({ headers }) =>
                headers.map(({ key, value }) => [key, value.replace(FUNCTIONS, LOCAL_SERVER)]),
            ),
    );
const siteHeaders = headersAt('**', '!/mini/**');
const miniHeaders = headersAt('**', '/mini/**');

const guide = localGuide(served.snapshot, rideData.snapshot);

async function bodyOf(request: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
        return undefined;
    }
}

async function handleFile(pathname: string) {
    const file = normalize(pathname.endsWith('/') ? `${pathname}index.html` : pathname);
    const headers = pathname.startsWith('/mini/') ? miniHeaders : siteHeaders;
    const type = TYPES[extname(file)];
    if (!type) return { status: 404, headers: siteHeaders, body: '' };
    try {
        const body = await readFile(join('dist', file));
        return { status: 200, headers: { ...headers, 'Content-Type': type }, body };
    } catch {
        return { status: 404, headers: siteHeaders, body: '' };
    }
}

createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    if (GUIDE_PATHS.includes(pathname)) {
        const body = await bodyOf(request);
        await serveGuide(Object.assign(request, { path: pathname, body }), response, guide);
        return;
    }
    const result = pathname.startsWith('/api/')
        ? compress(
              await handleApi(
                  { method: request.method ?? 'GET', path: pathname },
                  { '/api/park': served, '/api/rides': rideData, '/api/records': records },
              ),
              String(request.headers['accept-encoding']).includes('gzip'),
          )
        : await handleFile(pathname);
    response.writeHead(result.status, result.headers).end(result.body);
}).listen(8787, '127.0.0.1');

if (!invented) {
    setInterval(run, 300_000);
    await run();
}
