import { BoxGeometry, SphereGeometry } from 'three';

import { WALL } from './architecture';
import { METRE } from './levels';
import type { Put } from './pieces';
import { addTimber, type Point } from './timber';

// The square's streets all run at this angle.
const TURN = 0.6435;

export interface Frame {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
}
// The three blocks round the square, each measured from its own middle.
export const WATERSIDE_AT: Frame = { x: -9, z: 34.8, turn: TURN };
export const STREETSIDE_AT: Frame = { x: -5.9, z: 36.6, turn: TURN };
export const CANNERY_AT: Frame = { x: -12.5, z: 39.9, turn: TURN };

const FACES = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 } as const;

// A spot on one of a block's walls, turned to look out from it.
export function wallAt(
    { x, z, turn }: Frame,
    [across, along]: readonly [number, number],
    face: keyof typeof FACES,
): Frame {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return {
        x: x + cos * across + sin * along,
        z: z - sin * across + cos * along,
        turn: turn + FACES[face],
    };
}

export const metres = (high: number): number => high * METRE;

const IRON = '#2a2a2a';
export const [WHITE_LAMP, RED_LAMP] = ['#fff2d8', '#f03426'];

export function addPaperLantern(put: Put, [x, y, z]: Point, size: number, colour: string): void {
    const drop = size + 0.012;
    put(new SphereGeometry(size, 6, 4), colour, [x, y - drop, z], undefined, WALL.neon);
    put(new BoxGeometry(size * 0.8, 0.028, size * 0.8), IRON, [x, y - 0.012, z]);
}

// A wire with a lantern at each of its inner points.
export function addLanternRow(put: Put, from: Point, to: Point, count: number, size = 0.028): void {
    addTimber(put, IRON, from, to, 0.006);
    for (let i = 0; i < count; i++) {
        const share = (i + 0.5) / count;
        const at = (axis: 0 | 1 | 2) => from[axis] + (to[axis] - from[axis]) * share;
        addPaperLantern(put, [at(0), at(1), at(2)], size, RED_LAMP);
    }
}
