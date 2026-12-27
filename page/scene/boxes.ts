import { BoxGeometry, CylinderGeometry, Vector3, type ColorRepresentation } from 'three';

import type { Put, Rooms } from './pieces';
import type { Line } from './timber';

export type Span = readonly [from: number, to: number];

// A box by where its sides lie, which reads more easily than by its middle and size.
export function addBox(
    put: Put,
    colour: ColorRepresentation,
    [west, east]: Span,
    [low, high]: Span,
    [back, front]: Span,
    windows?: number | Rooms,
): void {
    put(
        new BoxGeometry(east - west, high - low, front - back),
        colour,
        [(west + east) / 2, (low + high) / 2, (back + front) / 2],
        undefined,
        windows,
    );
}

// A round pipe along a line, each length running a little past its bend to close it.
export function addPipe(put: Put, colour: string, line: Line, radius: number, sides = 6): void {
    line.slice(1).forEach((to, i) => {
        const from = line[i];
        if (!from) return;
        const [a, b] = [new Vector3(...from), new Vector3(...to)];
        const { x, y, z } = a.clone().lerp(b, 0.5);
        const long = a.distanceTo(b) + radius * 0.8;
        const pipe = new CylinderGeometry(radius, radius, long, sides).rotateX(Math.PI / 2);
        put(pipe, colour, [x, y, z], (piece) => piece.lookAt(b));
    });
}

export const rectangle = (
    [west, east]: Span,
    [north, south]: Span,
): readonly (readonly [number, number])[] => [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
];
