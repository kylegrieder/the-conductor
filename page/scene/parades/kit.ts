import { BoxGeometry } from 'three';

import { GOLD, type Decor } from '../decor/kit';
import type { Put } from '../pieces';

// Both are built facing the way the parade goes, along +z, on the ground at the middle.
export type Float = (decor: Decor) => void;
export type Walker = (put: Put) => void;

interface Walk {
    readonly walk: readonly Walker[];
    readonly rows: number;
}
export type Unit = { readonly float: Float; readonly long: number } | Walk;

// A low stage on hidden wheels, which every float is built on.
export function base(
    put: Put,
    long: number,
    wide: number,
    high: number,
    colour: string,
    trim: string = GOLD,
): void {
    put(new BoxGeometry(wide, high, long), colour, [0, high / 2 + 0.012, 0]);
    put(new BoxGeometry(wide + 0.012, 0.014, long + 0.012), trim, [0, high + 0.012, 0]);
}
