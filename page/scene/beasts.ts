import { ConeGeometry, CylinderGeometry, SphereGeometry, Vector3 } from 'three';

import type { Put } from './pieces';

// A place on an animal's side view, head to the right, and how thick it is there.
export type Joint = readonly [x: number, y: number, thick: number, z?: number];

const SIDES = 7;

// A limb, neck or tail through its joints, rounded at each.
export function limb(put: Put, colour: string, joints: readonly Joint[]): void {
    joints.forEach(([x, y, thick, z = 0], i) => {
        put(new SphereGeometry(thick, SIDES, 5), colour, [x, y, z]);
        const next = joints[i + 1];
        if (!next) return;
        const [a, b] = [new Vector3(x, y, z), new Vector3(next[0], next[1], next[3] ?? 0)];
        const shape = new CylinderGeometry(next[2], thick, a.distanceTo(b), SIDES, 1, true);
        const { x: mx, y: my, z: mz } = a.clone().lerp(b, 0.5);
        put(shape.rotateX(Math.PI / 2), colour, [mx, my, mz], (piece) => piece.lookAt(b));
    });
}

interface Beast {
    readonly colour: string;
    readonly long: number;
    readonly leg: number;
    readonly girth: number;
    // Up and forward from the shoulders to the head.
    readonly neck: readonly [x: number, y: number];
    readonly head?: number;
    readonly tail?: readonly [x: number, y: number];
    readonly belly?: string;
}

// An animal on four legs, which every deer, lion and baby dinosaur here is a size of.
export function addBeast(put: Put, beast: Beast): void {
    const { colour, long, leg, girth, neck, head = girth * 0.55, tail, belly = colour } = beast;
    const [back, front, y] = [-long / 2, long / 2, leg + girth * 0.7];
    limb(put, colour, [
        [back, y, girth],
        [0, y * 0.98, girth * 1.06],
        [front, y * 1.02, girth * 0.95],
    ]);
    for (const [x, z] of [
        [back, -0.5],
        [back * 0.9, 0.5],
        [front, -0.5],
        [front * 0.9, 0.5],
    ] as const) {
        limb(put, belly, [
            [x, leg, girth * 0.36, z * girth],
            [x, 0, girth * 0.24, z * girth],
        ]);
    }
    const [hx, hy] = [front + neck[0], y + neck[1]];
    limb(put, colour, [
        [front, y + girth * 0.3, girth * 0.6],
        [hx, hy, head],
        [hx + head * 1.5, hy - head * 0.3, head * 0.55],
    ]);
    if (!tail) return;
    limb(put, colour, [
        [back - girth * 0.6, y + girth * 0.2, girth * 0.4],
        [back + tail[0], y + tail[1], girth * 0.1],
    ]);
}

// Horns, spikes and plates, each a cone that leans.
export function addSpike(
    put: Put,
    colour: string,
    [x, y, thick, z = 0]: Joint,
    tall: number,
    lean = 0,
    flat = 1,
): void {
    const shape = new ConeGeometry(thick, tall, 5).translate(0, tall / 2, 0).scale(1, 1, flat);
    put(shape, colour, [x, y, z], (piece) => piece.rotateZ(-lean));
}
