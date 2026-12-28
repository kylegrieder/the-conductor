import { gzipSync } from 'node:zlib';

interface Reply<Body> {
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly body: Body;
}

const WORTHWHILE = 1000;

// Firebase Hosting compresses the site's own files, but not what a function sends.
export function compress(reply: Reply<string>, accepted: boolean): Reply<string | Buffer> {
    const headers = { ...reply.headers, Vary: 'Accept-Encoding' };
    if (!accepted || reply.body.length < WORTHWHILE) return { ...reply, headers };
    return {
        ...reply,
        headers: { ...headers, 'Content-Encoding': 'gzip' },
        body: gzipSync(reply.body),
    };
}
