import { log } from '../log';

const REMEMBER_MS = 3_600_000;
// Anything else could not be sent as a header, and would fail every request.
const LOOKS_RIGHT = /^pk_[A-Za-z0-9_]+$/;

// The key only raises Parky's limits, so the site does without one that cannot be read.
export function rememberKey(read: () => Promise<string>): (now: number) => Promise<string | null> {
    let held: { readonly at: number; readonly key: string | null } | undefined;
    return async (now) => {
        if (held && now - held.at < REMEMBER_MS) return held.key;
        const key = await read().catch((err: unknown) => {
            log('info', 'poll.no_parky_key', { reason: String(err) });
            return '';
        });
        held = { at: now, key: LOOKS_RIGHT.test(key) ? key : null };
        return held.key;
    };
}
