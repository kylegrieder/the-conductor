import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { addRailing } from './front-details';
import { placed } from './outline';
import type { Put } from './pieces';
import { wedge } from './shapes';

const WALLS = '#e9e5d0';
const COLUMN = '#f0ecd9';
const ROOF = '#e2e2dc';
const IRON = '#8ca088';
const SHUTTER = '#2f3b35';
const BRICK = '#a35d46';
const SIDES = [-1, 1] as const;
const GROUND = 0.1;
const UPSTAIRS = 0.68;
const EAVES = 1.3;

function addWindows(put: Put, x: number, z: number, y: number): void {
    put(new BoxGeometry(0.11, 0.3, 0.02), '#56636a', [x, y, z]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.05, 0.3, 0.03), SHUTTER, [x + side * 0.085, y, z]);
    }
}

// Two storeys of iron lace, as open screens in front of the wall.
function addGalleryBay(put: Put, x: number, z: number, wide: number): void {
    for (const floor of [GROUND, UPSTAIRS]) {
        const top = floor === GROUND ? UPSTAIRS : EAVES;
        if (floor === UPSTAIRS) addRailing(put, IRON, [x, floor + 0.02, z], wide);
        put(new BoxGeometry(wide, 0.045, 0.012), IRON, [x, top - 0.06, z]);
        const bays = Math.max(1, Math.round(wide / 0.26));
        for (let i = 0; i <= bays; i++) {
            const at = x + (i / bays - 0.5) * wide;
            put(new BoxGeometry(0.03, top - floor, 0.02), IRON, [at, (floor + top) / 2, z]);
            put(new BoxGeometry(0.09, 0.07, 0.01), IRON, [at, top - 0.11, z]);
        }
    }
}

function addPortico(put: Put): void {
    const z = 0.98;
    for (const x of [-0.39, -0.13, 0.13, 0.39]) {
        put(new CylinderGeometry(0.04, 0.05, 1, 9), COLUMN, [x, 0.6, z]);
        put(new BoxGeometry(0.12, 0.05, 0.12), COLUMN, [x, 1.11, z]);
        put(new BoxGeometry(0.13, 0.05, 0.13), COLUMN, [x, 0.12, z]);
    }
    put(new BoxGeometry(1, 0.13, 0.5), COLUMN, [0, 1.2, 0.82]);
    put(new BoxGeometry(1.1, 0.03, 0.58), '#ffffff', [0, 1.28, 0.82]);
    put(wedge(1.1, 0.34, 0.6), '#d9d9d3', [0, 1.29, 0.82]);
    put(wedge(1.1, 0.34, 0.03), '#ffffff', [0, 1.29, 1.12]);
    put(wedge(0.86, 0.25, 0.03), WALLS, [0, 1.315, 1.13]);
    const vent = new CylinderGeometry(0.06, 0.06, 0.02, 10, 1, false, 0, Math.PI);
    put(vent.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#8d8f88', [0, 1.38, 1.145]);
    put(new BoxGeometry(0.92, 0.03, 0.24), COLUMN, [0, UPSTAIRS, 0.84]);
    addRailing(put, IRON, [0, UPSTAIRS + 0.02, 0.93], 0.78);
    put(new BoxGeometry(0.2, 0.36, 0.03), '#4b4038', [0, 0.28, 0.72]);
    put(new BoxGeometry(0.2, 0.34, 0.03), '#56636a', [0, 0.87, 0.72]);
    put(new BoxGeometry(1, 0.06, 0.24), '#b9b09a', [0, 0.05, 1.12]);
}

function addHouse(put: Put): void {
    put(new BoxGeometry(2.14, GROUND, 1.98), '#a59a86', [0, GROUND / 2, 0]);
    put(new BoxGeometry(1.7, EAVES - GROUND, 1.56), WALLS, [0, (EAVES + GROUND) / 2, -0.08]);
    put(new BoxGeometry(2.1, 0.03, 1.94), COLUMN, [0, UPSTAIRS, 0]);
    put(new BoxGeometry(2.16, 0.07, 2), '#f6f4ea', [0, EAVES, 0]);
    put(new BoxGeometry(2.04, 0.03, 1.88), ROOF, [0, EAVES + 0.04, 0]);
    for (const side of SIDES) {
        for (const x of [0.6, 0.79]) {
            addWindows(put, side * x, 0.71, 0.36);
            addWindows(put, side * x, 0.71, 0.92);
        }
        addGalleryBay(put, side * 0.79, 0.96, 0.52);
        put(new BoxGeometry(2.1, 0.09, 0.02), '#ffffff', [0, EAVES + 0.08, side * 0.98]);
        put(new BoxGeometry(0.02, 0.09, 1.96), '#ffffff', [side * 1.05, EAVES + 0.08, 0]);
        // The galleries carry on around both sides.
        const turned: Put = (geometry, colour, [x, y, z], adjust) =>
            put(geometry.rotateY(Math.PI / 2), colour, [side * z, y, x], adjust);
        addGalleryBay(turned, 0, 1.04, 1.9);
        for (const z of [-0.55, -0.1, 0.35]) {
            for (const y of [0.36, 0.92]) {
                put(new BoxGeometry(0.02, 0.3, 0.2), SHUTTER, [side * 0.855, y, z]);
            }
        }
    }
}

// The set-back attic, its chimneys and the white cupola with a ship for a weathervane.
function addTop(put: Put): void {
    const z = -0.12;
    put(new BoxGeometry(1.12, 0.26, 1), WALLS, [0, 1.46, z]);
    put(new BoxGeometry(1.24, 0.04, 1.12), '#f6f4ea', [0, 1.6, z]);
    for (const side of SIDES) {
        put(new BoxGeometry(1.2, 0.06, 0.012), '#ffffff', [0, 1.65, z + side * 0.54]);
        put(new BoxGeometry(0.012, 0.06, 1.08), '#ffffff', [side * 0.6, 1.65, z]);
        for (const x of [0.25, 0.42]) {
            put(new BoxGeometry(0.1, 0.15, 0.02), SHUTTER, [side * x, 1.47, z + 0.505]);
        }
        for (const back of SIDES) {
            const at = [side * 0.43, z + back * 0.36] as const;
            put(new BoxGeometry(0.12, 0.34, 0.12), BRICK, [at[0], 1.78, at[1]]);
            put(new BoxGeometry(0.15, 0.03, 0.15), '#8a4c39', [at[0], 1.95, at[1]]);
        }
    }
    put(new BoxGeometry(0.34, 0.08, 0.34), '#f6f4ea', [0, 1.66, z]);
    put(new BoxGeometry(0.24, 0.32, 0.24), '#f6f4ea', [0, 1.84, z]);
    for (const side of SIDES) {
        for (const x of [-0.055, 0.055]) {
            put(new BoxGeometry(0.06, 0.18, 0.01), '#8f9ea6', [x, 1.85, z + side * 0.122]);
            put(new BoxGeometry(0.01, 0.18, 0.06), '#8f9ea6', [side * 0.122, 1.85, z + x]);
        }
    }
    put(new BoxGeometry(0.31, 0.03, 0.31), '#ffffff', [0, 2.01, z]);
    put(new ConeGeometry(0.22, 0.17, 4).rotateY(Math.PI / 4), '#5f6878', [0, 2.11, z]);
    put(new CylinderGeometry(0.007, 0.007, 0.32, 4), '#4a4f52', [0, 2.32, z]);
    put(new BoxGeometry(0.09, 0.03, 0.01), '#4a4f52', [0, 2.42, z]);
    put(new BoxGeometry(0.05, 0.06, 0.008), '#4a4f52', [0, 2.46, z]);
}

// Facing the river along +z, with its slate-roofed wing to the north.
export function mansion(put: Put): void {
    addHouse(put);
    addPortico(put);
    addTop(put);
    put(new BoxGeometry(0.6, 0.72, 1), WALLS, [1.3, 0.36, -0.5]);
    put(wedge(0.72, 0.3, 1.08), '#818990', [1.3, 0.72, -0.5]);
}

// The galleries, the front steps and the north wing.
export const mansionFootprint = (at: ResortMap['props'][number]): Flat =>
    placed(at, [
        [-1.08, -1],
        [0.94, -1],
        [0.94, -1.04],
        [1.66, -1.04],
        [1.66, 0.04],
        [1.08, 0.04],
        [1.08, 1],
        [0.55, 1],
        [0.55, 1.24],
        [-0.55, 1.24],
        [-0.55, 1],
        [-1.08, 1],
    ]);
