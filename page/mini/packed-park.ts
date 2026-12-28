import { KINDS, type Kind } from './kinds';

// One block for every 10 m square, in rows from west to east, starting in the north.
export interface MiniPark {
    readonly columns: number;
    readonly rows: number;
    readonly kinds: readonly Kind[];
    // In steps of 3 m, so that each fits in one character.
    readonly heights: readonly number[];
    // Points x, z, x, z, counted in blocks from the north-west corner.
    readonly railroad: readonly number[];
    readonly monorail: readonly number[];
    readonly coaster: readonly number[];
    readonly wheel: readonly number[];
}

export type PackedPark = Omit<MiniPark, 'kinds' | 'heights'> & {
    readonly kinds: string;
    readonly heights: string;
};

const DIGITS = 36;
const pack = (values: readonly number[]): string =>
    values.map((value) => Math.min(value, DIGITS - 1).toString(DIGITS)).join('');
const unpack = (text: string): readonly number[] =>
    [...text].map((digit) => Number.parseInt(digit, DIGITS));

export const packPark = (park: MiniPark): PackedPark => ({
    ...park,
    kinds: pack(park.kinds.map((kind) => KINDS.indexOf(kind))),
    heights: pack(park.heights),
});

export const unpackPark = (packed: PackedPark): MiniPark => ({
    ...packed,
    kinds: unpack(packed.kinds).map((index) => KINDS[index] ?? 'nothing'),
    heights: unpack(packed.heights),
});
