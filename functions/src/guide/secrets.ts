import { z } from 'zod';

const METADATA =
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';
const Token = z.object({ access_token: z.string() });
const Secret = z.object({ payload: z.object({ data: z.string() }) });

export type SecretName = 'guide-anthropic-key' | 'guide-turnstile-secret' | 'guide-session-secret';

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

// Read while running, because a secret named at deploy time would block every deploy until it exists.
export function createSecrets(project: string): (name: SecretName) => Promise<string> {
    const held = new Map<SecretName, Promise<string>>();
    return (name) => {
        const known = held.get(name);
        if (known) return known;
        const mine = fetchSecret(project, name);
        held.set(name, mine);
        mine.catch(() => held.delete(name));
        return mine;
    };
}
