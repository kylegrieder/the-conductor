import { z } from 'zod';

const VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const Verdict = z.object({ success: z.boolean(), action: z.string().optional() });

export async function isHuman(
    token: string,
    address: string,
    secret: string,
    fetcher: typeof fetch = fetch,
): Promise<boolean> {
    const response = await fetcher(VERIFY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, response: token, remoteip: address }),
        signal: AbortSignal.timeout(8000),
    });
    const verdict = Verdict.safeParse(await response.json().catch(() => null));
    return verdict.success && verdict.data.success && verdict.data.action === 'ask';
}
