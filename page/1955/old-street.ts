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
import { BACKS, SHOPS, SIGNS } from './shops';
import { slab } from './solids';
import { addTables } from './tables';

const [WHITE, ROOF, POST] = ['#f4f1e6', '#8b8880', '#3d5a4a'];
const [FIR, RED] = ['#3f6b3a', '#c22f30'];
const STREET_X = 0.4;

// Tar and gravel, with the vents and boxes that aerial photographs show behind the fronts.
function addBacks(pieces: Pieces): void {
    BACKS.forEach(([x, z, width, depth, height], i) => {
        const put = pieces.group(x, z);
        put(new BoxGeometry(width, height, depth), '#c9c2b2', [0, height / 2, 0]);
        put(new BoxGeometry(width - 0.1, 0.02, depth - 0.1), ROOF, [0, height + 0.01, 0]);
        for (let j = 0; j < 5; j++) {
            const at = [((j * 0.37 + i * 0.2) % 0.7) - 0.35, (j + 0.5) / 5 - 0.5] as const;
            const size = 0.12 + ((i + j) % 3) * 0.05;
            put(new BoxGeometry(size, 0.1, size), j % 2 ? '#b9b6ae' : '#a19d94', [
                at[0] * width,
                height + 0.06,
                at[1] * depth * 0.9,
            ]);
        }
    });
}

function addSigns(pieces: Pieces): void {
    for (const [side, z, board, words] of SIGNS) {
        const put = pieces.group(side < 0 ? -0.22 : 0.98, z);
        put(new BoxGeometry(0.2, 0.44, 0.03), board, [0, 0.62, 0]);
        put(new BoxGeometry(0.08, 0.36, 0.036), words, [0, 0.62, 0]);
        put(new CylinderGeometry(0.1, 0.1, 0.03, 12).rotateX(Math.PI / 2), board, [0, 0.84, 0]);
    }
}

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

function addMarquee(put: Put): void {
    put(new BoxGeometry(0.62, 0.12, 0.26), '#efe0b0', [0, 0.46, 0.13]);
    put(new BoxGeometry(0.64, 0.03, 0.28), RED, [0, 0.4, 0.13]);
    put(new BoxGeometry(0.5, 0.16, 0.03), '#2f3f5a', [0, 0.62, 0.05]);
}

function addTownSquare(pieces: Pieces): void {
    const flag = pieces.group(0.35, -13.6);
    flag(new CylinderGeometry(0.012, 0.02, 2.1, 6), WHITE, [0, 1.05, 0]);
    flag(new BoxGeometry(0.34, 0.2, 0.01), '#b23a3f', [0.18, 1.96, 0]);
    flag(new BoxGeometry(0.14, 0.11, 0.014), '#2f4377', [0.08, 2, 0]);
    // The two old French army guns that have stood here since the park opened.
    for (const x of [-0.25, 0.95]) {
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

// The Red Wagon Inn's halls, behind the fronts that it turns to the hub.
const INN = [7.3, -24.8, 3.95, -26.4, 4.5, -28.1, 5.1, -29.2, 5.1, -30.5, 6.6, -30.3, 7.9, -26.4];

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

const SHADES = ['#3f6fa8', '#e2bd45', '#4f8f63', '#d8d3c4', '#c8503e'];

export function createOldStreet(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true });
    SHOPS.forEach((shops) => addRow(pieces, shops));
    addBacks(pieces);
    addSigns(pieces);
    addGarlands(pieces);
    addLampPosts(pieces);
    addMarquee(pieces.group(1.13, -18.25, 1, { turn: -Math.PI / 2 }));
    addTownSquare(pieces);
    addStreetRails(pieces.group(0, 0));
    addInn(pieces);
    addPlazaPavilion(pieces.group(-3.4, -27.6, 1, { turn: 0.55 }));
    addTables(pieces, [-2.9, -29.6], 9, SHADES);
    addTables(pieces, [3.5, -29.4], 10, SHADES);
    return pieces.build(uniforms);
}
