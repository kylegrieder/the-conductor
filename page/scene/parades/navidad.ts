import { WALKERS } from '../parade-figures';
import { FLOATS } from '../parade-floats';
import type { Unit } from './kit';

// The order of this parade, as this year's was reported.
export const NAVIDAD: readonly Unit[] = [
    { walk: [WALKERS.folklorico], rows: 3 },
    { walk: [WALKERS.mojiganga], rows: 1 },
    { float: FLOATS.fiesta, long: 0.8 },
    { walk: [WALKERS.mariachi], rows: 2 },
    { walk: [WALKERS.drummer], rows: 3 },
];
