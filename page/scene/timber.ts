import { BoxGeometry, BufferAttribute, Vector3, type Object3D } from 'three';

import type { Flat } from '../map/types';
import type { Put } from './pieces';

export type Point = readonly [x: number, y: number, z: number];
export type Line = readonly Point[];

const THIN = 0.06;
const SIDES = 4;

// The four long sides of a thin timber, because nobody can see its ends from the air.
function stick(width: number, height: number, length: number): BoxGeometry {
    const box = new BoxGeometry(width, height, length);
    if (Math.max(width, height) > THIN || !box.index) return box;
    for (const [name, { array, itemSize }] of Object.entries(box.attributes)) {
        const kept = array.slice(0, SIDES * 4 * itemSize);
        box.setAttribute(name, new BufferAttribute(kept, itemSize));
    }
    return box.setIndex([...box.index.array].slice(0, SIDES * 6));
}

const post = (thick: number, tall: number) => stick(thick, thick, tall).rotateX(Math.PI / 2);

// A square timber from one point to another, with its top face up.
export function addTimber(
    put: Put,
    colour: string,
    from: Point,
    to: Point,
    width: number,
    height = width,
    windows?: number,
): void {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const { x, y, z } = a.clone().lerp(b, 0.5);
    const turn = (piece: Object3D) => piece.lookAt(b);
    put(stick(width, height, a.distanceTo(b)), colour, [x, y, z], turn, windows);
}

// The line that runs a little to one side of another on the level.
export function beside(line: Line, offset: number): Line {
    return line.map(([x, y, z], i) => {
        const [before, after] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
        if (!before || !after) return [x, y, z];
        const [dx, dz] = [after[0] - before[0], after[2] - before[2]];
        const length = Math.hypot(dx, dz) || 1;
        return [x + (dz / length) * offset, y, z - (dx / length) * offset];
    });
}

// Like `beside`, but keeping its full distance from both sides of a sharp corner.
export function mitred(line: Line, offset: number): Line {
    return line.map(([x, y, z], i) => {
        const side = (from: Point | undefined, to: Point | undefined): [number, number] | null => {
            if (!from || !to) return null;
            const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
            const length = Math.hypot(dx, dz);
            return length ? [dz / length, -dx / length] : null;
        };
        const here: Point = [x, y, z];
        const before = side(line[i - 1], here) ?? side(here, line[i + 1]);
        const after = side(here, line[i + 1]) ?? before;
        if (!before || !after) return here;
        const [sx, sz] = [before[0] + after[0], before[1] + after[1]];
        const share = (2 * offset) / Math.max(sx * sx + sz * sz, 1);
        return [x + sx * share, y, z + sz * share];
    });
}

export const raise = (line: Line, up: number): Line => line.map(([x, y, z]) => [x, y + up, z]);

// Points at an even spacing along a line, with both its ends.
export function spaced(line: Line, gap: number): Line {
    return line.flatMap((to, i): Point[] => {
        const from = line[i - 1];
        if (!from) return [to];
        const [a, b] = [new Vector3(...from), new Vector3(...to)];
        const count = Math.max(1, Math.round(a.distanceTo(b) / gap));
        return Array.from({ length: count }, (_, j) => {
            const { x, y, z } = a.clone().lerp(b, (j + 1) / count);
            return [x, y, z];
        });
    });
}

export function alongLine(line: Line, draw: (from: Point, to: Point) => void): void {
    line.forEach((to, i) => {
        const from = line[i - 1];
        if (from) draw(from, to);
    });
}

export function addPlanks(put: Put, colour: string, line: Line, width: number, thick = 0.03): void {
    alongLine(line, (from, to) => {
        addTimber(
            put,
            colour,
            [from[0], from[1] - thick / 2, from[2]],
            [to[0], to[1] - thick / 2, to[2]],
            width,
            thick,
        );
    });
}

export interface Fence {
    readonly colour: string;
    readonly height?: number;
    readonly bars?: number;
    readonly gap?: number;
    readonly thick?: number;
    // Slanting timbers between the posts.
    readonly braced?: true;
}

// Posts with bars between them, standing on a line.
export function addFence(put: Put, line: Line, fence: Fence): void {
    const { colour, height = 0.13, bars = 2, gap = 0.3, thick = 0.014, braced } = fence;
    const posts = spaced(line, gap);
    for (const [x, y, z] of posts) {
        put(post(thick * 1.5, height), colour, [x, y + height / 2, z]);
    }
    for (let i = 1; i <= bars; i++) {
        alongLine(raise(line, (height * i) / bars - thick / 2), (from, to) =>
            addTimber(put, colour, from, to, thick),
        );
    }
    if (!braced) return;
    alongLine(posts, ([ax, ay, az], [bx, by, bz]) => {
        addTimber(put, colour, [ax, ay, az], [bx, by + height, bz], thick * 0.8);
        addTimber(put, colour, [ax, ay + height, az], [bx, by, bz], thick * 0.8);
    });
}

export interface Bents {
    readonly colour: string;
    readonly width: number;
    readonly gap?: number;
    readonly thick?: number;
    readonly foot?: number;
    // Whether a bent may stand here, for ways that pass between them.
    readonly stands?: (x: number, z: number) => boolean;
}

// Pairs of legs under a line, each pair tied across with slanting timbers.
export function addBents(put: Put, line: Line, bents: Bents): void {
    const { colour, width, gap = 0.36, thick = 0.028, foot = 0, stands = () => true } = bents;
    const middle = spaced(line, gap);
    const [left, right] = [beside(middle, width / 2), beside(middle, -width / 2)];
    middle.forEach(([x, y, z], i) => {
        const [a, b] = [left[i], right[i]];
        if (!a || !b || y - foot < 0.08 || !stands(x, z)) return;
        for (const [px, , pz] of [a, b]) {
            put(post(thick, y - foot), colour, [px, (y + foot) / 2, pz]);
        }
        addTimber(put, colour, [a[0], y - thick, a[2]], [b[0], y - thick, b[2]], thick);
        if (y - foot < 0.24) return;
        addTimber(put, colour, [a[0], foot + 0.03, a[2]], [b[0], y - 0.05, b[2]], thick * 0.6);
        addTimber(put, colour, [b[0], foot + 0.03, b[2]], [a[0], y - 0.05, a[2]], thick * 0.6);
    });
}

// The ground under something long, this far to either side of its middle.
export const strip = (line: Line, half: number): Flat =>
    [...beside(line, half), ...beside(line, -half).toReversed()].flatMap(([x, , z]) => [x, z]);
