import type { IncomingMessage, ServerResponse } from 'node:http';

import { log } from '../log';
import { handleGuide, type GuideDeps } from './http';

type Incoming = IncomingMessage & { readonly path: string; readonly body?: unknown };

// Hosting's own network names the visitor here; anyone calling the function directly could lie, so
// the site-wide caps never depend on it.
function addressOf({ headers, socket }: IncomingMessage): string {
    const named = headers['fastly-client-ip'];
    if (typeof named === 'string') return named;
    const forwarded = String(headers['x-forwarded-for'] ?? '').split(',');
    return forwarded.at(-1)?.trim() || (socket.remoteAddress ?? '');
}

export async function serveGuide(
    request: Incoming,
    response: ServerResponse,
    deps: GuideDeps,
): Promise<void> {
    const left = new AbortController();
    response.on('close', () => left.abort());
    const { method = 'GET', path, headers, body } = request;
    const address = addressOf(request);
    try {
        await handleGuide(
            { method, path, headers, address, body },
            {
                start: (status, given) => void response.writeHead(status, given),
                write: (text) => void response.write(text),
                end: () => void response.end(),
                left: left.signal,
            },
            deps,
        );
    } catch (err) {
        log('error', 'guide.failed', { error: err instanceof Error ? err.message : 'unknown' });
        if (!response.headersSent) response.writeHead(503, { 'Cache-Control': 'no-store' });
        response.end();
    }
}
