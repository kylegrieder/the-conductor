import {
    BoxGeometry,
    CatmullRomCurve3,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    Vector3,
    type Mesh,
} from 'three';

import { WALL } from '../scene/architecture';
import type { Uniforms } from '../scene/materials';
import { createPieces, type Pieces, type Put } from '../scene/pieces';
import { slopes, wedge } from '../scene/shapes';
import { addRow } from '../scene/storefronts';
import { addStreetRails } from '../scene/street-rails';
import { sweep } from '../scene/sweep';
import { INN, PAVILION } from './plots';
import { HUB_BEDS, SQUARE_BEDS } from './promenades';
import { addBackstage } from './backstage';
import { addShopSigns } from './shop-signs';
import { SHOPS } from './shops';
import type { Hang, Signs } from './signs';
import { sidesOf, slab } from './solids';
import { addTables } from './tables';

const [WHITE, ROOF, POST] = ['#f4f1e6', '#8b8880', '#3d5a4a'];
const [FIR, RED] = ['#3f6b3a', '#c22f30'];
const BENCH = '#3f7a5c';
const STREET_X = 0.4;

// Fir garlands with a bell in the middle hung over the street that Christmas, and on its lamps.
function addGarlands(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const z of [-17.3, -19, -22, -23.6, -25.2]) {
        const [left, right] = [-0.24, 1.02];
        const rope = Array.from({ length: 13 }, (_, i) => {
            const share = i / 12;
            const dip = Math.abs(Math.sin(share * Math.PI * 2)) * 0.13;
            return new Vector3(left + (right - left) * share, 0.86 - dip, z);
        });
        put(sweep(new CatmullRomCurve3(rope), 24, 0.024, 0.024), FIR, [0, 0, 0]);
        put(new TorusGeometry(0.1, 0.026, 5, 14), FIR, [STREET_X, 0.72, z]);
        put(new ConeGeometry(0.05, 0.09, 8), RED, [STREET_X, 0.72, z]);
        for (const x of [left + 0.3, right - 0.3])
            put(new SphereGeometry(0.03, 6, 5), WHITE, [x, 0.72, z]);
    }
}

function addLampPosts(pieces: Pieces): void {
    for (let i = 0; i < 7; i++)
        for (const x of [-0.05, 0.84]) {
            const put = pieces.group(x, -16.8 - i * 1.42);
            put(new CylinderGeometry(0.012, 0.02, 0.44, 6), POST, [0, 0.22, 0]);
            put(new SphereGeometry(0.036, 7, 6), '#f6ecd0', [0, 0.47, 0]);
            put(new TorusGeometry(0.045, 0.014, 4, 10), FIR, [0, 0.35, 0]);
        }
}

function addMarquee(put: Put, hang: Hang): void {
    put(new BoxGeometry(0.62, 0.12, 0.26), '#efe0b0', [0, 0.46, 0.13]);
    put(new BoxGeometry(0.64, 0.03, 0.28), RED, [0, 0.4, 0.13]);
    const look = { board: '#2f3f5a', ink: '#fff0c0' } as const;
    hang('MAIN STREET CINEMA', look, [0.59, 0.095], [0, 0.467, 0.262]);
}

function addTownSquare(pieces: Pieces): void {
    const flag = pieces.group(0.4, -14);
    flag(new CylinderGeometry(0.012, 0.02, 2.1, 6), WHITE, [0, 1.05, 0]);
    flag(new BoxGeometry(0.34, 0.2, 0.01), '#b23a3f', [0.18, 1.96, 0]);
    flag(new BoxGeometry(0.14, 0.11, 0.014), '#2f4377', [0.08, 2, 0]);
    // The two old French army guns that have stood here since the park opened.
    for (const x of [-0.3, 1.1]) {
        const gun = pieces.group(x, -13.25, 1, { turn: Math.PI });
        gun(new CylinderGeometry(0.016, 0.024, 0.3, 7).rotateX(1.35), '#7a6a44', [0, 0.11, 0.05]);
        for (const side of [-1, 1])
            gun(new CylinderGeometry(0.07, 0.07, 0.015, 12).rotateZ(Math.PI / 2), '#5a4a36', [
                side * 0.06,
                0.07,
                0,
            ]);
    }
}

function addInn(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    put(slab(INN, 0.7), WHITE, [0, 0, 0], undefined, WALL.victorian);
    put(slab(INN, 0.02), ROOF, [0, 0.7, 0]);
    pieces.group(6.1, -27.4)(slopes(1.4, 0.3, 1.8, 0.5), '#6d6058', [0, 0.86, 0]);
}

// The white pavilion and its verandas on the hub's west side.
function addPlazaPavilion(put: Put): void {
    put(new BoxGeometry(1.7, 0.56, 1.7), WHITE, [0, 0.28, 0], undefined, WALL.victorian);
    put(new BoxGeometry(2.2, 0.05, 2.2), WHITE, [0, 0.55, 0]);
    put(slopes(2.24, 0.5, 2.24, 0.32), '#77736c', [0, 0.82, 0]);
    put(new BoxGeometry(0.72, 0.18, 0.72), WHITE, [0, 1.14, 0], undefined, WALL.victorian);
    put(slopes(0.92, 0.3, 0.92, 0.05), '#77736c', [0, 1.37, 0]);
    put(wedge(0.7, 0.3, 0.5), WHITE, [0, 0.58, 0.95]);
    for (let i = 0; i < 6; i++)
        for (const [x, z] of [
            [-1.04 + i * 0.416, 1.04],
            [1.04, -1.04 + i * 0.416],
        ] as const)
            put(new BoxGeometry(0.03, 0.54, 0.03), WHITE, [x, 0.27, z]);
}

// The film shows them over nearly every table and bench round the hub.
const SHADES = ['#e0b13e', '#6f9c97', '#3f4f7a', '#8a939a', '#c9774a'];

export const HUB_TABLES = [
    { at: [0.1, -33.3], count: 12, spread: 1.75 },
    { at: [-2.7, -31.4], count: 5, spread: 0.45 },
    { at: [3.4, -31.2], count: 5, spread: 0.45 },
    { at: [-2.8, -35.2], count: 5, spread: 0.45 },
    { at: [2.9, -35.2], count: 5, spread: 0.45 },
] as const;

// Long green benches along the edges of the lawns.
function addBenches(pieces: Pieces): void {
    for (const bed of [...SQUARE_BEDS, ...HUB_BEDS])
        for (const { x, z, length, turn } of sidesOf(bed).filter((side) => side.length > 0.45)) {
            const put = pieces.group(x, z, 1, { turn });
            put(new BoxGeometry(length * 0.7, 0.012, 0.05), BENCH, [0, 0.05, 0.05]);
            put(new BoxGeometry(length * 0.7, 0.04, 0.012), BENCH, [0, 0.08, 0.02]);
        }
}

export function createOldStreet(uniforms: Uniforms, signs: Signs): Mesh {
    const pieces = createPieces({ windowed: true });
    SHOPS.forEach((shops) => addRow(pieces, shops));
    addBackstage(pieces);
    addShopSigns(pieces, signs);
    addGarlands(pieces);
    addLampPosts(pieces);
    const west = { turn: -Math.PI / 2 };
    addMarquee(pieces.group(1.13, -17.86, 1, west), signs.group(1.13, -17.86, west));
    addTownSquare(pieces);
    addStreetRails(pieces.group(0, 0));
    addInn(pieces);
    addPlazaPavilion(pieces.group(...PAVILION, 1, { turn: 0.55 }));
    addTables(pieces, [-2.9, -29.6], 9, SHADES);
    addTables(pieces, [3.5, -29.4], 10, SHADES);
    for (const { at, count, spread } of HUB_TABLES) addTables(pieces, at, count, SHADES, spread);
    addBenches(pieces);
    return pieces.build(uniforms);
}
