import { BoxGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addRailing } from './front-details';
import { placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { prow, slopes } from './shapes';
import { addBeam } from './treehouse';

const TIMBER = '#8a6a45';
const DARK = '#5a4633';
const OLIVE = '#7f7f5c';
const OCHRE = '#b08a4c';
const TIN = '#8f887c';
const RUST = '#85614d';
const THATCH = '#857a62';
const SIDES = [-1, 1] as const;

// The boathouse faces the path to the north, with its dock behind it on the river.
const HOUSE = { x: -9.7, z: -25.62, turn: -2.79 } as const;

export const BOATHOUSE_FOOTPRINT: Flat = placed(HOUSE, [
    [-1.5, -0.45],
    [1.5, -0.45],
    [1.5, 0.45],
    [-1.5, 0.45],
]);

// Each launch lies on the river, pointing along its turn.
export const LAUNCHES = [
    [-8.6, -25.02, 1.9],
    [-10.35, -23.35, 0.05],
    [-13.4, -20.1, -0.75],
] as const;

export const FALLS = { x: -6.98, z: -18.9, turn: -1.25 } as const;

function addStorey(put: Put): void {
    put(new BoxGeometry(3, 0.05, 1), DARK, [0, 0.03, 0]);
    put(new BoxGeometry(2.5, 0.42, 0.5), '#6d563d', [0, 0.24, -0.12], undefined, WALL.planks);
    put(new BoxGeometry(2.9, 0.05, 0.98), TIMBER, [0, 0.46, 0]);
    put(new BoxGeometry(2.5, 0.34, 0.6), OLIVE, [0, 0.64, -0.06], undefined, WALL.planks);
    for (const z of [-0.46, 0.46]) {
        addRailing(put, TIMBER, [0, 0.49, z], 2.86);
        for (let i = 0; i <= 8; i++) {
            const x = (i / 8 - 0.5) * 2.86;
            put(new BoxGeometry(0.035, 0.86, 0.035), DARK, [x, 0.44, z]);
            if (i === 8 || i % 2) continue;
            for (const side of SIDES) {
                const at = [x + 0.18, 0.34, z] as const;
                put(new BoxGeometry(0.4, 0.022, 0.02), OCHRE, at, (brace) => {
                    brace.rotation.z = side * 0.5;
                });
            }
        }
    }
}

// Roofs of rusty and grey tin, none of them quite matching.
function addRoofs(put: Put): void {
    for (const [x, wide, deep, up, colour] of [
        [-1.05, 0.95, 1.16, 0.86, RUST],
        [-0.3, 0.75, 1.24, 0.9, TIN],
        [0.95, 1.1, 1.16, 0.86, TIN],
    ] as const) {
        const roof = prow(deep, 0.24, wide, 1.03).rotateY(Math.PI / 2);
        put(roof, colour, [x, up, 0]);
        const patch = new BoxGeometry(wide * 0.3, 0.012, deep * 0.5);
        const other = colour === TIN ? RUST : TIN;
        put(patch, other, [x + wide * 0.12, up + 0.15, deep * 0.24], (sheet) => {
            sheet.rotation.x = 0.4;
        });
    }
    // A thatched skirt over the way in, and the stand for strollers beside it
    put(slopes(0.9, 0.16, 0.4, 0.6), THATCH, [0.42, 0.5, 0.6]);
    put(slopes(0.95, 0.24, 0.8, 0.3), THATCH, [-1.17, 0.52, 0.62]);
    for (const x of [-1.55, -0.8]) {
        put(new BoxGeometry(0.03, 0.42, 0.03), DARK, [x, 0.21, 0.92]);
    }
    put(new BoxGeometry(0.5, 0.36, 0.5), TIMBER, [1.36, 0.18, -0.5], undefined, WALL.planks);
    put(slopes(0.7, 0.3, 0.7, 0.1), '#7b7059', [1.36, 0.51, -0.5]);
}

function addLookout(put: Put): void {
    const [x, z] = [0.42, 0.3];
    put(new BoxGeometry(0.46, 0.75, 0.42), OLIVE, [x, 0.84, z], undefined, WALL.planks);
    put(new BoxGeometry(0.52, 0.05, 0.48), OCHRE, [x, 0.98, z]);
    for (const side of SIDES) {
        for (const back of SIDES) {
            const at = [x + side * 0.21, 1.1, z + back * 0.19] as const;
            put(new BoxGeometry(0.04, 0.26, 0.04), OCHRE, at);
        }
        put(new BoxGeometry(0.12, 0.2, 0.02), '#7a3f2e', [x + side * 0.11, 1.1, z + 0.225]);
        put(new BoxGeometry(0.02, 0.2, 0.26), '#7a3f2e', [x + side * 0.245, 1.1, z]);
    }
    put(slopes(0.68, 0.3, 0.64, 0.1), RUST, [x, 1.37, z]);
    put(new BoxGeometry(0.03, 0.12, 0.03), DARK, [x, 1.56, z]);
    // The name board, in cream letters on dark green
    put(new BoxGeometry(0.72, 0.15, 0.03), '#34493a', [x, 0.72, z + 0.25]);
    for (let i = 0; i < 11; i++) {
        if (i === 6) continue;
        const at = [x + (i - 5) * 0.055, 0.72, z + 0.27] as const;
        put(new BoxGeometry(0.03, 0.07, 0.01), '#efe3c2', at);
    }
}

function addDock(put: Put): void {
    put(new BoxGeometry(2.9, 0.05, 0.3), '#6f6254', [0, 0.06, -0.6]);
    for (let i = 0; i < 9; i++) {
        const x = (i / 8 - 0.5) * 2.8;
        put(new CylinderGeometry(0.028, 0.028, 0.2, 6), '#857866', [x, 0.09, -0.75]);
        if (i % 4) continue;
        put(new CylinderGeometry(0.01, 0.014, 0.4, 5), '#3c3a36', [x, 0.24, -0.72]);
        put(new CylinderGeometry(0.03, 0.02, 0.05, 6), '#f6efd8', [x, 0.46, -0.72]);
    }
}

function addLaunch(put: Put, waterline: string): void {
    const hull = (wide: number, tall: number, colour: string, y: number) => {
        put(new BoxGeometry(wide, tall, 0.56), colour, [0, y, -0.06]);
        const bow = new CylinderGeometry(wide / 2, wide / 2, tall, 3, 1).scale(1, 1, 1.4);
        put(bow, colour, [0, y, 0.24]);
    };
    hull(0.27, 0.05, waterline, 0.045);
    hull(0.3, 0.09, '#d6ccb4', 0.11);
    put(new BoxGeometry(0.22, 0.02, 0.6), '#7d6a52', [0, 0.16, -0.04]);
    put(new BoxGeometry(0.32, 0.02, 0.8), '#b5a384', [0, 0.36, -0.02]);
    put(new BoxGeometry(0.2, 0.025, 0.76), '#c2b294', [0, 0.375, -0.02]);
    for (const side of SIDES) {
        for (const z of [-0.36, 0, 0.3]) {
            put(new BoxGeometry(0.012, 0.24, 0.012), '#7a3d30', [side * 0.13, 0.25, z]);
        }
    }
    put(new CylinderGeometry(0.03, 0.035, 0.36, 8), '#7a3d30', [0, 0.34, 0.06]);
    put(new CylinderGeometry(0.045, 0.03, 0.03, 8), '#7a3d30', [0, 0.53, 0.06]);
}

// A ledge of rock with water that breaks up as it pours off.
function addFalls(put: Put): void {
    const rock = ['#9a8568', '#a8927a', '#8b775c'] as const;
    for (const [x, y, z, size, i] of [
        [-0.42, 0.2, -0.08, 0.32, 0],
        [0.44, 0.2, -0.05, 0.34, 1],
        [0, 0.24, -0.32, 0.4, 2],
        [-0.28, 0.45, -0.24, 0.24, 1],
        [0.3, 0.46, -0.26, 0.26, 0],
    ] as const) {
        const stone = new DodecahedronGeometry(size).scale(1.15, 1, 0.9);
        put(stone, rock[i], [x, y, z]);
    }
    put(new BoxGeometry(0.22, 0.02, 0.16), '#a9cdd3', [0, 0.6, -0.01]);
    // Strands of different lengths, with a step of rock that parts them half way down
    for (const [x, wide, top, foot, z, colour] of [
        [-0.105, 0.05, 0.6, 0.3, 0.06, '#dbe8ea'],
        [-0.05, 0.06, 0.61, 0.02, 0.085, '#c3dce0'],
        [0.015, 0.05, 0.61, 0.34, 0.075, '#eef5f5'],
        [0.07, 0.055, 0.6, 0.02, 0.09, '#d3e4e7'],
        [0.12, 0.035, 0.58, 0.22, 0.06, '#c3dce0'],
        [-0.13, 0.045, 0.27, 0.02, 0.13, '#eef5f5'],
        [0.01, 0.045, 0.3, 0.02, 0.14, '#dbe8ea'],
    ] as const) {
        put(new BoxGeometry(wide, top - foot, 0.025), colour, [x, (top + foot) / 2, z]);
    }
    for (const [x, y] of [
        [-0.13, 0.27],
        [0.015, 0.31],
        [0.16, 0.2],
    ] as const) {
        put(new DodecahedronGeometry(0.055).scale(1.3, 0.6, 1), rock[2], [x, y, 0.08]);
    }
    around(5, (_, i) => {
        const at = [(i - 2) * 0.065, 0.04, 0.16] as const;
        put(new ConeGeometry(0.05, 0.05, 6), '#e6f0f1', at);
    });
}

export function addJungleCruise(pieces: Pieces): void {
    const { x, z, turn } = HOUSE;
    const house = pieces.group(x, z, 1, { turn });
    addStorey(house);
    addRoofs(house);
    addLookout(house);
    addDock(house);
    addBeam(house, DARK, [1.62, 0, 0.3], [1.62, 0.55, 0.3], 0.02);
    LAUNCHES.forEach(([bx, bz, way], i) => {
        const waterline = ['#8c4034', '#3f6a58', '#a8803c'][i] ?? RUST;
        addLaunch(pieces.group(bx, bz, 1, { turn: way }), waterline);
    });
    addFalls(pieces.group(FALLS.x, FALLS.z, 1, { turn: FALLS.turn }));
}
