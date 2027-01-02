export type Flat = readonly number[];

export type Landmark = 'matterhorn' | 'space' | 'butte' | 'grizzly' | 'castle';
export type BuildingStyle =
    | 'timber'
    | 'canopy'
    | 'tent'
    | 'star'
    | 'plain'
    | 'stone'
    | 'offices'
    | 'motel'
    | 'flats'
    | 'smallworld'
    | 'mission'
    | 'backlot'
    | 'cottage'
    | 'gatehouse'
    | 'turnstiles'
    | 'spaceport'
    | 'courtyard'
    | 'backstage'
    | 'sagehall'
    | 'whitehall'
    | 'showhall'
    | 'greenhall'
    | 'tealhall'
    | 'toonstage'
    | 'adobe'
    | 'seaside'
    | 'gardenhall'
    | 'clapboard'
    | 'shed'
    // Drawn by hand elsewhere, and only kept on the map as something solid.
    | 'drawn';
export type MesaKind = 'lagoon' | 'thunder' | 'bayou' | 'castlerock';
export interface Mesa {
    readonly kind: MesaKind;
    readonly height: number;
    readonly outline: Flat;
}
export const PROP_KINDS = [
    'falcon',
    'xwing',
    'orangexwing',
    'echelon',
    'plane',
    'rocket',
    'boat',
    'observatron',
    'greattree',
    'cone',
    'tirestack',
    'quonset',
    'geodesic',
    'courthouse',
    'carthay',
    'rotunda',
    'zephyr',
    'swings',
    'station',
    'mansion',
    'carrousel',
    'smallworld',
    'astro',
    'launchbay',
    'autopia',
    'trainstop',
] as const;
export type PropKind = (typeof PROP_KINDS)[number];
export type GreenKind = 'grass' | 'wood' | 'scrub' | 'sand';

// A timber bridge is drawn one by one, so the map only says where it can be walked on.
export type BridgeKind = 'wood' | 'stone' | 'timber';
// A wall or fence hides what is behind it, a rail only keeps guests back, and a low wall holds soil.
export type FenceKind = 'wall' | 'high' | 'fence' | 'hedge' | 'rail' | 'low';
export type StreetKind = 'freeway' | 'avenue' | 'street';
export interface Street {
    readonly kind: StreetKind;
    // Lanes in both directions together, unless the street runs one way along its line.
    readonly lanes: number;
    readonly oneWay: boolean;
    readonly line: Flat;
}

// What lies round the resort, kept apart so that it never changes how the parks are drawn.
export interface Surroundings {
    readonly buildings: ResortMap['buildings'];
    // The north-west and south-east corners of each house in turn.
    readonly houses: Flat;
    readonly roads: readonly Flat[];
    readonly paths: readonly Flat[];
    readonly plazas: readonly Flat[];
    readonly parking: readonly Flat[];
    readonly green: ResortMap['green'];
    readonly pools: readonly Flat[];
    readonly crossings: readonly Flat[];
    readonly signals: Flat;
    readonly trees: Flat;
    // The parking trams' closed loop, in the way they run.
    readonly tramway: Flat;
}

// Whose land a place is on, which says when its lamps go down.
export interface Grounds {
    // What closes for the night: the parks, the shops, the hotels, and the plazas between them.
    readonly closing: readonly Flat[];
    // What stays lit inside those: backstage buildings that are worked in all night,
    readonly workshops: readonly Flat[];
    // and the roads to them and the walk to the parking lots.
    readonly litWays: readonly Flat[];
}

// Every length is in units of 10 m, with x east and z south, and outlines are x, z, x, z.
export interface ResortMap {
    readonly version: 1;
    readonly buildings: readonly {
        readonly height: number;
        readonly outline: Flat;
        readonly holes?: readonly Flat[];
        readonly style?: BuildingStyle;
    }[];
    readonly props: readonly {
        readonly kind: PropKind;
        readonly x: number;
        readonly z: number;
        readonly turn: number;
        readonly base: number;
    }[];
    readonly water: readonly { readonly outline: Flat; readonly holes: readonly Flat[] }[];
    readonly bridges: readonly { readonly kind: BridgeKind; readonly outline: Flat }[];
    readonly paths: readonly Flat[];
    readonly plazas: readonly Flat[];
    readonly roads: readonly Flat[];
    readonly streets: readonly Street[];
    readonly parking: readonly Flat[];
    readonly green: readonly { readonly kind: GreenKind; readonly outline: Flat }[];
    readonly fences: readonly { readonly kind: FenceKind; readonly line: Flat }[];
    // Paving and planting that show in the aerial photograph and that nothing else here covers.
    readonly ground: { readonly paved: readonly Flat[]; readonly planted: readonly Flat[] };
    readonly rocks: readonly Flat[];
    // Where nothing stands of what the models of today would put there, on a map of another year.
    readonly cleared?: readonly Flat[];
    // What the models of a past year stand on, which guests walk round.
    readonly added?: readonly Flat[];
    readonly mesas: readonly Mesa[];
    readonly trees: Flat;
    // Trees that nobody has mapped, but that stand in the survey from the air.
    readonly surveyedTrees: Flat;
    readonly railroad: Flat;
    readonly monorail: readonly Flat[];
    // The disused elevated track in Tomorrowland.
    readonly peoplemover: readonly Flat[];
    readonly coasters: readonly Flat[];
    readonly landmarks: Readonly<
        Record<Landmark, readonly [x: number, z: number, halfWidth: number, halfDepth: number]>
    >;
    readonly rides: readonly { readonly id: string; readonly x: number; readonly z: number }[];
    readonly surroundings: Surroundings;
    readonly grounds: Grounds;
}
