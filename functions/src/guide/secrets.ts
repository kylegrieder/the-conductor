import { z } from 'zod';

const METADATA =
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';
const Token = z.object({ access_token: z.string() });
const Secret = z.object({ payload: z.object({ data: z.string() }) });

export type SecretName =
    'guide-turnstile-secret' | 'guide-session-secret' | 'parky-api-key' | 'themeparks-api-key';

async function fetchSecret(project: string, name: SecretName): Promise<string> {
    const signal = AbortSignal.timeout(8000);
    const token = await fetch(METADATA, { headers: { 'Metadata-Flavor': 'Google' }, signal });
    const { access_token: access } = Token.parse(await token.json());
    const url = `https://secretmanager.googleapis.com/v1/projects/${project}/secrets/${name}/versions/latest:access`;
    const response = await fetch(url, { headers: { Authorization: `Bearer ${access}` }, signal });
    if (!response.ok) throw new Error(`Secret ${name} answered ${response.status}`);
    const { payload } = Secret.parse(await response.json());
    return Buffer.from(payload.data, 'base64').toString('utf8').trim();
}

const REMEMBER_MS = 5 * 60_000;

// Read while running, because a secret named at deploy time would block every deploy until it exists.
export function createSecrets(project: string): (name: SecretName) => Promise<string> {
    const held = new Map<SecretName, { readonly at: number; readonly value: Promise<string> }>();
    return (name) => {
        const known = held.get(name);
        // Forgotten after a few minutes, so a replaced key takes over without a deploy.
        if (known && Date.now() - known.at < REMEMBER_MS) return known.value;
        const mine = fetchSecret(project, name);
        held.set(name, { at: Date.now(), value: mine });
        mine.catch(() => held.delete(name));
        return mine;
    };
}
