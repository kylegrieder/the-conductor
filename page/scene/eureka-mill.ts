import {
    BoxGeometry,
    type BufferGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Shape,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox } from './boxes';
import { placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { slopes, wedge } from './shapes';
import { addTimber, type Point } from './timber';

export const MILL = { x: -14.72, z: 22.98 } as const;
const [YELLOW, TIN, SHAKES, RUST] = ['#e0a02c', '#5c6660', '#7a5638', '#5a3a2a'];
const [GOLD, IRON, GREEN, PANE] = ['#9a6428', '#242424', '#3f6a4a', '#39474a'];
const [LAMP, SIGNAL] = ['#fff0d0', '#ff2a1c'];

// A window in a wall that looks along x or z, on the side that the reach is towards.
function addPane(put: Put, [x, y, z]: Point, along: 'x' | 'z'): void {
    const [wide, deep] = along === 'x' ? [0.03, 0.16] : [0.16, 0.03];
    put(new BoxGeometry(wide, 0.2, deep), GREEN, [x, y, z]);
    const [inner, out] = along === 'x' ? [0.05, 0.11] : [0.11, 0.05];
    put(new BoxGeometry(inner, 0.14, out), PANE, [x, y, z]);
}

// Walls whose top slopes from one side to the other, to meet the roof above.
function leanTo(
    [from, to]: readonly [number, number],
    [high, low]: readonly [number, number],
    depth: number,
): BufferGeometry {
    const side = new Shape().moveTo(from, 0).lineTo(to, 0).lineTo(to, low).lineTo(from, high);
    return new ExtrudeGeometry(side, { depth, bevelEnabled: false });
}

function addWalls(put: Put): void {
    put(new BoxGeometry(0.8, 1.2, 0.84), YELLOW, [0, 0.6, 0], undefined, WALL.ribs);
    put(wedge(0.94, 0.44, 0.96), TIN, [0, 1.2, 0]);
    put(wedge(0.78, 0.36, 0.98), YELLOW, [0, 1.2, 0], undefined, WALL.ribs);
    for (const [x, y] of [
        [-0.2, 0.95],
        [0.2, 0.95],
        [0, 1.32],
    ] as const) {
        for (const face of [-1, 1]) addPane(put, [x, y, face * (y > 1.2 ? 0.49 : 0.42)], 'z');
    }
    // The lower wing steps down from it, and a shed of shakes leans on the front of both
    put(leanTo([0.39, 0.72], [0.839, 0.716], 0.72), YELLOW, [0, 0, -0.36], undefined, WALL.ribs);
    put(new BoxGeometry(0.42, 0.03, 0.8), TIN, [0.55, 0.79, 0], (roof) => {
        roof.rotation.z = -0.36;
    });
    for (const z of [-0.18, 0.18]) addPane(put, [0.72, 0.42, z], 'x');
    const shed = leanTo([0.35, 0.68], [0.523, 0.383], 0.6).rotateY(-Math.PI / 2);
    put(shed, SHAKES, [0.62, 0, 0], undefined, WALL.planks);
    put(new BoxGeometry(0.7, 0.03, 0.42), '#6a5a48', [0.32, 0.45, 0.55], (roof) => {
        roof.rotation.x = 0.4;
    });
    for (const x of [0.18, 0.46]) addPane(put, [x, 0.24, 0.68], 'z');
}

// An open tower of timbers over the ridge, where the ore would be hoisted.
function addHeadframe(put: Put): void {
    const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ] as const;
    const at = (i: number, y: number): Point => {
        const [x, z] = corners[i % 4] ?? [0, 0];
        return [x * 0.13, y, z * 0.13];
    };
    corners.forEach((_, i) => {
        addTimber(put, RUST, at(i, 1.4), at(i, 2.12), 0.03);
        for (const y of [1.74, 1.93, 2.11]) addTimber(put, RUST, at(i, y), at(i + 1, y), 0.024);
        addTimber(put, RUST, at(i, 1.74), at(i + 1, 1.93), 0.016);
        addTimber(put, RUST, at(i, 2.11), at(i + 1, 1.93), 0.016);
    });
    put(new BoxGeometry(0.36, 0.025, 0.36), RUST, [0, 1.93, 0]);
    put(new CylinderGeometry(0.075, 0.075, 0.24, 9).rotateX(Math.PI / 2), RUST, [0, 2.02, 0]);
    put(slopes(0.36, 0.08, 0.36, 0.1), TIN, [0, 2.12, 0]);
}

const WHEEL = { x: -0.56, y: 0.68, radius: 0.6 } as const;

// Thin-rimmed and as tall as the walls, on its own stand in the river.
function addWheel(put: Put): void {
    const { x, y, radius } = WHEEL;
    for (const side of [-0.05, 0.05])
        put(new TorusGeometry(radius, 0.018, 4, 28).rotateY(Math.PI / 2), GOLD, [x + side, y, 0]);
    around(12, (angle) => {
        const [up, out] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
        addTimber(put, GOLD, [x, y, 0], [x, y + up, out], 0.018);
        put(new BoxGeometry(0.11, 0.05, 0.016), GOLD, [x, y + up, out], (paddle) => {
            paddle.rotation.x = angle;
        });
    });
    put(new CylinderGeometry(0.05, 0.05, 0.24, 8).rotateZ(Math.PI / 2), RUST, [x, y, 0]);
    for (const side of [-0.1, 0.1]) {
        for (const foot of [-0.22, 0.22])
            addTimber(put, RUST, [x + side, 0, foot], [x + side, y, 0], 0.035);
    }
    addBox(put, '#8a7a68', [x - 0.15, x + 0.13], [0, 0.07], [-0.32, 0.32]);
}

function addLamps(put: Put): void {
    const lamp = (at: Point, colour: string, size: number) =>
        put(new SphereGeometry(size, 6, 4), colour, at, undefined, WALL.neon);
    for (const z of [-0.2, 0.2]) {
        addTimber(put, IRON, [-0.39, 1.14, z], [-0.47, 1.14, z], 0.014);
        lamp([-0.47, 1.125, z], LAMP, 0.024);
    }
    addTimber(put, IRON, [WHEEL.x - 0.1, 0.05, 0.3], [WHEEL.x - 0.1, 0.17, 0.3], 0.014);
    lamp([WHEEL.x - 0.1, 0.18, 0.3], SIGNAL, 0.026);
}

// Eureka Gold and Timber Company, whose yellow walls are the brightest thing in the land at night.
export function addMill(pieces: Pieces): void {
    const put = pieces.group(MILL.x, MILL.z);
    addWalls(put);
    addHeadframe(put);
    for (const [x, z, tall] of [
        [0.3, -0.25, 1.05],
        [0.3, 0.1, 0.85],
    ] as const)
        put(new CylinderGeometry(0.028, 0.032, tall, 7), IRON, [x, 1.25 + tall / 2, z]);
    addWheel(put);
    addLamps(put);
    const board = { ...MILL, turn: -Math.PI / 2, out: 0.408 };
    addWords(pieces, board, 'EUREKA', { gap: 0.115, base: 0.94, colour: '#8a3a1c' });
}

export const millFootprint = (): Flat =>
    placed({ ...MILL, turn: 0 }, [
        [-0.72, -0.5],
        [0.74, -0.5],
        [0.74, 0.7],
        [-0.72, 0.7],
    ]);
