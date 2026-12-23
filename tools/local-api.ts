import { createServer } from 'node:http';

import type { ParkSnapshot } from '../shared/contract';
import { handleApi } from '../functions/src/api';
import { createFeedClient } from '../functions/src/feed/client';
import type { ParkState } from '../functions/src/park-state';
import { poll, type Store } from '../functions/src/poll';

let saved: { state: ParkState; snapshot: ParkSnapshot } | null = null;
const store: Store = {
    load: async () => saved?.state ?? null,
    save: async (state, snapshot) => {
        saved = { state, snapshot };
    },
    snapshot: async () => saved && JSON.stringify(saved.snapshot),
};
const run = () =>
    poll(createFeedClient(), store, Date.now()).catch((err: unknown) => {
        process.stderr.write(`${String(err)}\n`);
    });

createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const result = await handleApi({ method: request.method ?? 'GET', path: pathname }, store);
    response.writeHead(result.status, result.headers).end(result.body);
}).listen(8787, '127.0.0.1');

setInterval(run, 300_000);
await run();
