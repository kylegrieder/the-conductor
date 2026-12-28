import type { Park, Show, ShowKind } from '../../../shared/contract';
import { log } from '../log';
import type { RawShowtimes } from './types';

interface Headline {
    readonly name: string;
    readonly kind: ShowKind;
}

const LISTED: readonly (Headline & { readonly match: string })[] = [
    { match: 'believe...in holiday magic', name: 'Holiday fireworks', kind: 'fireworks' },
    { match: 'fantasmic', name: 'Fantasmic!', kind: 'show' },
    { match: 'world of color', name: 'World of Color', kind: 'show' },
    { match: 'christmas fantasy parade', name: 'A Christmas Fantasy Parade', kind: 'parade' },
    { match: 'magic happens', name: 'Magic Happens', kind: 'parade' },
    { match: 'viva navidad', name: '¡Viva Navidad!', kind: 'parade' },
    {
        match: 'lunar new year procession',
        name: 'Mulan’s Lunar New Year Procession',
        kind: 'parade',
    },
    { match: 'frightfully fun parade', name: 'Frightfully Fun Parade', kind: 'parade' },
    { match: 'halloween screams', name: 'Halloween Screams', kind: 'fireworks' },
    { match: 'dreams come true', name: 'Remember... Dreams Come True', kind: 'fireworks' },
];

const UNLISTED: readonly (readonly [word: string, kind: ShowKind])[] = [
    ['fireworks', 'fireworks'],
    ['parade', 'parade'],
    ['spectacular', 'show'],
];

// The clock's name contains "parade" but it is not one.
const EXCLUDED = 'clock parade and projection show';

function classify(feedName: string): Headline | null {
    const lower = feedName.toLowerCase();
    if (lower.includes(EXCLUDED)) return null;
    const listed = LISTED.find((entry) => lower.includes(entry.match));
    // On some nights a fireworks show goes on without its fireworks
    const dark = listed?.kind === 'fireworks' && lower.includes('projection');
    if (listed && dark)
        return { name: listed.name.replace('fireworks', 'projections'), kind: 'show' };
    if (listed) return { name: listed.name, kind: listed.kind };
    const unlisted = UNLISTED.find(([word]) => lower.includes(word));
    if (!unlisted) return null;
    const name = feedName.replace(/[®™"“”]/g, '').trim();
    log('warn', 'shows.unlisted', { name });
    return { name, kind: unlisted[1] };
}

export function toShows(raw: readonly RawShowtimes[], park: Park): Show[] {
    const shows = raw.flatMap(({ name: feedName, starts }) => {
        const headline = classify(feedName);
        if (!headline) return [];
        const { name, kind } = headline;
        return starts.filter(Number.isFinite).map((at) => ({ name, park, at, kind }));
    });
    return shows.sort((a, b) => a.at - b.at);
}
