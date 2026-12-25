import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addRailing } from './front-details';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { slopes, wedge } from './shapes';

const WALLS = '#efe2b6';
const GREEN = '#5f7f58';
const SHINGLE = '#8f8390';
const TRIM = '#f4eedc';
const PLANK = '#6e5544';
const BRICK = '#b06055';
const TANK = '#4a3226';
const SIDES = [-1, 1] as const;

// A point on the railroad's track, with the way north-east across it.
const TRACK = { x: -26.78, z: -22.96, turn: 2.214 } as const;

// Puts things beside the track: x runs along it to the north-west, z towards the square.
export const trackside = (pieces: Pieces): Put =>
    pieces.group(TRACK.x, TRACK.z, 1, { turn: TRACK.turn });

// The depot on its planks, the water tower, and the brick platform across the track.
export const STATION_FOOTPRINTS: readonly Flat[] = [
    placed(TRACK, [
        [-1.45, -1.26],
        [1.45, -1.26],
        [1.45, -0.27],
        [-1.45, -0.27],
    ]),
    placed(TRACK, [
        [1.74, -0.83],
        [2.16, -0.83],
        [2.16, -0.41],
        [1.74, -0.41],
    ]),
    placed(TRACK, [
        [-1.5, 0.3],
        [2.1, 0.3],
        [2.1, 0.8],
        [-1.5, 0.8],
    ]),
];

function addWaterTower(put: Put, x: number, z: number): void {
    for (const dx of SIDES) {
        for (const dz of SIDES) {
            put(new BoxGeometry(0.035, 0.62, 0.035), TANK, [x + dx * 0.13, 0.31, z + dz * 0.13]);
        }
    }
    put(new BoxGeometry(0.4, 0.03, 0.4), TANK, [x, 0.62, z]);
    put(new CylinderGeometry(0.17, 0.18, 0.36, 12), '#5c4232', [x, 0.81, z]);
    for (const y of [0.7, 0.9]) {
        put(new CylinderGeometry(0.182, 0.182, 0.015, 12), '#2c2420', [x, y, z]);
    }
    put(new ConeGeometry(0.23, 0.16, 4).rotateY(Math.PI / 4), '#6d625c', [x, 1.07, z]);
    put(new BoxGeometry(0.03, 0.03, 0.26), TANK, [x, 0.66, z + 0.26], (spout) => {
        spout.rotation.x = 0.35;
    });
}

function addPorch(put: Put, side: number): void {
    const x = side * 0.76;
    put(slopes(0.72, 0.17, 0.66, 0.35), SHINGLE, [x, 0.48, -0.82]);
    put(new BoxGeometry(0.7, 0.03, 0.62), TRIM, [x, 0.4, -0.82]);
    for (const along of [-0.3, 0, 0.3]) {
        for (const z of [-0.55, -1.08]) {
            put(new BoxGeometry(0.025, 0.4, 0.025), TRIM, [x + along, 0.2, z]);
        }
    }
    addRailing(put, TRIM, [x + side * 0.15, 0.05, -0.55], 0.32);
}

// A cottage under a steep cross-gabled roof, with an open porch at each end.
export function depot(put: Put): void {
    put(new BoxGeometry(2.9, 0.05, 0.98), PLANK, [0, 0.025, -0.76]);
    put(new BoxGeometry(0.86, 0.46, 0.56), WALLS, [0, 0.27, -0.85], undefined, WALL.victorian);
    put(new BoxGeometry(0.88, 0.17, 0.58), GREEN, [0, 0.13, -0.85]);
    put(new BoxGeometry(0.14, 0.32, 0.02), GREEN, [0.08, 0.21, -0.555]);
    put(slopes(1.06, 0.34, 0.8, 0.3), SHINGLE, [0, 0.66, -0.85]);
    put(wedge(0.5, 0.32, 0.9), SHINGLE, [-0.1, 0.5, -0.83]);
    put(wedge(0.4, 0.25, 0.02), WALLS, [-0.1, 0.5, -0.375]);
    put(new BoxGeometry(0.34, 0.04, 0.012), TRIM, [0, 0.85, -0.85]);
    put(new BoxGeometry(0.05, 0.2, 0.05), '#8a5a4a', [0.3, 0.86, -0.95]);
    for (const side of SIDES) addPorch(put, side);
    // Across the track, a long platform of red brick under roofs of its own
    put(new BoxGeometry(3.6, 0.05, 0.5), BRICK, [0.3, 0.025, 0.55]);
    addRailing(put, '#7a7448', [0.3, 0.05, 0.79], 3.5);
    for (const x of [-0.75, 0.5, 1.6]) {
        put(slopes(1.02, 0.1, 0.42, 0.6), '#a58a7e', [x, 0.5, 0.58]);
        for (const along of [-0.42, 0.42]) {
            put(new BoxGeometry(0.025, 0.44, 0.025), TRIM, [x + along, 0.24, 0.66]);
        }
    }
    addWaterTower(put, 1.95, -0.62);
}
