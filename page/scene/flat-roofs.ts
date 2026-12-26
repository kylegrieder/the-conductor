import type { ColorRepresentation } from 'three';
import { BufferGeometry, Float32BufferAttribute } from 'three';

import { ringCentre, triangles, ring } from './outline';
import type { Put } from './pieces';
import { band } from './shapes';

type Spot = readonly [x: number, z: number];

export interface Block {
    readonly outline: readonly Spot[];
    readonly from?: number;
    readonly high: number;
    readonly wall: ColorRepresentation;
    readonly roof: ColorRepresentation;
    // One of the window patterns in architecture.ts.
    readonly windows?: number;
    // The colour of a kerb round the roof.
    readonly rim?: ColorRepresentation;
}

const KERB = { up: 0.035, wide: 0.05 } as const;

function lid(outline: readonly Spot[], y: number): BufferGeometry {
    const corners = triangles(ring(outline.flat())).flatMap(([a, b, c]) =>
        [a, c, b].flatMap(({ x, y: z }) => [x, y, z]),
    );
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
    geometry.computeVertexNormals();
    return geometry;
}

const closed = (outline: readonly Spot[], y: number) =>
    [...outline, ...outline.slice(0, 1)].map(([x, z]) => [x, y, z]);

// A building with a flat roof inside a low kerb, on any outline.
export function addBlockHouse(put: Put, block: Block): void {
    const { outline, from = 0, high, wall, roof, windows = 0, rim } = block;
    const { x: cx, y: cz } = ringCentre(ring(outline.flat()));
    const inner = outline.map(([x, z]): Spot => {
        const share = KERB.wide / Math.max(Math.hypot(x - cx, z - cz), 0.1);
        return [x + (cx - x) * share, z + (cz - z) * share];
    });
    const top = high + (rim ? KERB.up : 0);
    put(band(closed(outline, from), closed(outline, top)), wall, [0, 0, 0], undefined, windows);
    put(lid(outline, high), roof, [0, 0, 0]);
    if (!rim) return;
    put(band(closed(outline, top), closed(inner, top)), rim, [0, 0, 0]);
    put(band(closed(inner, top), closed(inner, high)), rim, [0, 0, 0]);
}

export const flatOf = (outline: readonly Spot[]): readonly number[] => outline.flat();
