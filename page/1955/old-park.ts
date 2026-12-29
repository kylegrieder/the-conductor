import type { Flat } from '../map/types';

export type OldWaterKind = 'river' | 'jungle' | 'moat' | 'canal' | 'lagoon' | 'pond';
export type OldWayKind = 'paved' | 'rose' | 'dirt' | 'drive';
export type OldAreaKind =
    'paved' | 'rose' | 'dirt' | 'lawn' | 'scrub' | 'jungle' | 'asphalt' | 'gravel' | 'soil';

export interface OldWater {
    readonly kind: OldWaterKind;
    readonly outline: Flat;
    readonly holes: readonly Flat[];
}

// Whether guests walk here, on tan paving or on the red concrete of the grander places.
export const isWalked = (kind: OldWayKind | OldAreaKind): boolean =>
    kind === 'paved' || kind === 'rose';

// Disneyland on the last day of 1955, in units of 10 m with x east and z south.
export interface OldPark {
    readonly version: 1;
    // Closed loops, without their first point repeated at the end.
    readonly railroad: Flat;
    readonly casey: Flat;
    readonly autopia: Flat;
    readonly water: readonly OldWater[];
    readonly ways: readonly {
        readonly kind: OldWayKind;
        readonly width: number;
        readonly line: Flat;
    }[];
    readonly areas: readonly { readonly kind: OldAreaKind; readonly outline: Flat }[];
    readonly halls: Readonly<Record<'fantasy' | 'tomorrow' | 'frontier', readonly Flat[]>>;
    readonly lots: readonly Flat[];
    // Graded for more cars, but not yet paved in any photograph of that year.
    readonly earthLots: readonly Flat[];
    readonly hotel: readonly Flat[];
    readonly spots: Readonly<Record<string, readonly [x: number, z: number]>>;
}
