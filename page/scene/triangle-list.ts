import { BufferGeometry, Float32BufferAttribute, type Color } from 'three';

import type { Vec3 } from './astronomy';
import { shareCorners } from './share-corners';
import { slimGeometry } from './slim-geometry';

export interface Mesh3 {
    readonly positions: Float32Array;
    readonly colours: Float32Array;
    readonly walls: Float32Array;
}
// How far along its wall a corner sits, which pattern the wall has, and a seed for which are lit.
export type WallPoint = readonly [along: number, pattern: number, seed: number];
type Three<T> = readonly [T, T, T];

const PLAIN: WallPoint = [0, 0, 0];

export function createTriangleList() {
    const positions: number[] = [];
    const colours: number[] = [];
    const walls: number[] = [];
    return {
        add(corners: Three<Vec3>, colour: Color, wall: Three<WallPoint> = [PLAIN, PLAIN, PLAIN]) {
            corners.forEach((corner) => positions.push(...corner));
            corners.forEach(() => colours.push(colour.r, colour.g, colour.b));
            wall.forEach((point) => walls.push(...point));
        },
        build: (): Mesh3 => ({
            positions: new Float32Array(positions),
            colours: new Float32Array(colours),
            walls: new Float32Array(walls),
        }),
    };
}
export type TriangleList = ReturnType<typeof createTriangleList>;

export function toGeometry({ positions, colours, walls }: Mesh3): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    geometry.setAttribute('wall', new Float32BufferAttribute(walls, 3));
    geometry.computeVertexNormals();
    return slimGeometry(shareCorners(geometry));
}
