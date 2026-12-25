import type { BuildingStyle, Flat, MesaKind, ResortMap } from '../page/map/types';

// Buildings with a look of their own, by OpenStreetMap way.
export const BUILDING_STYLES = new Map<number, BuildingStyle>([
    // Mickey's House
    [186539115, 'mickeys'],
    // Minnie's House
    [49884532, 'minnies'],
    // Goofy's House
    [188307537, 'goofys'],
    // "it's a small world"
    [499783300, 'smallworld'],
    // The Fantasyland Theatre's tent, and the two stars on it
    [133824348, 'tent'],
    [122504794, 'star'],
    [122504795, 'star'],
    // First Aid
    [77334979, 'cottage'],
    // The Jolly Holiday Bakery Café
    [631985983, 'cottage'],
    // Rancho del Zocalo
    [210671491, 'mission'],
    // Flo's V8 Café
    [337560481, 'flos'],
    // Ramone's House of Body Art
    [428705532, 'ramones'],
    // Luigi's
    [113656587, 'luigis'],
    // Space Mountain and the Magic Eye Theater
    [372931495, 'spaceport'],
    // Radiator Springs Curios
    [112392312, 'curios'],
    // The ride buildings of the Haunted Mansion, Pirates of the Caribbean and Indiana Jones
    [178254960, 'backstage'],
    [824031784, 'backstage'],
    [824031782, 'backstage'],
    // The Adventureland Bazaar
    [500610785, 'adobe'],
]);

// Main Street's blocks, whose shopfronts are drawn one by one in main-street.ts.
const BACKLOTS = [
    // City Hall, the Opera House, the Plaza Inn and the lockers
    249854260, 132551289, 29653788, 205033412,
    // The Emporium's block, and the block of the Magic Shop and the Cinema
    185026162, 377262675,
    // Carnation Café to Refreshment Corner
    1409846708, 1409846707, 1409846706, 185026174, 185026169,
    // Disney Clothiers to Main Street Photo Supply
    205033411,
];
// Fantasyland's ride buildings, whose village fronts are drawn in fantasyland.ts.
const RIDE_BUILDINGS = [186254388, 186254389, 186254765, 186254767, 1195943999, 375647636];
// New Orleans Square, whose house fronts are drawn in new-orleans.ts.
const HOUSES = [11281957];
// The River Belle Terrace, whose house fronts are drawn in adventureland.ts.
const RIVER_BELLE = [136453369];
[...BACKLOTS, ...RIDE_BUILDINGS, ...HOUSES, ...RIVER_BELLE].forEach((way) =>
    BUILDING_STYLES.set(way, 'backlot'),
);

// Pieces of something that is already drawn whole.
export const HIDDEN_WAYS: ReadonlySet<number> = new Set([
    // Rocks in front of the Treehouse's waterwheel
    361609159,
    // The Fantasyland Theatre, inside its own tent
    131936892,
    // The base of the "it's a small world" clock tower
    135699826, 285388485,
    // The canopy of the Silly Symphony Swings
    151678432,
    // The railroad station's platforms, drawn with the station
    193657779, 443327358,
    // Raised parts of City Hall, the Opera House and the Plaza Inn
    135567112, 135567113, 185572639, 135567304, 135567305, 135567307, 177629827, 177633124,
    134712812, 134712815, 134712826, 134712827, 134712828,
    // Parts of the Emporium's block
    184549145, 184549148, 185023406, 186352251, 1409846709, 1409846710, 1409846711, 1409846712,
    // Parts of the two eastern blocks
    185025988, 185025989, 185025990, 185025994, 185026553, 186352256, 311072157, 185026168,
    185026171,
    // Dumbo the Flying Elephant, and a cable over its courtyard
    150571060, 150571072, 150571075, 185022543,
    // Parts of Sleeping Beauty Castle
    132311785, 160998709, 331440221, 331430135, 331430139,
    // Fantasyland's village, the Red Rose Taverne, the Mad Hatter and the Royal Theatre
    186255743, 185405692, 185405694, 185405977, 313194168, 185405981, 185406096, 185406458,
    185406459, 185406461, 185406722, 185406733, 185409308, 185571541, 185571542, 185571545,
    185571548, 299167013, 289703841, 359403613,
    // Parts of the Jolly Holiday Bakery Café
    186257002, 616456231,
    // Tomorrowland's old PeopleMover track and its station, drawn in tomorrowland.ts
    371961449,
    // The Galactic Grill's roofs and stage, the monorail station, and the ramp to its dock
    203536035, 146334830, 146334834, 288608886, 191893874, 191893876, 191893878, 316758022,
    // The cover over the PeopleMover's track by Alien Pizza Planet
    168832911,
    // Inner parts of the building Space Mountain shares with the Magic Eye Theater
    122193481, 122744354, 122744355, 122744356, 122744357, 122744358, 122744359, 135566807,
    // Another outline and inner parts of Launch Bay, and of Autopia's station
    30658951, 168833461, 168833462, 168833465,
    // New Orleans Square's houses, Tiana's Palace and the front of Pirates of the Caribbean
    824253931, 824253932, 824253933, 824253934, 824253935, 824253936, 824253937, 824253938,
    824253939, 824392584, 825068277, 825068278, 825068279, 825068492, 824035410, 824041974,
    824047847, 199152058, 203427468, 108428278, 123303434, 123303436, 123303438, 123303440,
    123303443, 123303445, 123303454, 123303460, 123303466,
    // The Haunted Mansion's north wing and Madame Leota's carriage house
    1149822477, 1329126145,
    // New Orleans Square's railroad station and the radio house that burned down
    107804132, 260889908, 260889907,
    // Indiana Jones Adventure's temple, truck and powerhouse
    280444175, 280444176, 280444177, 280444179, 280444180, 177630323, 308678529,
    // The Jungle Cruise's boathouse and dock
    194261873, 264724213, 264724214, 187742221, 187742225, 136619540, 107804150, 136619538,
    // The Enchanted Tiki Room, the Tiki Juice Bar and the Tropical Hideaway
    653252856, 108039683, 204092261, 362819705, 660423598, 660423600,
]);

// Outlines cut back to what is drawn as a plain block, as x, z, x, z.
export const CUT_OUTLINES: ReadonlyMap<number, readonly Flat[]> = new Map([
    // The Haunted Mansion's ride building, without its passage under the railroad
    [
        178254960,
        [
            [
                -30.5, -25.1, -29.9, -25.4, -29.5, -26.1, -30.5, -27.5, -31.7, -29.2, -32.2, -30,
                -32.6, -29.8, -34.6, -30.7, -37.6, -28.8, -33.3, -22.3, -30.5, -24.2,
            ],
        ],
    ],
    // Indiana Jones Adventure's ride building, without the passage beneath its temple
    [
        824031782,
        [
            [
                -15.8, -20.8, -16.1, -21.5, -17.7, -18.1, -17.8, -16, -18.1, -15.7, -17.8, -15.5,
                -19.7, -12.4, -21.1, -12.4, -21.1, -12, -23.8, -12, -23.8, -11.3, -24.6, -11.3,
                -24.6, -11, -25.4, -11, -25.5, -11.6, -26.2, -11.6, -26.2, -11, -26.6, -11, -26.6,
                -4.8, -18, -4.8, -18, -11.1, -19.2, -11.1, -19.2, -12.1, -17.4, -15.1, -17.3, -17.9,
                -16.6, -19.4, -16.5, -19.3,
            ],
        ],
    ],
    // New Orleans Square's four blocks, set back behind their house fronts
    [
        11281957,
        [
            [
                -23.1, -23.3, -22.5, -22.7, -22.7, -21.9, -23.1, -21.7, -23.8, -21.75, -24.5, -22.6,
                -24.1, -22.8,
            ],
            [-24, -21.25, -23.1, -21.05, -23.1, -20.4, -23.5, -19.7, -23.6, -19.3, -24.45, -20.5],
            [
                -21.85, -23.7, -20.5, -23.65, -19.95, -23.1, -20.65, -22.2, -21.1, -22.25, -21.6,
                -21.4, -22.1, -21.55,
            ],
            [
                -18.55, -23.7, -18.2, -23.9, -17.5, -23.4, -17.9, -22.6, -20.2, -21.1, -20.6, -21.2,
                -21.2, -21, -22.3, -20.5, -22.5, -20.8, -21.7, -21.2, -21.1, -21.15, -19.95, -21.8,
                -20, -22.1,
            ],
        ],
    ],
]);

// Bridges with a height of their own, drawn in new-orleans.ts and adventureland.ts.
export const RAISED_BRIDGES: ReadonlySet<number> = new Set([798262057, 794585390]);

// The Skipper’s Walk and its neighbour, whose planks the map does not mention.
export const PLANK_BRIDGES: ReadonlySet<number> = new Set([662247065, 798260691]);

// Service alleys that the map shows as open to guests.
export const BACKSTAGE_WAYS: ReadonlySet<number> = new Set([310706962, 358814103, 384305678]);

// Bridges for cars at the edge of the resort, which are drawn as streets.
export const ROAD_BRIDGES: ReadonlySet<number> = new Set([
    799570230, 799572982, 799572983, 796236678,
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
        // The hill over the Finding Nemo Submarine Voyage
        [134991863, { kind: 'lagoon', height: 0.45 }],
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
