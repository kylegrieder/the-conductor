export type Flat = readonly number[];

export type Landmark = 'matterhorn' | 'space' | 'butte' | 'grizzly' | 'guardians' | 'castle';
export type BuildingStyle = 'timber' | 'canopy' | 'plain' | 'stone';
export type PropKind =
    | 'falcon'
    | 'xwing'
    | 'tie'
    | 'quinjet'
    | 'plane'
    | 'rocket'
    | 'boat'
    | 'observatron'
    | 'watertower'
    | 'greattree';
export type GreenKind = 'grass' | 'wood' | 'scrub' | 'sand';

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
    readonly paths: readonly Flat[];
    readonly plazas: readonly Flat[];
    readonly roads: readonly Flat[];
    readonly parking: readonly Flat[];
    readonly green: readonly { readonly kind: GreenKind; readonly outline: Flat }[];
    readonly rocks: readonly Flat[];
    readonly trees: Flat;
    readonly railroad: Flat;
    readonly monorail: readonly Flat[];
    readonly coasters: readonly Flat[];
    readonly landmarks: Readonly<
        Record<Landmark, readonly [x: number, z: number, halfWidth: number, halfDepth: number]>
    >;
    readonly rides: readonly { readonly id: string; readonly x: number; readonly z: number }[];
}
