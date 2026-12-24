import type { PropKind } from '../page/map/types';

interface PropWay {
    readonly kind: PropKind;
    // Radians from south towards east, read from the mapped outline.
    readonly turn: number;
}

// Mapped as buildings, but really ships, statues and trees.
export const PROP_WAYS: ReadonlyMap<number, PropWay> = new Map([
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
    [132789411, { kind: 'plane', turn: -2.07 }],
    // Pizza Planet's rocket
    [1343857736, { kind: 'rocket', turn: 0 }],
    // Donald's Boat
    [108426829, { kind: 'boat', turn: 1.1 }],
    // Unnamed ship beside the Rivers of America
    [156768541, { kind: 'boat', turn: 2.29 }],
    // Tomorrowland's Observatron
    [107804130, { kind: 'observatron', turn: 0 }],
    // Water tower in Hollywood Land
    [108865247, { kind: 'watertower', turn: 0 }],
    // Adventureland Treehouse
    [128480616, { kind: 'greattree', turn: 0 }],
]);
