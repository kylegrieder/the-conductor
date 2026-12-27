import { Line3, ShapeUtils, Vector2, Vector3 } from 'three';

import type { Flat } from '../map/types';

export type Ring = readonly Vector2[];

export function points(flat: Flat): Vector2[] {
    return Array.from(
        { length: Math.floor(flat.length / 2) },
        (_, i) => new Vector2(flat[i * 2] ?? 0, flat[i * 2 + 1] ?? 0),
    );
}

// An outline drawn around a model, moved to where the model stands.
export function placed(
    { x, z, turn }: { readonly x: number; readonly z: number; readonly turn: number },
    corners: readonly (readonly [x: number, z: number])[],
): Flat {
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    return corners.flatMap(([across, out]) => [
        x + across * cos + out * sin,
        z - across * sin + out * cos,
    ]);
}

export function segments(flat: Flat): (readonly [from: Vector2, to: Vector2])[] {
    const line = points(flat);
    return line.flatMap((from, i) => {
        const to = line[i + 1];
        return to ? [[from, to] as const] : [];
    });
}

// Walls face outwards only when every outline runs the same way round.
export function ring(flat: Flat): Vector2[] {
    const corners = points(flat);
    return ShapeUtils.area(corners) < 0 ? corners.reverse() : corners;
}

// An outline moved outwards by a distance, with its long points cut back.
export function grown(flat: Flat, by: number): Flat {
    const corners = ring(flat).filter((at, i, all) => at.distanceTo(all.at(i - 1) ?? at) > 1e-6);
    const outwards = (from: Vector2, to: Vector2) =>
        new Vector2(to.y - from.y, from.x - to.x).normalize();
    return corners.flatMap((at, i) => {
        const before = outwards(corners.at(i - 1) ?? at, at);
        const after = outwards(at, corners[(i + 1) % corners.length] ?? at);
        const reach = by / Math.max(1 + before.dot(after), 0.3);
        const { x, y } = before.add(after).multiplyScalar(reach).add(at);
        return [x, y];
    });
}

export const ringArea = (corners: Ring): number => Math.abs(ShapeUtils.area([...corners]));

export function ringCentre(corners: Ring): Vector2 {
    const sum = corners.reduce((total, corner) => total.add(corner), new Vector2());
    return sum.divideScalar(Math.max(corners.length, 1));
}

export function triangles(
    corners: Ring,
    holes: readonly Ring[] = [],
): (readonly [a: Vector2, b: Vector2, c: Vector2])[] {
    const inner = holes.map((hole) => [...hole]);
    const all = [corners, ...holes].flat();
    return ShapeUtils.triangulateShape([...corners], inner).flatMap(([i = 0, j = 0, k = 0]) => {
        const [a, b, c] = [all[i], all[j], all[k]];
        return a && b && c ? [[a, b, c] as const] : [];
    });
}

export function contains(corners: Ring, x: number, z: number): boolean {
    let inside = false;
    let b = corners.at(-1);
    for (const a of corners) {
        if (b && a.y > z !== b.y > z && x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y) + a.x)
            inside = !inside;
        b = a;
    }
    return inside;
}

export function extent(corners: Ring) {
    const xs = corners.map(({ x }) => x);
    const zs = corners.map(({ y }) => y);
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

export function edgeDistance(corners: Ring, x: number, z: number): number {
    const point = new Vector3(x, z, 0);
    const nearest = new Vector3();
    const gaps = corners.map((from, i) => {
        const to = corners[(i + 1) % corners.length] ?? from;
        const edge = new Line3(new Vector3(from.x, from.y, 0), new Vector3(to.x, to.y, 0));
        return edge.closestPointToPoint(point, true, nearest).distanceTo(point);
    });
    return Math.min(...gaps);
}

export function circle(x: number, z: number, radius: number): Flat {
    return Array.from({ length: 12 }, (_, i) => (i / 6) * Math.PI).flatMap((angle) => [
        x + Math.cos(angle) * radius,
        z + Math.sin(angle) * radius,
    ]);
}
