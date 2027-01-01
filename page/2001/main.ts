import '@fontsource/limelight/latin-400.css';
import '@fontsource/josefin-sans/latin-400.css';
import '@fontsource/josefin-sans/latin-600.css';
import '../style.css';
import '../1955/1955.css';

import { clockAt } from '../1955/last-day';
import { unpackMap } from '../map/packed-map';
import mapUrl from '../map/resort.json?url';
import type { ResortMap } from '../map/types';
import { cardsOf } from '../then/card';
import { effectsOf } from '../then/effects';
import { loadMap, openPage } from '../then/open-page';
import { FACTS } from './facts';
import { crowdAt, momentAt, OPENING_MINUTE } from './opening-day';

const showEffects = effectsOf({
    ...{ key: 'conductor:2001-filmed', filmedFirst: false, songs: 'MAIN_STREET', crowdAt },
    loadNoises: async () => (await import('./noises')).NOISES_2001,
});

openPage({
    ...{ year: 2001, openingMinute: OPENING_MINUTE, momentAt, clockAt, showEffects },
    ...cardsOf(FACTS),
    async loadEra() {
        const [{ eraOf }, map] = await Promise.all([import('./era-2001'), loadMap(mapUrl)]);
        return eraOf(unpackMap<ResortMap>(map));
    },
});
