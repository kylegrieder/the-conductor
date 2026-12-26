import { ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox } from './boxes';
import { addTower, type Tower } from './hotel-tower';
import { around, type Pieces } from './pieces';
import { addGazebo, addParasol, addSlideTower } from './pool-deck';
import { slopes } from './shapes';

const PALE = '#e6dfd0';
const GLASS = '#1d3f63';
const FRAME = '#6f9cc0';
const BLUE = '#6fa3c8';
const ROOF = '#cfccc3';

const BLUE_TOWER = { glass: GLASS, frame: FRAME, ends: PALE, crown: BLUE } as const;
const VILLAS = { glass: '#33505f', frame: '#e9e6dc', ends: '#f1eee6', crown: '#d99a3c' } as const;
const SOUTHWARDS = Math.PI / 2;

export const HOTEL_TOWERS: readonly (Tower & { readonly name: string })[] = [
    {
        ...BLUE_TOWER,
        name: 'Adventure',
        ...{ x: -66.98, z: 6.1, turn: SOUTHWARDS },
        ...{ length: 7.9, height: 4.7, depth: 1.95, floors: 11, bays: 12 },
    },
    {
        ...BLUE_TOWER,
        name: 'Fantasy',
        ...{ x: -73.4, z: -0.3, turn: 0 },
        ...{ length: 7.8, height: 4.7, depth: 2.2, floors: 11, bays: 12 },
    },
    {
        ...BLUE_TOWER,
        name: 'Frontier',
        ...{ x: -72.62, z: 16.88, turn: 0 },
        ...{ length: 9, height: 5.5, depth: 1.9, floors: 13, bays: 14 },
    },
    {
        ...VILLAS,
        name: 'Villas',
        ...{ x: -80.2, z: 14.05, turn: 0 },
        ...{ length: 6.4, height: 5.1, depth: 1.95, floors: 12, bays: 13 },
    },
    {
        ...VILLAS,
        name: 'Villas wing',
        ...{ x: -78.66, z: 10.72, turn: SOUTHWARDS },
        ...{ length: 4.4, height: 4.3, depth: 2.05, floors: 10, bays: 9 },
    },
];

// The upright red frame round one bay of the villas, and warm panels among their windows.
function addVillaPanels(pieces: Pieces): void {
    const put = pieces.group(-80.2, 14.05);
    for (const x of [1.42, 2.12]) {
        addBox(put, '#a8452f', [x - 0.05, x + 0.05], [0, 5.3], [-1.07, 1.07]);
    }
    addBox(put, '#a8452f', [1.47, 2.07], [5.21, 5.31], [-1.07, 1.07]);
    for (let i = 0; i < 22; i++) {
        const [x, floor] = [-2.72 + ((i * 7) % 12) * 0.34, (i * 5) % 11];
        const up = 0.12 + floor * 0.425;
        const colour = i % 3 ? '#e0a93c' : '#d5683a';
        addBox(put, colour, [x, x + 0.09], [up, up + 0.24], [-0.93, 0.93]);
    }
}

// The meeting halls with cars on their roof, and the tented rotunda at their eastern end.
function addHalls(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#d9cfba', [-84.1, -78.5], [0, 1.15], [-11.05, 3.4], 1);
    addBox(put, '#62646a', [-83.95, -78.65], [1.15, 1.17], [-10.9, 3.25]);
    for (const [x, z, wide, deep] of [
        [-81.3, -11.02, 5.6, 0.06],
        [-81.3, 3.37, 5.6, 0.06],
        [-84.07, -3.8, 0.06, 14.4],
        [-78.53, -3.8, 0.06, 14.4],
    ] as const) {
        addBox(put, PALE, [x - wide / 2, x + wide / 2], [1.1, 1.29], [z - deep / 2, z + deep / 2]);
    }
    addBox(put, '#dcd3c0', [-83.8, -77.2], [0, 0.95], [3.42, 7.9], 1);
    addBox(put, ROOF, [-83.7, -77.3], [0.95, 0.98], [3.52, 7.8]);
    addBox(put, '#d3c8b2', [-77.2, -75.95], [0, 0.8], [1.9, 7.4], 1);
    addBox(put, ROOF, [-77.12, -76.03], [0.8, 0.83], [1.98, 7.3]);
    const tent = pieces.group(-75.3, 6.3);
    tent(new CylinderGeometry(0.86, 0.86, 0.62, 12), '#d8c6a4', [0, 0.31, 0]);
    tent(new ConeGeometry(1.08, 0.34, 12), '#7a2b2c', [0, 0.79, 0]);
    tent(new CylinderGeometry(0.4, 0.42, 0.22, 12), '#d8c6a4', [0, 0.92, 0]);
    tent(new ConeGeometry(0.55, 0.36, 12), '#7a2b2c', [0, 1.21, 0]);
}

// The lobby, and the wide canopy that cars draw up beneath.
function addLobby(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#e4dccb', [-72.3, -69.3], [0, 0.7], [-3.75, -1.5], 1);
    addBox(put, BLUE, [-72.36, -69.24], [0.7, 0.78], [-3.81, -1.44]);
    addBox(put, '#eeeae0', [-75.6, -72.37], [0.6, 0.72], [-3.95, -1.52]);
    for (const x of [-75.3, -74.1, -72.9]) {
        for (const z of [-3.7, -1.8]) {
            put(new CylinderGeometry(0.05, 0.05, 0.6, 8, 1, true), '#c3c8cc', [x, 0.3, z]);
        }
    }
}

function addGardens(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    // The thatched bar beside the pools
    addBox(put, '#7d5c3c', [-71.1, -69.25], [0, 0.42], [7, 9.5], 1);
    put(slopes(2.3, 0.62, 2.95, 0.3), '#8a7350', [-70.18, 0.73, 8.25]);
    addGazebo(pieces, -68, 12.8);
    addSlideTower(pieces, {
        ...{ x: -74.35, z: 8.45, turn: 0.2, base: 0, height: 1.05 },
        colours: ['#e8a13a', '#5fb0b7'],
        frame: '#4a6c86',
    });
    const spots = [
        [-73.4, 5.1],
        [-72.9, 4.7],
        [-73.6, 4.4],
        [-71.5, 6.7],
        [-71.9, 7.3],
        [-71.8, 8.2],
        [-72, 9],
        [-75.5, 9.6],
        [-75.4, 10.4],
        [-74.6, 11.1],
        [-73.6, 11.2],
        [-72.5, 10.9],
        [-81.9, 11.5],
        [-81, 11.6],
        [-80.4, 11.5],
    ] as const;
    spots.forEach(([x, z], i) => addParasol(put, x, z, i % 2 ? '#f1ede2' : '#3f86bd'));
    around(5, (_, i) => {
        const x = -75.9 + i * 0.52;
        addBox(put, '#f1ede2', [x - 0.18, x + 0.18], [0, 0.3], [11.9, 12.2]);
        put(slopes(0.44, 0.13, 0.38, 0), BLUE, [x, 0.365, 12.05]);
    });
}

export function addDisneylandHotel(pieces: Pieces): void {
    HOTEL_TOWERS.forEach((tower) => addTower(pieces, tower));
    addVillaPanels(pieces);
    addHalls(pieces);
    addLobby(pieces);
    addGardens(pieces);
}

const box = (x0: number, x1: number, z0: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];

export const disneylandHotelFootprints = (): readonly Flat[] => [
    ...HOTEL_TOWERS.map(({ x, z, turn, length, depth }) => {
        const [wide, deep] = turn ? [depth / 2, length / 2] : [length / 2, depth / 2];
        return box(x - wide, x + wide, z - deep, z + deep);
    }),
    box(-84.1, -78.5, -11.05, 3.4),
    box(-83.8, -75.95, 1.9, 7.9),
    box(-76.2, -74.4, 5.4, 7.2),
    box(-72.3, -69.3, -3.75, -1.5),
    box(-71.1, -69.25, 7, 9.5),
];
