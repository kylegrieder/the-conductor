import type { Era } from '../then/era';
import { FACTS } from './facts';
import { buildLand } from './land';
import type { OldPark } from './old-park';
import { tierAt, tierOf, topOf, viewOf, WHOLE_PARK } from './views';

export const eraOf = (park: OldPark): Era => ({
    year: 1955,
    home: WHOLE_PARK,
    places: FACTS.map(({ id, name }) => {
        const [x, z] = park.spots[id] ?? [0, 0];
        return { id, name, tier: tierOf(id), at: [x, topOf(id), z] };
    }),
    viewOf: (id, lifted) => viewOf(id, park, lifted),
    tierAt,
    buildLand: (small, warm) => buildLand(park, small, warm),
});
