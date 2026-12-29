import { Color, type Mesh } from 'three';

import type { Put } from '../scene/pieces';

type Swaps = Readonly<Record<string, string>>;

// Draws a model of today in the colours that it had then.
export const recoloured =
    (put: Put, swaps: Swaps): Put =>
    (geometry, colour, ...rest) =>
        put(geometry, typeof colour === 'string' ? (swaps[colour] ?? colour) : colour, ...rest);

const NEAR = 0.012;

// The same for a model that arrives already built, whose colours are only on its corners.
export function repaint(mesh: Mesh, swaps: Swaps): Mesh {
    const colours = mesh.geometry.getAttribute('color');
    const pairs = Object.entries(swaps).map(
        ([from, to]) => [new Color(from), new Color(to)] as const,
    );
    for (let i = 0; i < colours.count; i++) {
        const [r, g, b] = [colours.getX(i), colours.getY(i), colours.getZ(i)];
        const found = pairs.find(
            ([from]) => Math.abs(from.r - r) + Math.abs(from.g - g) + Math.abs(from.b - b) < NEAR,
        );
        if (found) colours.setXYZ(i, found[1].r, found[1].g, found[1].b);
    }
    return mesh;
}
