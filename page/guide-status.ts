import type { GuideStatus } from '../shared/guide';

type Fields = Readonly<Record<string, unknown>>;

export const fieldsOf = (value: unknown): Fields =>
    typeof value === 'object' && value !== null ? (value as Fields) : {};

export async function loadStatus(): Promise<GuideStatus> {
    try {
        const response = await fetch('/api/guide', { credentials: 'same-origin' });
        if (!response.ok) return { open: false };
        const { open, siteKey, askUrl, usedToday } = fieldsOf(await response.json());
        if (open !== true) return { open: false };
        return {
            open,
            ...(typeof siteKey === 'string' && { siteKey }),
            ...(typeof askUrl === 'string' && { askUrl }),
            ...(typeof usedToday === 'number' && { usedToday }),
        };
    } catch {
        return { open: false };
    }
}
