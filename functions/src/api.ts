import type { Store } from './poll';

export interface ApiResponse {
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly body: string;
}

const COMMON = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
};

const REMEMBER_MS = 30_000;

export function rememberSnapshot(
    store: Pick<Store, 'snapshot'>,
    clock: () => number = Date.now,
): Pick<Store, 'snapshot'> {
    let held: { readonly at: number; readonly json: Promise<string | null> } | null = null;
    return {
        async snapshot() {
            if (held && clock() - held.at < REMEMBER_MS) return held.json;
            const mine = { at: clock(), json: store.snapshot() };
            held = mine;
            const forget = () => {
                if (held === mine) held = null;
            };
            try {
                const json = await mine.json;
                if (json === null) forget();
                return json;
            } catch (err) {
                forget();
                throw err;
            }
        },
    };
}

export async function handleApi(
    request: { readonly method: string; readonly path: string; readonly hasQuery?: boolean },
    park: Pick<Store, 'snapshot'>,
    rideData: Pick<Store, 'snapshot'>,
): Promise<ApiResponse> {
    const { path } = request;
    const store = path === '/api/park' ? park : path === '/api/rides' ? rideData : undefined;
    if (!store) return failure(404, 'not_found');
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        return failure(405, 'method_not_allowed', { Allow: 'GET, HEAD' });
    }
    // Each new query string would miss the CDN and cost a database read.
    if (request.hasQuery) return failure(400, 'no_query_allowed');
    const body = await store.snapshot();
    if (body === null) return failure(503, 'warming_up', { 'Retry-After': '15' });
    const headers = { ...COMMON, 'Cache-Control': 'public, max-age=60, s-maxage=60' };
    return { status: 200, headers, body };
}

function failure(
    status: number,
    error: string,
    headers: Readonly<Record<string, string>> = {},
): ApiResponse {
    return { status, headers: { ...COMMON, ...headers }, body: JSON.stringify({ error }) };
}
