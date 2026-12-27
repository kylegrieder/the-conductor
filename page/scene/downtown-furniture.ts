import {
    BoxGeometry,
    BufferGeometry,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    IcosahedronGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, type Span } from './boxes';
import { boxFootprint, type Spot } from './downtown-fronts';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addParasol } from './pool-deck';
import { UNDERPASS } from './underpass';

const [GREEN, DARK] = ['#2c6a58', '#2e3032'];
const [RED, LIME, ORANGE, TEAL, CREAM] = ['#b6303a', '#a9c25a', '#e07a3c', '#3fa9c0', '#efe9dc'];

// Carts under square cloths, where the aerial photograph shows them.
export const CARTS: readonly (readonly [x: number, z: number, colour: string])[] = [
    [-48.25, -0.5, TEAL],
    [-47.75, -0.42, LIME],
    [-47.15, -0.4, '#e3b637'],
    [-46.5, -0.4, RED],
    [-46.1, -0.8, CREAM],
    [-45.65, -0.6, CREAM],
    [-45.15, -0.62, ORANGE],
    [-33.75, 1.15, '#e3c14a'],
    [-30.95, 2.55, CREAM],
    [-24.3, 3.9, CREAM],
    [-23.9, 3.9, CREAM],
    [-22.1, 3.3, LIME],
    [-21.55, 3.2, ORANGE],
    [-21, 3.55, TEAL],
    [-19.9, 3.3, RED],
    [-16, 2.6, RED],
    [-54.9, 2.2, RED],
    [-55.3, 3.2, RED],
    [-55.2, 1.9, LIME],
];

function addCart(put: Put, [x, z, colour]: (typeof CARTS)[number], i: number): void {
    const body = ['#7a5a3e', '#3e5a66', '#6e3a36'][i % 3] ?? DARK;
    addBox(put, body, [x - 0.12, x + 0.12], [0, 0.13], [z - 0.07, z + 0.07]);
    put(new CylinderGeometry(0.009, 0.009, 0.24, 4), DARK, [x, 0.24, z]);
    const cloth = new ConeGeometry(0.25, 0.07, 4).rotateY(Math.PI / 4 + (i % 4) * 0.2);
    put(cloth, colour, [x, 0.385, z]);
}

// Green posts with a pair of lanterns each.
export const LAMPS: readonly Spot[] = [
    [-15.1, 2.2],
    [-18, 3.35],
    [-21.6, 2.4],
    [-25.4, 4.2],
    [-27.7, 4.25],
    [-31.6, 3.7],
    [-33.4, 1.8],
    [-34, 1.4],
    [-37.95, -0.6],
    [-39.8, -0.4],
    [-42.9, -0.1],
    [-44.5, -0.9],
    [-46.7, 1.05],
    [-49.1, 0.1],
    [-53.7, 0.6],
    [-57.4, 1],
    [-60, 1.6],
    [-54.3, 6.6],
    [-57.4, 7.6],
];

// Green lanterns along the old street, and flat grey heads round the new square in the west.
function addLamp(put: Put, [x, z]: Spot): void {
    if (x < -53) {
        put(new CylinderGeometry(0.012, 0.022, 0.56, 6), '#777b80', [x, 0.28, z]);
        addBox(put, '#777b80', [x - 0.06, x + 0.06], [0.565, 0.59], [z - 0.06, z + 0.06]);
        const under: Span = [0.548, 0.567];
        addBox(put, '#ffe2a0', [x - 0.045, x + 0.045], under, [z - 0.045, z + 0.045], WALL.neon);
        return;
    }
    put(new CylinderGeometry(0.012, 0.022, 0.52, 6), GREEN, [x, 0.26, z]);
    const lamp = new CylinderGeometry(0.036, 0.022, 0.075, 6);
    put(lamp, '#ffe2a0', [x, 0.555, z], undefined, WALL.neon);
    put(new ConeGeometry(0.045, 0.045, 6), GREEN, [x, 0.612, z]);
}

export const PLANTERS: readonly Spot[] = [
    [-38.2, -1.45],
    [-37.95, -1.25],
    [-47.2, 1.05],
    [-52.8, 1.9],
    [-57.6, 3.1],
    [-57.6, 2.6],
];

function addPlanter(put: Put, [x, z]: Spot, i: number): void {
    addBox(put, i % 2 ? DARK : '#9a5a3c', [x - 0.09, x + 0.09], [0, 0.09], [z - 0.09, z + 0.09]);
    put(new IcosahedronGeometry(0.1, 0), '#4f7a3c', [x, 0.14, z]);
    if (i % 2) put(new IcosahedronGeometry(0.035, 0), '#d1477a', [x + 0.05, 0.22, z + 0.03]);
}

// Tables under parasols on the terraces, which guests walk round.
export const TABLES: readonly (readonly [x: number, z: number, colour: string])[] = [
    ...[-3.6, -3.1, -4.9].map((z): [number, number, string] => [-40.98, z - 0.9, RED]),
    ...[-55, -54.5, -53.9].map((x): [number, number, string] => [x, -0.95, '#4f7a62']),
    [-61.15, 5.5, RED],
    [-61.15, 6, RED],
    [-61.15, 6.5, RED],
    ...[7.7, 8.1, 8.45].map((z): [number, number, string] => [-50.1, z, GREEN]),
    ...[8.8, 9.15, 9.5].map((z): [number, number, string] => [-50.08, z, RED]),
    [-50.85, 9.55, RED],
    [-50.55, 9.75, RED],
    [-51, 5.75, '#a87a52'],
    [-50.68, 5.75, '#a87a52'],
    // White cloths beside the bowling alley, and cream ones round the hut
    [-39.4, -2.25, '#efece4'],
    [-39.2, -1.85, '#efece4'],
    [-39.45, -1.75, '#efece4'],
    [-49.3, -1.12, '#e2c39a'],
    [-48.98, -1.12, '#e2c39a'],
    [-49.15, -0.72, '#e2c39a'],
    [-54.6, -0.72, '#4f7a62'],
    [-54.95, -0.55, '#4f7a62'],
    [-56.4, 8.6, ORANGE],
    [-55.6, 8.6, ORANGE],
];

export const PALMS: readonly Spot[] = [
    [-57.35, 3.3],
    [-54.85, 3.9],
    [-55.3, 5.3],
    [-55.85, 6.4],
    [-57.35, 5.4],
    [-57.35, 6.9],
    [-55.6, 7.7],
    [-55.75, 7.3],
    [-57.7, 8.6],
    [-60.9, 10.4],
    [-60.7, 11.1],
    [-53.75, 10.5],
    [-56.2, -5.6],
    [-56.3, -4.9],
    [-56.1, -1.6],
];

// Eight bent fronds as one light shape, because palms here are only seen from above.
function fronds(): BufferGeometry {
    const corners: number[] = [];
    around(8, (angle, i) => {
        const at = (out: number, y: number, spread: number) => [
            Math.sin(angle + spread) * out,
            y - (i % 2) * 0.05,
            Math.cos(angle + spread) * out,
        ];
        const [root, tip] = [at(0, 0.05, 0), at(0.44, -0.12, 0)];
        const [left, right] = [at(0.25, 0.07, -0.26), at(0.25, 0.07, 0.26)];
        corners.push(...root, ...left, ...right, ...left, ...tip, ...right);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
    geometry.computeVertexNormals();
    return geometry;
}

function addPalm(put: Put, [x, z]: Spot, i: number): void {
    const tall = 0.95 + (i % 4) * 0.13;
    put(new CylinderGeometry(0.02, 0.035, tall, 5, 1, true), '#8d765a', [x, tall / 2, z]);
    put(new IcosahedronGeometry(0.06, 0), '#5d7a35', [x, tall, z]);
    put(fronds(), '#6b8b3d', [x, tall, z], (crown) => (crown.rotation.y = i));
}

// Tiered basins tiled in green.
export const FOUNTAINS: readonly Spot[] = [
    [-30.55, 3.8],
    [-33.65, 0.6],
];

function addFountain(put: Put, [x, z]: Spot): void {
    [0.2, 0.13, 0.07].forEach((radius, i) => {
        const y = 0.03 + i * 0.05;
        put(new CylinderGeometry(radius, radius, 0.06, 14), '#3f7d68', [x, y, z]);
        put(new CylinderGeometry(radius * 0.86, radius * 0.86, 0.02, 14), '#7fc0cf', [
            x,
            y + 0.026,
            z,
        ]);
    });
}

// The light blue shelter at the far end of the square.
const SHELTER = { x: [-62.2, -61.55], z: [1.55, 2.95] } as const;

function addShelter(put: Put): void {
    const { x, z } = SHELTER;
    addBox(put, '#a8cfe2', x, [0.46, 0.5], z);
    for (const px of [x[0] + 0.05, x[1] - 0.05]) {
        for (const pz of [z[0] + 0.05, z[1] - 0.05]) {
            put(new BoxGeometry(0.03, 0.47, 0.03), CREAM, [px, 0.235, pz]);
        }
    }
}

// Planted walls where the avenue dives beneath the street, with a dark mouth for each road.
function addUnderpass(put: Put): void {
    const { x, north, south, roads } = UNDERPASS;
    for (const [span, mouth] of [
        [north, north[0]],
        [south, south[1]],
    ] as const) {
        addBox(put, '#c3b7a4', x, [0, 0.42], span);
        addBox(
            put,
            '#a99c88',
            [x[0] - 0.03, x[1] + 0.03],
            [0.4, 0.45],
            [span[0] - 0.03, span[1] + 0.03],
        );
        addBox(
            put,
            '#4d7a3a',
            [x[0] + 0.06, x[1] - 0.06],
            [0.44, 0.52],
            [span[0] + 0.06, span[1] - 0.06],
        );
        for (const road of roads) {
            addBox(
                put,
                '#1d1f22',
                [road - 0.4, road + 0.4],
                [0, 0.36],
                [mouth - 0.01, mouth + 0.01],
            );
        }
        for (let i = 0; i < 7; i++) {
            const at = x[0] + 0.3 + i * 0.27;
            const bloom = i % 2 ? '#c95a86' : '#6b9a48';
            put(new IcosahedronGeometry(0.1, 0), bloom, [at, 0.53, (span[0] + span[1]) / 2]);
        }
    }
}

export function addDowntownFurniture(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addUnderpass(put);
    CARTS.forEach((cart, i) => addCart(put, cart, i));
    LAMPS.forEach((lamp) => addLamp(put, lamp));
    PLANTERS.forEach((planter, i) => addPlanter(put, planter, i));
    TABLES.forEach(([x, z, colour]) => {
        addParasol(put, x, z, colour);
    });
    PALMS.forEach((palm, i) => addPalm(put, palm, i));
    FOUNTAINS.forEach((fountain) => addFountain(put, fountain));
    addShelter(put);
}

// What the cloths, fronds and shelter hang over.
export const downtownFurnitureCovers = (): readonly Flat[] => [
    ...CARTS.map(([x, z]) => circle(x, z, 0.26)),
    ...PALMS.map(([x, z]) => circle(x, z, 0.46)),
    boxFootprint(SHELTER.x, SHELTER.z),
];

export const downtownFurnitureFootprints = (): readonly Flat[] => [
    ...CARTS.map(([x, z]) => circle(x, z, 0.15)),
    ...LAMPS.map(([x, z]) => circle(x, z, 0.045)),
    ...PLANTERS.map(([x, z]) => circle(x, z, 0.135)),
    ...TABLES.map(([x, z]) => circle(x, z, 0.155)),
    ...PALMS.map(([x, z]) => circle(x, z, 0.045)),
    ...FOUNTAINS.map(([x, z]) => circle(x, z, 0.22)),
    boxFootprint(UNDERPASS.x, UNDERPASS.north),
    boxFootprint(UNDERPASS.x, UNDERPASS.south),
];
