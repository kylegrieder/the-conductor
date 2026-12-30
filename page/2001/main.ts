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
import { loadMap, openPage } from '../then/open-page';
import { FACTS } from './facts';
import { momentAt, OPENING_MINUTE } from './opening-day';

openPage({
    ...{ year: 2001, openingMinute: OPENING_MINUTE, momentAt, clockAt },
    ...cardsOf(FACTS),
    async loadEra() {
        const [{ eraOf }, map] = await Promise.all([import('./era-2001'), loadMap(mapUrl)]);
        return eraOf(unpackMap<ResortMap>(map));
    },
});
