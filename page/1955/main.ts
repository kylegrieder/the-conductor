import '@fontsource/limelight/latin-400.css';
import '@fontsource/josefin-sans/latin-400.css';
import '@fontsource/josefin-sans/latin-600.css';
import '../style.css';
import './1955.css';

import mapUrl from '../map/1955.json?url';
import { unpackMap } from '../map/packed-map';
import { cardsOf } from '../then/card';
import { loadMap, openPage } from '../then/open-page';
import { showEffects } from './effects';
import { FACTS } from './facts';
import { clockAt, momentAt, OPENING_MINUTE } from './last-day';
import type { OldPark } from './old-park';
import { priceText, ticketText } from './tickets';

openPage({
    ...{ year: 1955, openingMinute: OPENING_MINUTE, momentAt, clockAt, showEffects },
    ...cardsOf(FACTS, ({ id }) => [
        ['Ticket', ticketText(id)],
        ['Price', priceText(id)],
    ]),
    async loadEra() {
        const [{ eraOf }, map] = await Promise.all([import('./era-1955'), loadMap(mapUrl)]);
        return eraOf(unpackMap<OldPark>(map));
    },
});
