import type { ParkSnapshot, Show } from '../../shared/contract';
import { calendarDay } from '../../shared/ride-rows';
import type { AppState, Store } from '../store';
import type { DevSettings } from './settings';

type Season = NonNullable<DevSettings['season']>;
type Listed = Omit<Show, 'at'> & { readonly hours: readonly number[] };

const NIGHTLY: readonly Listed[] = [
    { name: 'World of Color', park: 'dca', kind: 'show', hours: [21, 22.25] },
    { name: 'Fantasmic!', park: 'dl', kind: 'show', hours: [21, 22.5] },
];
// A typical day of each season, for looking at shows that the park is not putting on today.
const TYPICAL: Readonly<Record<Season, readonly Listed[]>> = {
    winter: [
        { name: 'A Christmas Fantasy Parade', park: 'dl', kind: 'parade', hours: [15.25, 17.5] },
        { name: '¡Viva Navidad!', park: 'dca', kind: 'parade', hours: [14.5, 15.5, 17.25] },
        { name: 'Holiday fireworks', park: 'dl', kind: 'fireworks', hours: [21.5] },
        ...NIGHTLY,
    ],
    halloween: [
        { name: 'Frightfully Fun Parade', park: 'dca', kind: 'parade', hours: [19.75, 22.75] },
        { name: 'Halloween Screams', park: 'dl', kind: 'fireworks', hours: [21.5] },
        ...NIGHTLY,
    ],
    lunar: [
        {
            name: 'Mulan’s Lunar New Year Procession',
            park: 'dca',
            kind: 'parade',
            hours: [11.5, 13.5],
        },
        ...NIGHTLY,
    ],
    none: [
        { name: 'Magic Happens', park: 'dl', kind: 'parade', hours: [15.5, 18] },
        { name: 'Remember... Dreams Come True', park: 'dl', kind: 'fireworks', hours: [21.5] },
        ...NIGHTLY,
    ],
};

const [HOUR, MINUTE] = [3_600_000, 60_000];
const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
});
function midnightBefore(now: number): number {
    const parts = clock.formatToParts(now);
    const part = (name: string) => Number(parts.find(({ type }) => type === name)?.value);
    const since = part('hour') * HOUR + part('minute') * MINUTE;
    return Math.floor(now / MINUTE) * MINUTE - since;
}

export function exampleShows(season: Season, now: number): readonly Show[] {
    const midnight = midnightBefore(now);
    return [-24, 0, 24]
        .flatMap((day) =>
            TYPICAL[season].flatMap(({ hours, ...show }) =>
                hours.map((hour) => ({ ...show, at: midnight + (day + hour) * HOUR })),
            ),
        )
        .sort((a, b) => a.at - b.at);
}

// Keeps the real list, to put back when no season is chosen, and swaps in the example for others.
export function swapShows(
    store: Store<AppState>,
    settings: DevSettings,
    clock: () => number | undefined = () => undefined,
): () => void {
    const real = new WeakMap<ParkSnapshot, ParkSnapshot>();
    let known = '';
    return () => {
        const { snapshot, now: actual } = store.get();
        const now = clock() ?? actual;
        if (!snapshot) return;
        const { season } = settings;
        const wanted = season ? `${season} ${calendarDay(now)}` : '';
        const untouched = !real.has(snapshot);
        if (untouched ? !season : wanted === known) return;
        known = wanted;
        const original = real.get(snapshot) ?? snapshot;
        if (!season) {
            store.set({ snapshot: original });
            return;
        }
        const swapped = { ...original, shows: [...exampleShows(season, now)] };
        real.set(swapped, original);
        store.set({ snapshot: swapped });
    };
}
