import {
    oidcFederationProvider,
    type OIDCFederationConfig,
} from '@anthropic-ai/sdk/lib/credentials/oidc-federation';
import { WorkloadIdentityError } from '@anthropic-ai/sdk/lib/credentials/types';

import type { ClaudeIds } from './settings';

const CLAUDE = 'https://api.anthropic.com';
// The full format adds the account's email, which the rule at Claude checks.
const IDENTITY = `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${CLAUDE}&format=full`;
// Two calls this long still fit between the guide's own deadline and the function's.
const GIVE_UP_MS = 4000;

export class SignInFailed extends Error {
    constructor(
        readonly reason: string,
        options: ErrorOptions,
    ) {
        super('Signing in to Claude failed', options);
    }
}

type Credentials = ReturnType<typeof oidcFederationProvider>;

export function googleSignIn(ids: ClaudeIds, fetcher: typeof fetch = fetch): Credentials {
    const impatient: OIDCFederationConfig['fetch'] = (input, init) =>
        fetcher(input as string, {
            ...(init as RequestInit),
            signal: AbortSignal.timeout(GIVE_UP_MS),
        });
    const exchange = oidcFederationProvider({
        async identityTokenProvider() {
            const response = await impatient(IDENTITY, {
                headers: { 'Metadata-Flavor': 'Google' },
            });
            if (!response.ok) throw new Error(`Google answered ${response.status}`);
            return (await response.text()).trim();
        },
        federationRuleId: ids.rule,
        organizationId: ids.organization,
        workspaceId: ids.workspace,
        baseURL: CLAUDE,
        fetch: impatient,
    });
    return async (options) => {
        try {
            return await exchange(options);
        } catch (err) {
            const status = err instanceof WorkloadIdentityError ? err.statusCode : null;
            throw new SignInFailed(status ? `sign-in ${status}` : 'sign-in', { cause: err });
        }
    };
}
