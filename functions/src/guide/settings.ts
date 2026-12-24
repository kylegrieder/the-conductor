import { z } from 'zod';

import type { GuideStatus } from '../../../shared/guide';

const Id = z.string().min(1);
const Settings = z.object({
    open: z.literal(true),
    siteKey: Id,
    claude: z.object({ rule: Id, organization: Id, workspace: Id }),
});

export type GuideSettings = z.infer<typeof Settings>;
export type ClaudeIds = GuideSettings['claude'];

export function readSettings(stored: unknown): GuideSettings | undefined {
    return Settings.safeParse(stored).data;
}

// The function's own name is part of its address, and the page's paths follow it.
export const askUrl = (region: string, project: string): string =>
    `https://${region}-${project}.cloudfunctions.net/api/api/ask`;

// Visitors read this, so it names each field instead of passing the settings on.
export function statusOf(settings: GuideSettings | undefined): GuideStatus {
    return settings ? { open: true, siteKey: settings.siteKey } : { open: false };
}
