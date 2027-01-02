import { BoxGeometry } from 'three';

import type { Flat } from '../map/types';
import { addGalaxyRoofs } from './galaxy-roofs';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';

const [TAN, MAROON, WHITE, BLUE] = ['#c9b896', '#8a4f55', '#c3c8c9', '#8fb0ba'];
// The yard is laid out at a slant, with everything running one way or across it.
const [ALONG, ACROSS] = [-Math.PI / 4, Math.PI / 4];
const CONTAINER = 0.34;

type Crate = readonly [
    ...at: readonly [x: number, z: number],
    ...size: readonly [long: number, deep: number, high: number],
    turn: number,
    colour: string,
];

// Containers and sheds behind the Millennium Falcon, where the aerial photograph shows them.
export const YARD: readonly Crate[] = [
    [-13.95, -67, 0.56, 0.22, CONTAINER, ALONG, TAN],
    [-13.52, -66.57, 0.56, 0.22, CONTAINER, ALONG, TAN],
    [-13.33, -65.97, 0.5, 0.22, CONTAINER, ACROSS, TAN],
    [-13.7, -65.6, 0.5, 0.22, CONTAINER, ACROSS, TAN],
    [-14.8, -66.72, 0.5, 0.2, CONTAINER, ACROSS, TAN],
    [-14.62, -66.3, 1.1, 0.52, 0.55, ACROSS, MAROON],
    [-15.1, -65.72, 0.45, 0.2, CONTAINER, ALONG, TAN],
    [-15.75, -64.95, 1.2, 0.46, 0.5, ACROSS, TAN],
    [-16.35, -64.5, 0.6, 0.24, CONTAINER, ALONG, TAN],
    [-15.9, -64.02, 0.6, 0.24, CONTAINER, ALONG, TAN],
    [-15.3, -64.4, 0.54, 0.25, CONTAINER, ACROSS, TAN],
    [-14.82, -63.9, 1.05, 0.44, 0.4, ALONG, WHITE],
    [-14.28, -63.36, 0.5, 0.24, CONTAINER, ACROSS, TAN],
    [-12.45, -67.55, 0.85, 0.58, 0.4, ALONG, BLUE],
];

// How the building of Rise of the Resistance lies, and the top of its roof.
const [LIE, ROOF] = [0.533, 2.125];
const ROOF_UNITS: readonly (readonly [x: number, z: number, long: number, deep: number])[] = [
    [-39.5, -61.35, 1.1, 0.4],
    [-36.15, -63.7, 1.2, 0.4],
    [-35.05, -63.3, 1, 0.32],
    [-35.35, -64.4, 1.3, 0.24],
    [-33.9, -61.65, 1.2, 0.4],
    [-33.95, -64.75, 0.75, 1.2],
    [-32.25, -65.6, 1.3, 0.4],
    [-37.2, -60.4, 0.24, 2.6],
    [-35.3, -61, 0.2, 3],
];

function addRiseRoof(put: Put): void {
    for (const [x, z, long, deep] of ROOF_UNITS)
        put(new BoxGeometry(long, 0.16, deep), WHITE, [x, ROOF + 0.08, z], (unit) => {
            unit.rotation.y = LIE;
        });
    put(new BoxGeometry(12.4, 0.12, 0.1), '#a5604e', [-35.65, ROOF + 0.02, -64.65], (edge) => {
        edge.rotation.y = LIE;
    });
}

export function addSpireYard(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z, long, deep, high, turn, colour] of YARD)
        put(new BoxGeometry(long, high, deep), colour, [x, high / 2, z], (box) => {
            box.rotation.y = turn;
        });
    addRiseRoof(put);
    addGalaxyRoofs(pieces);
}

export const yardFootprints = (): readonly Flat[] =>
    YARD.map(([x, z, long, deep, , turn]) =>
        placed({ x, z, turn }, [
            [-long / 2, -deep / 2],
            [long / 2, -deep / 2],
            [long / 2, deep / 2],
            [-long / 2, deep / 2],
        ]),
    );
