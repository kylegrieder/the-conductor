import type { PropKind } from '../page/map/types';

interface PropWay {
    readonly kind: PropKind;
    // Radians from south towards east, read from the mapped outline.
    readonly turn: number;
    // Set where the ground is right although a mapped roof lies beneath.
    readonly base?: number;
    // Moves a front clear of the building behind it, in map units.
    readonly ahead?: number;
}

// Mapped as buildings, but really ships, statues and trees.
export const PROP_WAYS: ReadonlyMap<number, PropWay> = new Map<number, PropWay>([
    // Millennium Falcon
    [1329137052, { kind: 'falcon', turn: 0.72 }],
    // The Resistance's two X-Wings
    [1469383331, { kind: 'xwing', turn: -1.57 }],
    [1469383332, { kind: 'xwing', turn: 2.21 }],
    // First Order TIE Echelon
    [700981542, { kind: 'tie', turn: 0.3 }],
    // Quinjet above Avengers Campus
    [983358329, { kind: 'quinjet', turn: -2.4 }],
    // Plane at Grizzly Peak Airfield
    [132789411, { kind: 'plane', turn: 1.07 }],
    // Pizza Planet's rocket
    [1343857736, { kind: 'rocket', turn: 0 }],
    // Donald's Boat
    [108426829, { kind: 'boat', turn: 1.1 }],
    // Unnamed ship beside the Rivers of America
    [156768541, { kind: 'boat', turn: 2.29 }],
    // Tomorrowland's Observatron
    [107804130, { kind: 'observatron', turn: 0, base: 0 }],
    // Astro Orbitor
    [761611922, { kind: 'astro', turn: 0, base: 0 }],
    // Launch Bay, in the old Carousel of Progress
    [146432488, { kind: 'launchbay', turn: 0, base: 0 }],
    // Autopia's round station
    [168833464, { kind: 'autopia', turn: 0, base: 0 }],
    // Tomorrowland's railroad stop
    [107403768, { kind: 'trainstop', turn: -0.28, base: 0 }],
    // Water tower in Hollywood Land
    [108865247, { kind: 'watertower', turn: 0 }],
    // Adventureland Treehouse
    [128480616, { kind: 'greattree', turn: 0 }],
    // The five Cozy Cones
    [336046672, { kind: 'cone', turn: 0.6 }],
    [336046674, { kind: 'cone', turn: 0.2 }],
    [336046677, { kind: 'cone', turn: 0.4 }],
    [336048225, { kind: 'cone', turn: -1.2 }],
    [336048233, { kind: 'cone', turn: -1.4 }],
    // Luigi's Leaning Tower of Tires
    [140300317, { kind: 'tirestack', turn: 0.7 }],
    // Sarge's Surplus Hut
    [169075698, { kind: 'quonset', turn: 2.27 }],
    // Fillmore's Taste-in
    [338062802, { kind: 'geodesic', turn: 1.8 }],
    // Radiator Springs Courthouse
    [116904971, { kind: 'courthouse', turn: -2.45 }],
    // Carthay Circle Restaurant
    [338063157, { kind: 'carthay', turn: Math.PI }],
    // Golden Zephyr
    [342771469, { kind: 'zephyr', turn: 0, base: 0 }],
    // Silly Symphony Swings
    [364262516, { kind: 'swings', turn: 0, base: 0 }],
    // Main Street Train Station
    [153044358, { kind: 'station', turn: Math.PI, base: 0.336 }],
    // The front of the Haunted Mansion
    [178238274, { kind: 'mansion', turn: 2.16, base: 0, ahead: 0.55 }],
    // King Arthur Carrousel
    [129691054, { kind: 'carrousel', turn: 0 }],
    // The clock tower of "it's a small world"
    [135489209, { kind: 'smallworld', turn: -0.35, base: 0 }],
]);
