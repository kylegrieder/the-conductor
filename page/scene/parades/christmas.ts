import { WALKERS } from '../parade-figures';
import { FLOATS } from '../parade-floats';
import type { Unit } from './kit';

// The order of this parade, as this year's was reported.
export const CHRISTMAS: readonly Unit[] = [
    { float: FLOATS.opening, long: 0.65 },
    { walk: [WALKERS.soldier], rows: 6 },
    { walk: [WALKERS.elf], rows: 2 },
    { float: FLOATS.mailroom, long: 0.75 },
    { walk: [WALKERS.snowman], rows: 2 },
    { walk: [WALKERS.skater], rows: 3 },
    { float: FLOATS.frozen, long: 1 },
    { float: FLOATS.gingerbreadBook, long: 0.36 },
    { walk: [WALKERS.baker, WALKERS.gingerbread], rows: 4 },
    { float: FLOATS.gingerbreadHouse, long: 0.74 },
    { float: FLOATS.ballroom, long: 0.9 },
    { walk: [WALKERS.courtier], rows: 3 },
    { float: FLOATS.spaceBlocks, long: 0.52 },
    { float: FLOATS.jeep, long: 0.46 },
    { walk: [WALKERS.elf], rows: 2 },
    { float: FLOATS.cowboyBlocks, long: 0.52 },
    { walk: [WALKERS.victorian], rows: 4 },
    { float: FLOATS.ornamentTree, long: 0.42 },
    { walk: [WALKERS.reindeer], rows: 4 },
    { float: FLOATS.santa, long: 1.02 },
];
