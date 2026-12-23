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

export async function handleApi(
    request: { readonly method: string; readonly path: string },
    store: Pick<Store, 'snapshot'>,
): Promise<ApiResponse> {
    if (request.path !== '/api/park') return failure(404, 'not_found');
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        return failure(405, 'method_not_allowed', { Allow: 'GET, HEAD' });
    }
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
