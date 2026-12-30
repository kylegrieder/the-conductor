export type FactKind = 'land' | 'attraction';

// A date as exactly as it is known: a day as 1955-07-17, only a year, or the years in dispute.
export type KnownDate = string;

export interface Fact {
    readonly id: string;
    readonly name: string;
    readonly kind: FactKind;
    readonly was: string;
    readonly opened: KnownDate;
    readonly closed: KnownDate | 'still here';
    readonly now: string;
}

const DAY = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

export function dateText(date: KnownDate): string {
    if (date === 'still here') return 'Still here';
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) return date;
    return DAY.format(new Date(`${date}T00:00:00Z`));
}
