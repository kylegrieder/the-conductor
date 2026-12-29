import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';

import type { Put } from './pieces';
import { around } from './pieces';

const [GOLD, AMBER, STEEL] = ['#f4b72a', '#e8a226', '#4c5257'];
const [INK, CREAM, RED, PINK] = ['#141214', '#f7f2e8', '#a81c26', '#e2747a'];
const FLAT = 0.03;
const HUB = 0.5;
// How far in front of the wheel the sunbursts stand, and the face in front of its own.
const [SUN_OUT, FACE_OUT] = [0.44, 0.52];
const RAYS = 16;

// The faces look north over Paradise Bay, and south over the boardwalk.
export type Side = 'north' | 'south';
const outward = (side: Side) => (side === 'north' ? -1 : 1);

interface Oval {
    readonly at: readonly [x: number, y: number];
    readonly size: readonly [width: number, height: number];
    readonly from?: number;
    readonly turn?: number;
}

function oval(put: Put, colour: string, layer: number, { at, size, from, turn }: Oval): void {
    const disc = new CylinderGeometry(1, 1, FLAT, 24, 1, false, from ?? 0, turn ?? Math.PI * 2);
    put(disc.rotateX(Math.PI / 2).scale(size[0], size[1], 1), colour, [
        at[0],
        at[1],
        -FACE_OUT - layer * 0.02,
    ]);
}

// Flat golden rays of two lengths round an open hub, as on both sides of the real wheel.
export function addSunburst(put: Put, side: Side): void {
    const depth = outward(side) * SUN_OUT;
    around(RAYS, (angle, i) => {
        const long = i % 2 ? 0.55 : 1;
        const reach = HUB + long / 2 - 0.02;
        const at = [Math.cos(angle) * reach, Math.sin(angle) * reach, depth] as const;
        put(new ConeGeometry(0.105, long, 4), i % 2 ? AMBER : GOLD, at, (ray) => {
            ray.rotation.z = angle - Math.PI / 2;
            ray.scale.z = 0.3;
        });
    });
    put(new TorusGeometry(HUB - 0.03, 0.06, 4, 28).scale(1, 1, 0.5), GOLD, [0, 0, depth]);
    if (side === 'north') return;
    around(RAYS, (angle) => {
        const at = [Math.cos(angle) * 0.28, Math.sin(angle) * 0.28, depth] as const;
        put(new BoxGeometry(0.3, 0.022, 0.022), GOLD, at, (bar) => {
            bar.rotation.z = angle;
        });
    });
    put(new CylinderGeometry(0.13, 0.13, 0.1, 12).rotateX(Math.PI / 2), STEEL, [0, 0, depth]);
}

// The old cartoon face with a slice cut from each eye.
function addMouseFace(put: Put): void {
    for (const x of [-0.47, 0.47]) oval(put, INK, 0, { at: [x, 0.47], size: [0.31, 0.31] });
    oval(put, INK, 1, { at: [0, 0], size: [0.52, 0.52] });
    for (const x of [-0.15, 0.15]) oval(put, CREAM, 2, { at: [x, 0.13], size: [0.18, 0.31] });
    oval(put, CREAM, 3, { at: [0, -0.2], size: [0.47, 0.29] });
    for (const x of [-0.1, 0.1]) {
        const slice = { from: 2.85, turn: Math.PI * 2 - 0.7 };
        oval(put, INK, 4, { at: [x, 0.13], size: [0.06, 0.15], ...slice });
    }
    oval(put, INK, 5, { at: [0, -0.07], size: [0.1, 0.066] });
    const smile = { from: -Math.PI / 2, turn: Math.PI };
    oval(put, INK, 4, { at: [0, -0.18], size: [0.31, 0.25], ...smile });
    oval(put, RED, 5, { at: [0, -0.2], size: [0.25, 0.2], ...smile });
    oval(put, PINK, 6, { at: [0, -0.33], size: [0.12, 0.055] });
}

export function addWheelFaces(put: Put): void {
    addSunburst(put, 'north');
    addSunburst(put, 'south');
    addMouseFace(put);
}
