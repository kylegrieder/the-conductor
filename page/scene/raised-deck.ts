import { CylinderGeometry } from 'three';

import type { Put } from './pieces';
import { climb, type RaisedWay } from './raised-ways';
import { band } from './shapes';
import { addFence, mitred, raise, spaced, type Fence, type Line, type Point } from './timber';

type Spot = readonly [x: number, z: number];

// A raised way's middle line at the height of its deck, with a corner wherever its slope changes.
export function deckLine(way: RaisedWay): Line {
    const { line, ramp, indoors } = way;
    const legs = line.slice(1).map((to, i) => {
        const from = line[i] ?? to;
        return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
    });
    const total = legs.reduce((sum, { length }) => sum + length, 0);
    const breaks = indoors ? [ramp] : [ramp, total - ramp];
    let before = 0;
    return legs.flatMap(({ from, to, length }, i): Point[] => {
        const start = before;
        before += length;
        const inside = breaks
            .filter((at) => at > start + 0.005 && at < start + length - 0.005)
            .toSorted((a, b) => a - b);
        const stops = [...(i === 0 ? [start] : []), ...inside, start + length];
        return stops.map((along) => {
            const share = (along - start) / length;
            const [x, z] = [0, 1].map(
                (axis) => (from[axis] ?? 0) * (1 - share) + (to[axis] ?? 0) * share,
            );
            return [x ?? 0, climb(way, along, total), z ?? 0];
        });
    });
}

export interface DeckLook {
    readonly deck: string;
    readonly side: string;
    readonly thick?: number;
    readonly fence?: Fence;
    // Keeps a deck from flickering where it lies over another at the same height.
    readonly lift?: number;
    // Places where another walk joins, as circles that no rail crosses.
    readonly open?: readonly (readonly [x: number, z: number, radius: number])[];
}

// The unbroken stretches of a line outside some circles.
export function broken(line: Line, open: DeckLook['open'] = []): readonly Line[] {
    if (open.length === 0) return [line];
    const stretches: Point[][] = [[]];
    for (const at of spaced(line, 0.12)) {
        if (open.some(([x, z, radius]) => Math.hypot(at[0] - x, at[2] - z) < radius)) {
            stretches.push([]);
        } else stretches.at(-1)?.push(at);
    }
    return stretches.filter(({ length }) => length > 1).map(straightened);
}

// Drops the points that lie on a straight stretch, because each one costs a rail.
export function straightened(line: Line): Line {
    return line.filter((at, i) => {
        const [before, after] = [line[i - 1], line[i + 1]];
        if (!before || !after) return true;
        return [0, 1, 2].some((axis) => {
            const middle = ((before[axis] ?? 0) + (after[axis] ?? 0)) / 2;
            return Math.abs(middle - (at[axis] ?? 0)) > 0.0015;
        });
    });
}

export function addDeck(put: Put, way: RaisedWay, look: DeckLook): void {
    const { deck, side, thick = 0.035, fence, open, lift = 0 } = look;
    const middle = raise(deckLine(way), lift);
    const [left, right] = [mitred(middle, way.width / 2), mitred(middle, -way.width / 2)];
    const [lowLeft, lowRight] = [raise(left, -thick), raise(right, -thick)];
    put(band(left, right), deck, [0, 0, 0]);
    put(band(lowRight, lowLeft), side, [0, 0, 0]);
    put(band(lowLeft, left), side, [0, 0, 0]);
    put(band(right, lowRight), side, [0, 0, 0]);
    if (!fence) return;
    for (const edge of [left, right]) {
        broken(edge, open).forEach((stretch) => addFence(put, stretch, fence));
    }
}

// Points at one even spacing along a whole line, whatever its corners.
export function evenly(line: Line, gap: number): Line {
    let left = gap / 2;
    return line.slice(1).flatMap((to, i): Point[] => {
        const from = line[i] ?? to;
        const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
        const found: Point[] = [];
        for (; left <= length; left += gap) {
            const at = (axis: 0 | 1 | 2) => from[axis] + ((to[axis] - from[axis]) * left) / length;
            found.push([at(0), at(1), at(2)]);
        }
        left -= length;
        return found;
    });
}

// A flat strip that follows a line round its corners without a gap.
export function addStrip(put: Put, colour: string, line: Line, width: number): void {
    put(band(mitred(line, width / 2), mitred(line, -width / 2)), colour, [0, 0, 0]);
}

export interface Piles {
    readonly colour: string;
    readonly gap: number;
    readonly radius: number;
    // How far their heads stand above the deck, or below it.
    readonly above?: number;
    readonly cap?: string;
    readonly stands?: (x: number, z: number) => boolean;
}

// Round timber piles along both edges of a deck.
export function addPiles(put: Put, way: RaisedWay, piles: Piles): void {
    const { colour, gap, radius, above = -0.02, cap, stands = () => true } = piles;
    const middle = deckLine(way);
    for (const side of [1, -1]) {
        const edge = mitred(middle, side * (way.width / 2 + (above > 0 ? radius : -radius)));
        for (const [x, y, z] of spaced(edge, gap)) {
            const top = y + above;
            if (top < 0.05 || !stands(x, z)) continue;
            put(new CylinderGeometry(radius, radius, top, 5, 1, true), colour, [x, top / 2, z]);
            // Heads below the deck are out of sight
            if (above <= 0) continue;
            put(new CylinderGeometry(0, radius, radius * 0.7, 5, 1, true), cap ?? colour, [
                x,
                top + radius * 0.35,
                z,
            ]);
        }
    }
}

// Square posts in pairs across a deck, at the given shares of its whole length.
export function pairsAcross(way: RaisedWay, shares: readonly number[], out = 0): readonly Spot[] {
    const line = deckLine(way);
    const fine = spaced(line, 0.05);
    const pick = (points: Line, share: number) => points[Math.round(share * (points.length - 1))];
    const edges = [1, -1].map((side) => mitred(fine, side * (way.width / 2 + out)));
    return shares.flatMap((share) =>
        edges.flatMap((edge): Spot[] => {
            const at = pick(edge, share);
            return at ? [[at[0], at[2]]] : [];
        }),
    );
}
