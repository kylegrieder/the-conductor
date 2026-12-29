import {
    BufferGeometry,
    CatmullRomCurve3,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Float32BufferAttribute,
    Shape,
    ShapeGeometry,
    Vector2,
    Vector3,
} from 'three';

import type { Flat } from '../map/types';
import { points, ring } from '../scene/outline';
import type { Put } from '../scene/pieces';

const shapeOf = (outline: Flat) => new Shape(points(outline).map(({ x, y }) => new Vector2(x, -y)));

// A building with upright walls and a flat roof, standing where its outline is on the map.
export const slab = (outline: Flat, height: number): BufferGeometry =>
    new ExtrudeGeometry(shapeOf(outline), { depth: height, bevelEnabled: false }).rotateX(
        -Math.PI / 2,
    );

export const patch = (outline: Flat): BufferGeometry =>
    new ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2);

export interface Side {
    readonly x: number;
    readonly z: number;
    readonly length: number;
    // How far to turn a model whose front is towards positive z, so that it looks outwards.
    readonly turn: number;
}

// The sides of an outline, each with its middle and the way that it faces.
export function sidesOf(outline: Flat): readonly Side[] {
    const corners = ring(outline);
    return corners.map((from, i) => {
        const to = corners[(i + 1) % corners.length] ?? from;
        const { x, y } = from.clone().add(to).multiplyScalar(0.5);
        const turn = Math.atan2(to.y - from.y, from.x - to.x);
        return { x, z: y, length: from.distanceTo(to), turn };
    });
}

// Whether something stands in front of a side rather than behind it.
export const looksAt = ({ x, z, turn }: Side, [px, pz]: readonly [number, number]): boolean =>
    (px - x) * Math.sin(turn) + (pz - z) * Math.cos(turn) > 0.35 * Math.hypot(px - x, pz - z);

export const loopOf = (line: Flat, height = 0): CatmullRomCurve3 =>
    new CatmullRomCurve3(
        points(line).map(({ x, y }) => new Vector3(x, height, y)),
        true,
        'centripetal',
    );

type Corner = readonly [across: number, up: number];

// Draws a cross-section along a line, where `grow` can flatten it in places.
export function loft(
    line: readonly Vector3[],
    section: readonly Corner[],
    grow: (at: Vector3) => number = () => 1,
): BufferGeometry {
    const rings = line.map((at, i) => {
        const ahead = (line[i + 1] ?? at).clone().sub(line[i - 1] ?? at);
        const long = Math.hypot(ahead.x, ahead.z) || 1;
        const size = grow(at);
        return section.map(([across, up]) => [
            at.x + (ahead.z / long) * across,
            at.y + up * size,
            at.z - (ahead.x / long) * across,
        ]);
    });
    const corners = rings.slice(1).flatMap((next, i) =>
        next.slice(1).flatMap((d, j) => {
            const [a, b, c] = [rings[i]?.[j], rings[i]?.[j + 1], next[j]];
            return a && b && c ? [a, d, b, a, c, d] : [];
        }),
    );
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}

// A roof or tent in stripes, all in one shape for each colour.
export function addStripedCone(
    put: Put,
    colours: readonly string[],
    [radius, low, height, top = 0.01]: readonly [number, number, number, number?],
    [x, z]: readonly [number, number] = [0, 0],
    stripes = 16,
): void {
    const step = (Math.PI * 2) / stripes;
    for (let i = 0; i < stripes; i++) {
        const slice = new CylinderGeometry(top, radius, height, 1, 1, true, i * step, step);
        put(slice, colours[i % colours.length] ?? '#ffffff', [x, low + height / 2, z]);
    }
}

export function addPennant(put: Put, colour: string, x: number, y: number, z: number): void {
    put(new CylinderGeometry(0.008, 0.01, 0.34, 4), '#d8cfae', [x, y + 0.17, z]);
    const flag = new ConeGeometry(0.05, 0.2, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.12);
    put(flag, colour, [x + 0.1, y + 0.29, z]);
}
