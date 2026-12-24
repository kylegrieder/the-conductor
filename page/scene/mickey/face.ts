import {
    BufferAttribute,
    BufferGeometry,
    CatmullRomCurve3,
    SphereGeometry,
    TubeGeometry,
    Vector3,
} from 'three';

import type { Vec3 } from '../astronomy';
import { createParts, painted } from './parts';

export const HEAD_SIZE = 0.84;
const SKIN = '#ffe8cf';
const LINE = { paint: '#0b090c', gloss: -1, inked: false } as const;

interface Bump {
    readonly at: Vec3;
    readonly size: Vec3;
}
const MUZZLE: Bump = { at: [0, -0.25, 0.6], size: [0.47, 0.31, 0.5] };
const JAW: Bump = { at: [0, -0.53, 0.4], size: [0.36, 0.3, 0.4] };

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

function bumpAt({ at, size }: Bump, x: number, y: number): number {
    const inside = 1 - ((x - at[0]) / size[0]) ** 2 - ((y - at[1]) / size[1]) ** 2;
    return inside > 0 ? at[2] + size[2] * Math.sqrt(inside) : -Infinity;
}

// How far forward the face is at a point, so the mouth can be drawn on its surface.
export function faceSurface(x: number, y: number): number {
    const head = Math.sqrt(Math.max(0, HEAD_SIZE ** 2 - x * x - y * y));
    return Math.max(head, bumpAt(MUZZLE, x, y), bumpAt(JAW, x, y));
}

const smile = (x: number) => -0.375 + 0.72 * x * x;

function lineAlong(points: readonly (readonly [x: number, y: number])[], width: number) {
    const path = points.map(([x, y]) => new Vector3(x, y, faceSurface(x, y) + 0.004));
    return new TubeGeometry(new CatmullRomCurve3(path), points.length * 2, width, 6);
}

export function faceParts(): BufferGeometry {
    const parts = createParts();
    const skin = { paint: SKIN, inked: false };
    for (const { at, size } of [MUZZLE, JAW]) {
        parts.add(new SphereGeometry(1, 32, 22), skin, { at, size });
    }
    const nose = { paint: '#17151b', gloss: 1, inked: false };
    parts.add(new SphereGeometry(1, 20, 14), nose, {
        at: [0, -0.05, 1.13],
        size: [0.185, 0.135, 0.15],
    });
    const across = Array.from({ length: 31 }, (_, i) => mix(-0.53, 0.53, i / 30));
    parts.add(
        lineAlong(
            across.map((x) => [x, smile(x)] as const),
            0.019,
        ),
        LINE,
    );
    for (const side of [-1, 1]) {
        const cheek = Array.from({ length: 11 }, (_, i) => {
            const bend = i / 5 - 1;
            const x = side * (0.5 + 0.055 * Math.cos(bend * 1.3));
            return [x, smile(0.53) + 0.085 * bend + 0.01] as const;
        });
        parts.add(lineAlong(cheek, 0.017), LINE);
    }
    return parts.build();
}

type Edge = (x: number, open: number) => number;
const ACROSS = 20;
const DOWN = 6;

export interface Patch {
    readonly geometry: BufferGeometry;
    open(amount: number): void;
}

// A piece of flat colour laid on the face between two curves.
function createPatch(paint: string, top: Edge, bottom: Edge, half: number, lift: number): Patch {
    const corners = (ACROSS + 1) * (DOWN + 1);
    const positions = new BufferAttribute(new Float32Array(corners * 3), 3);
    const index = Array.from({ length: ACROSS * DOWN }, (_, i) => {
        const a = Math.floor(i / DOWN) * (DOWN + 1) + (i % DOWN);
        const b = a + DOWN + 1;
        return [a, b, a + 1, b, b + 1, a + 1];
    }).flat();
    const geometry = new BufferGeometry().setIndex(index).setAttribute('position', positions);
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(corners * 3).fill(1), 3));
    return {
        geometry: painted(geometry, { ...LINE, paint }),
        open(amount) {
            for (let i = 0; i <= ACROSS; i++) {
                const x = mix(-half, half, i / ACROSS);
                const high = top(x, amount);
                const low = Math.min(high, bottom(x, amount));
                for (let j = 0; j <= DOWN; j++) {
                    const y = mix(high, low, j / DOWN);
                    positions.setXYZ(i * (DOWN + 1) + j, x, y, faceSurface(x, y) + lift);
                }
            }
            positions.needsUpdate = true;
        },
    };
}

const chin = (x: number) => Math.sqrt(Math.max(0, 1 - (x / 0.36) ** 2));

export const createMouth = (): readonly Patch[] => [
    createPatch('#4a0d12', smile, (x, open) => smile(x) - open * chin(x), 0.36, 0.007),
    createPatch(
        '#e8574f',
        (x, open) => smile(0) - open * (0.62 - 4.4 * x * x),
        (x, open) => smile(x) - open * 0.95 * chin(x),
        0.24,
        0.013,
    ),
];
