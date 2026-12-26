export type Flat = readonly number[];

export type Landmark = 'matterhorn' | 'space' | 'butte' | 'grizzly' | 'guardians' | 'castle';
export type BuildingStyle =
    | 'timber'
    | 'canopy'
    | 'tent'
    | 'star'
    | 'plain'
    | 'stone'
    | 'offices'
    | 'mickeys'
    | 'minnies'
    | 'goofys'
    | 'smallworld'
    | 'flos'
    | 'ramones'
    | 'luigis'
    | 'curios'
    | 'mission'
    | 'backlot'
    | 'cottage'
    | 'spaceport'
    | 'backstage'
    | 'adobe';
export type MesaKind = 'range' | 'cap' | 'lagoon' | 'thunder' | 'bayou' | 'castlerock';
export interface Mesa {
    readonly kind: MesaKind;
    readonly height: number;
    readonly outline: Flat;
}
export const PROP_KINDS = [
    'falcon',
    'xwing',
    'tie',
    'quinjet',
    'plane',
    'rocket',
    'boat',
    'observatron',
    'watertower',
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
    'spire',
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
export type StreetKind = 'freeway' | 'avenue' | 'street';
export interface Street {
    readonly kind: StreetKind;
    // Lanes in both directions together, unless the street runs one way along its line.
    readonly lanes: number;
    readonly oneWay: boolean;
    readonly line: Flat;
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
    readonly rocks: readonly Flat[];
    readonly mesas: readonly Mesa[];
    readonly trees: Flat;
    readonly railroad: Flat;
    readonly monorail: readonly Flat[];
    // The disused elevated track in Tomorrowland.
    readonly peoplemover: readonly Flat[];
    readonly coasters: readonly Flat[];
    readonly landmarks: Readonly<
        Record<Landmark, readonly [x: number, z: number, halfWidth: number, halfDepth: number]>
    >;
    readonly rides: readonly { readonly id: string; readonly x: number; readonly z: number }[];
}
