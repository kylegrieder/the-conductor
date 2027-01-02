import { Color, Shape, ShapeGeometry } from 'three';

import type { Put } from './pieces';

// The round green hills painted one over another on the wall, in front of its far ranges.
const HILLS: readonly (readonly [x: number, top: number, half: number, colour: string])[] = [
    [-5.1, 1.34, 0.95, '#7fae5a'],
    [-1.9, 1.4, 1.2, '#4f9a78'],
    [1.5, 1.42, 1.1, '#8db65a'],
    [4.6, 1.36, 1.25, '#3f8f7c'],
    [7.6, 1.38, 1.15, '#5fa088'],
    [10, 1.3, 0.72, '#3f86a0'],
    [-3.6, 1.16, 1.1, '#a9c25a'],
    [-0.2, 1.2, 1.05, '#5fa85a'],
    [3.1, 1.18, 1.1, '#a3bf52'],
    [6.1, 1.14, 1.2, '#57a070'],
    [9, 1.12, 1.1, '#4a9488'],
    [-5.3, 0.9, 0.82, '#4f9a5a'],
    [-2, 0.94, 1.05, '#86b350'],
    [1.3, 0.9, 1.15, '#3f8f62'],
    [4.7, 0.92, 1.1, '#7fb257'],
    [7.9, 0.88, 1.2, '#469a78'],
];
const PALE = new Color('#dfe3a0');

// Each hill has a slightly paler swathe over one shoulder, and a round bush at the other foot.
export function addMuralHills(put: Put, wall: number): void {
    HILLS.forEach(([x, top, half, colour], i) => {
        const z = wall + 0.112 + i * 0.006;
        const lean = i % 2 ? 1 : -1;
        const swathe = `#${new Color(colour).lerp(PALE, 0.28).getHexString()}`;
        const dome = (wide: number, high: number) =>
            new ShapeGeometry(
                new Shape().absellipse(0, 0, half * wide, top * high, 0, Math.PI, false, 0),
                10,
            );
        put(dome(1, 1), colour, [x, 0, z]);
        put(dome(0.66, 0.88), swathe, [x + half * 0.2 * lean, 0, z + 0.0013]);
        put(dome(0.5, 0.74), colour, [x + half * 0.26 * lean, 0, z + 0.0026]);
        put(dome(0.16, 0.68), '#2f7f78', [x - half * 0.55 * lean, 0, z + 0.0039]);
    });
}
