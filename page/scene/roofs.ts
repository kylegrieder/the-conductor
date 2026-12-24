import { Color, Vector2 } from 'three';

import type { Roof } from './architecture';
import { ringArea, ringCentre, triangles, type Ring } from './outline';
import { between, type Random } from './random';
import type { TriangleList } from './triangle-list';

export interface Slope {
    readonly from: number;
    readonly rise: number;
    readonly inset: number;
    readonly roughness?: number;
}

export function shade(random: Random, colour: string, spread = 0.07): Color {
    return new Color(colour).multiplyScalar(1 + between(random, -spread, spread));
}

function hasInnerCorner(corners: Ring): boolean {
    return corners.some((a, i) => {
        const b = corners[(i + 1) % corners.length] ?? a;
        const c = corners[(i + 2) % corners.length] ?? a;
        return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) < -0.04;
    });
}

export const hasSlopedRoof = (corners: Ring): boolean =>
    !hasInnerCorner(corners) && ringArea(corners) < 9;

// Joins an outline to a smaller copy of itself higher up, and returns that copy.
export function addSlope(
    list: TriangleList,
    corners: Ring,
    slope: Slope,
    colour: Color,
    random: Random,
): Vector2[] {
    const { from, rise, inset, roughness = 0 } = slope;
    const centre = ringCentre(corners);
    const rough = () => between(random, -roughness, roughness);
    const top = corners.map((corner) => ({
        at: centre.clone().lerp(corner, inset).add(new Vector2(rough(), rough())),
        height: from + rise * (1 + rough() * 2),
    }));
    corners.forEach((a, i) => {
        const next = (i + 1) % corners.length;
        const [b, topA, topB] = [corners[next], top[i], top[next]];
        if (!b || !topA || !topB) return;
        const low = [a.x, from, a.y] as const;
        const highA = [topA.at.x, topA.height, topA.at.y] as const;
        const highB = [topB.at.x, topB.height, topB.at.y] as const;
        list.add([low, [b.x, from, b.y], highB], colour);
        list.add([low, highB, highA], colour);
    });
    return top.map(({ at }) => at);
}

export function addLid(
    list: TriangleList,
    corners: Ring,
    height: number,
    colour: Color,
    holes: readonly Ring[] = [],
): void {
    for (const [a, b, c] of triangles(corners, holes)) {
        list.add(
            [
                [a.x, height, a.y],
                [b.x, height, b.y],
                [c.x, height, c.y],
            ],
            colour,
        );
    }
}

interface RoofPlan {
    readonly roof: Roof;
    readonly pitch: number;
    readonly from: number;
    readonly colour: Color;
    readonly wall: Color;
}

function addGable(list: TriangleList, corners: Ring, plan: RoofPlan): boolean {
    const [a, b, c, d] = corners;
    if (corners.length !== 4 || !a || !b || !c || !d) return false;
    if (a.distanceTo(b) < b.distanceTo(c)) return addGable(list, [b, c, d, a], plan);
    const { from, pitch, colour, wall } = plan;
    const rise = from + b.distanceTo(c) * 0.32 * pitch;
    const at = ({ x, y }: Vector2, height = from) => [x, height, y] as const;
    const [near, far] = [at(b.clone().lerp(c, 0.5), rise), at(d.clone().lerp(a, 0.5), rise)];
    list.add([at(a), at(b), near], colour);
    list.add([at(a), near, far], colour);
    list.add([at(c), at(d), far], colour);
    list.add([at(c), far, near], colour);
    list.add([at(b), at(c), near], wall);
    list.add([at(d), at(a), far], wall);
    return true;
}

function addDome(list: TriangleList, corners: Ring, plan: RoofPlan, random: Random): void {
    const height = Math.sqrt(ringArea(corners)) * 0.42;
    const rings = 4;
    let [edge, from]: [Ring, number] = [corners, plan.from];
    for (let i = 1; i <= rings; i++) {
        const [before, after] = [i - 1, i].map((step) => ((step / rings) * Math.PI) / 2.15);
        const inset = Math.cos(after ?? 0) / Math.cos(before ?? 0);
        const rise = height * (Math.sin(after ?? 0) - Math.sin(before ?? 0));
        edge = addSlope(list, edge, { from, rise, inset }, plan.colour, random);
        from += rise;
    }
    addLid(list, edge, from, plan.colour);
}

export function addRoof(list: TriangleList, corners: Ring, plan: RoofPlan, random: Random): void {
    const { roof, pitch, from, colour } = plan;
    if (roof === 'gable' && addGable(list, corners, plan)) return;
    if (roof === 'dome') return addDome(list, corners, plan, random);
    const size = ringArea(corners);
    const rise = Math.min(0.62, 0.18 + Math.sqrt(size) * 0.17) * pitch;
    if (roof === 'pagoda') {
        const wide = corners.map((corner) => ringCentre(corners).lerp(corner, 1.14));
        const eaves = addSlope(list, wide, { from, rise: rise * 0.4, inset: 0.68 }, colour, random);
        const peak = { from: from + rise * 0.4, rise: rise * 1.1, inset: 0.2 };
        return addLid(list, addSlope(list, eaves, peak, colour, random), from + rise * 1.5, colour);
    }
    const inset = pitch > 1.4 ? 0.12 : corners.length < 5 && size < 1.5 ? 0.05 : 0.38;
    const top = addSlope(list, corners, { from, rise, inset }, colour, random);
    addLid(list, top, from + rise, colour);
}
