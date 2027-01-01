export const CHANGE_LOG = 'change-log.json';

export interface Change {
    // The pull request that made it.
    readonly number: number;
    // The day in Anaheim, as 2026-12-31.
    readonly day: string;
    readonly title: string;
}
