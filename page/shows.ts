import type { Show } from '../shared/contract';
import { NO_ROUTE, type AppState } from './store';

export const WORLD_OF_COLOR = 'World of Color';
export const FANTASMIC = 'Fantasmic!';
const MINUTE = 60_000;

// The longer of its two versions, whose last minute is dark.
export const WORLD_OF_COLOR_LASTS = 25 * MINUTE;
export const FANTASMIC_LASTS = 25 * MINUTE;
const FIREWORKS_LAST = 16 * MINUTE;
export const HOLIDAY_FIREWORKS = 'Holiday fireworks';
export const HALLOWEEN_SCREAMS = 'Halloween Screams';
// The same show on the nights when it goes on without fireworks.
export const HOLIDAY_PROJECTIONS = 'Holiday projections';
export const DREAMS_COME_TRUE = 'Remember... Dreams Come True';
// Kept apart from the 3D code that draws them, which the timeline should not have to wait for.
const LASTS: Readonly<Record<string, number>> = {
    [WORLD_OF_COLOR]: WORLD_OF_COLOR_LASTS,
    [FANTASMIC]: FANTASMIC_LASTS,
    'A Christmas Fantasy Parade': 44 * MINUTE,
    '¡Viva Navidad!': 12 * MINUTE,
    'Magic Happens': 42 * MINUTE,
    'Mulan’s Lunar New Year Procession': 25 * MINUTE,
    'Frightfully Fun Parade': 25 * MINUTE,
    [HALLOWEEN_SCREAMS]: 10 * MINUTE,
    [DREAMS_COME_TRUE]: FIREWORKS_LAST,
    [HOLIDAY_PROJECTIONS]: FIREWORKS_LAST,
};

const ON_THE_CASTLE: readonly string[] = [
    HALLOWEEN_SCREAMS,
    DREAMS_COME_TRUE,
    HOLIDAY_FIREWORKS,
    HOLIDAY_PROJECTIONS,
];
export const lightsCastle = ({ name }: Show): boolean => ON_THE_CASTLE.includes(name);

// How long a show runs, or nothing for one that the park does not draw.
export const showLasts = ({ name, kind }: Show): number | undefined =>
    LASTS[name] ?? (kind === 'fireworks' ? FIREWORKS_LAST : undefined);

// Fast enough to see a whole show in a couple of minutes, and slow enough to follow it.
export const SHOW_SPEED = 12;

const isSame = (a: Show | undefined, b: Show) => a?.name === b.name && a.at === b.at;

// Whether the moment on the timeline is still within the show that was chosen.
export function isWatching({ watching, at }: Pick<AppState, 'watching' | 'at'>): boolean {
    if (!watching || at === undefined) return false;
    return at >= watching.at && at < watching.at + (showLasts(watching) ?? 0);
}

// Whether the camera is with the show too, rather than anywhere the visitor has gone since.
export const isFollowing = (state: AppState): boolean =>
    isWatching(state) && state.seated && !state.ride && !state.park && !state.area;

export function watch(state: AppState, show: Show): Partial<AppState> {
    const known = isWatching(state) && isSame(state.watching, show);
    if (known && isFollowing(state) && state.playing === 'show') return { playing: undefined };
    return {
        watching: show,
        at: known ? state.at : show.at,
        playing: 'show',
        seated: true,
        ride: undefined,
        route: NO_ROUTE,
        park: undefined,
        area: undefined,
        // A question can stay open beside the show, but the other panels are about something else.
        panel: state.panel === 'ask' ? 'ask' : undefined,
        menu: undefined,
        telling: false,
        flights: state.flights + 1,
    };
}
