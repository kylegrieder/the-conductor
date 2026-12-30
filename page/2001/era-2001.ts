import type { ResortMap } from '../map/types';
import type { Era } from '../then/era';
import { FACTS, LANDS } from './facts';
import { buildLand } from './land';
import { SPOTS, tierAt, viewOf, WHOLE_RESORT } from './views';

export const eraOf = (today: ResortMap): Era => ({
    year: 2001,
    home: WHOLE_RESORT,
    places: FACTS.map((fact) => ({
        id: fact.id,
        name: fact.name,
        tier: LANDS.includes(fact) ? 'lands' : 'attractions',
        at: SPOTS[fact.id]?.at ?? [0, 0, 0],
    })),
    viewOf,
    tierAt,
    buildLand: (small, warm) => buildLand(today, small, warm),
});
