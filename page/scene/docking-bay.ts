import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { ON_EDGE, prism, wedge } from './shapes';
import { addTimber } from './timber';

// The round tower with the cargo shuttle on its roof; photographs show it but not where it stands.
export const DOCK = { x: -17.4, z: -60.75, radius: 0.62, tall: 1.56, turn: 0.5 } as const;

const [WALL, BUTTRESS, DARK, RAIL] = ['#a9a396', '#968f81', '#2a2722', '#6a675f'];
const [RED, CREAM, POD] = ['#9c4a45', '#c9c3b4', '#a8906e'];

function addTower(put: Put): void {
    const { radius, tall } = DOCK;
    put(new CylinderGeometry(radius * 0.93, radius, tall, 24), WALL, [0, tall / 2, 0]);
    put(new CylinderGeometry(radius * 1.02, radius * 0.95, 0.12, 24), BUTTRESS, [0, tall, 0]);
    put(new CylinderGeometry(radius * 0.97, radius * 0.97, 0.05, 24), BUTTRESS, [
        0,
        tall * 0.62,
        0,
    ]);
    around(8, (angle) => {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        const turned = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = angle;
        };
        for (const [height, deep] of [
            [tall * 0.72, 0.09],
            [tall * 0.46, 0.18],
        ] as const) {
            const out = radius * 0.94 + deep / 2;
            put(
                new BoxGeometry(0.13, height, deep),
                BUTTRESS,
                [sin * out, height / 2, cos * out],
                turned,
            );
        }
        const between = angle + Math.PI / 8;
        const out = radius * 0.945;
        const slit = [Math.sin(between) * out, tall * 0.8, Math.cos(between) * out] as const;
        put(new BoxGeometry(0.07, 0.34, 0.05), DARK, slit, (piece) => {
            piece.rotation.y = between;
        });
    });
    around(16, (angle) => {
        const [x, z] = [Math.sin(angle) * radius, Math.cos(angle) * radius];
        const next = angle + Math.PI / 8;
        const [nx, nz] = [Math.sin(next) * radius, Math.cos(next) * radius];
        put(new BoxGeometry(0.014, 0.13, 0.014), RAIL, [x, tall + 0.12, z]);
        for (const y of [0.12, 0.18]) {
            addTimber(put, RAIL, [x, tall + y, z], [nx, tall + y, nz], 0.012);
        }
    });
}

// The tall fin leans back over the tail; each corner is how far ahead it is, and how high.
const FIN = [
    [0.06, 0],
    [-0.36, 0],
    [-0.62, 0.62],
    [-0.42, 0.62],
] as const;
const FIN_TIP = [
    [-0.36, 0.5],
    [-0.57, 0.5],
    [-0.64, 0.68],
    [-0.44, 0.68],
] as const;

function addShuttle(put: Put): void {
    const base = DOCK.tall + 0.06;
    const hull = [
        [-0.1, 0.52],
        [0.1, 0.52],
        [0.17, 0.1],
        [0.16, -0.42],
        [-0.16, -0.42],
        [-0.17, 0.1],
    ] as const;
    put(prism(hull, [base + 0.13, base + 0.27]), CREAM, [0, 0, 0]);
    put(prism(hull, [0.27, 0.35]).scale(0.74, 1, 0.84), RED, [0, base, -0.03]);
    put(new BoxGeometry(0.16, 0.05, 0.03), DARK, [0, base + 0.25, 0.5]);
    for (const side of [-1, 1]) {
        const pod = new CylinderGeometry(0.095, 0.095, 0.5, 10).rotateX(Math.PI / 2);
        put(pod, POD, [side * 0.29, base + 0.16, -0.06]);
        for (const z of [-0.2, 0.08]) {
            const hoop = new CylinderGeometry(0.1, 0.1, 0.03, 10).rotateX(Math.PI / 2);
            put(hoop, RAIL, [side * 0.29, base + 0.16, z]);
        }
        put(new BoxGeometry(0.2, 0.03, 0.2), RED, [side * 0.2, base + 0.24, -0.08]);
        for (const z of [0.26, -0.32]) {
            put(new BoxGeometry(0.03, 0.14, 0.03), RAIL, [side * 0.12, base + 0.07, z]);
        }
    }
    const fin = (corners: readonly (readonly [number, number])[], thick: number) =>
        prism(corners, [-thick / 2, thick / 2]).applyMatrix4(ON_EDGE);
    put(fin(FIN, 0.045), RED, [0, base + 0.3, 0]);
    put(fin(FIN_TIP, 0.055), CREAM, [0, base + 0.3, 0]);
}

export function addDockingBay(pieces: Pieces): void {
    const put = pieces.group(DOCK.x, DOCK.z);
    addTower(put);
    addShuttle(pieces.group(DOCK.x, DOCK.z, 1, { turn: DOCK.turn }));
    // The door under a rusty hood, on the side of the court
    const door = pieces.group(DOCK.x, DOCK.z, 1, { turn: Math.PI });
    door(new BoxGeometry(0.34, 0.42, 0.1), DARK, [0, 0.21, DOCK.radius]);
    door(wedge(0.5, 0.1, 0.24), '#7a4a32', [0, 0.43, DOCK.radius + 0.1]);
}

export const dockFootprints = (): readonly Flat[] => [circle(DOCK.x, DOCK.z, DOCK.radius + 0.14)];
