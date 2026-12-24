import type { BuildingStyle, MesaKind, ResortMap } from '../page/map/types';

// Buildings with a look of their own, by OpenStreetMap way.
export const BUILDING_STYLES: ReadonlyMap<number, BuildingStyle> = new Map([
    // Mickey's House
    [186539115, 'mickeys'],
    // Minnie's House
    [49884532, 'minnies'],
    // Goofy's House
    [188307537, 'goofys'],
    // "it's a small world"
    [499783300, 'smallworld'],
    // City Hall
    [249854260, 'brickhall'],
    // Rancho del Zocalo
    [210671491, 'mission'],
    // Flo's V8 Café
    [337560481, 'flos'],
    // Ramone's House of Body Art
    [428705532, 'ramones'],
    // Luigi's
    [113656587, 'luigis'],
    // Radiator Springs Curios
    [112392312, 'curios'],
]);

// Pieces of something that is already drawn whole.
export const HIDDEN_WAYS: ReadonlySet<number> = new Set([
    // The Fantasyland Theatre, inside its own tent
    131936892,
    // The base of the "it's a small world" clock tower
    135699826, 285388485,
    // The canopy of the Silly Symphony Swings
    151678432,
]);

// Hills and rockwork that are mapped as buildings. Heights are in map units.
export const MESA_WAYS: ReadonlyMap<number, { readonly kind: MesaKind; readonly height: number }> =
    new Map([
        // The Cadillac Range around Radiator Springs Racers
        [359510920, { kind: 'range', height: 2.8 }],
        [753161663, { kind: 'range', height: 2.8 }],
        // Radiator Cap
        [193659656, { kind: 'cap', height: 1.7 }],
        // The bluff of Tiana's Bayou Adventure
        [361504826, { kind: 'bluff', height: 1.7 }],
        // Castle Rock on Tom Sawyer Island
        [201225819, { kind: 'bluff', height: 0.9 }],
    ]);

// Scenery that nobody has mapped, placed by eye.
export const EXTRA_PROPS: ResortMap['props'] = [
    { kind: 'spire', x: -25.5, z: -61.5, turn: 0.4, base: 0 },
    { kind: 'spire', x: -18.2, z: -57.4, turn: 2.1, base: 0 },
    { kind: 'spire', x: -14.4, z: -63.4, turn: 4, base: 0 },
    { kind: 'spire', x: -32.6, z: -49.6, turn: 1.3, base: 0 },
    { kind: 'spire', x: -40.2, z: -49.4, turn: 5.2, base: 0 },
    { kind: 'rotunda', x: -22.8, z: 33.4, turn: 0, base: 0 },
];
