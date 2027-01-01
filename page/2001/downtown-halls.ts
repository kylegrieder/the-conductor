import { CylinderGeometry, SphereGeometry } from 'three';

import { WALL } from '../scene/architecture';
import { addWords } from '../scene/block-letters';
import { addBox, rectangle } from '../scene/boxes';
import { alongWall, GLASS, type Spot } from '../scene/downtown-fronts';
import { addBlockHouse } from '../scene/flat-roofs';
import type { Pieces } from '../scene/pieces';
import { band } from '../scene/shapes';
import { CINEMA } from './solid';

const [CREAM, TAN, TEAL, DARK] = ['#ece6d6', '#c9b183', '#3f9c98', '#3b3f45'];

// A fluted pylon with a stepped top, like the cinemas of the 1930s.
function addPylon(pieces: Pieces, x: number, z: number, high: number): void {
    const put = pieces.group(x, z, 1, { turn: Math.PI });
    addBox(put, CREAM, [-0.3, 0.3], [0, high - 0.2], [-0.2, 0.12]);
    addBox(put, CREAM, [-0.22, 0.22], [high - 0.2, high - 0.08], [-0.16, 0.1]);
    addBox(put, DARK, [-0.13, 0.13], [high - 0.24, high], [-0.12, 0.13]);
    addBox(put, DARK, [-0.15, 0.15], [0.04, 0.72], [0, 0.125]);
    for (const side of [-0.24, 0.24])
        addBox(put, TEAL, [side - 0.025, side + 0.025], [0, high - 0.3], [0, 0.15]);
}

// Twelve screens in one big tan hall, with its foyer on the street.
export function addCinema(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const { x, z, foyer } = CINEMA;
    const [west, east] = x;
    addBlockHouse(put, {
        ...{ outline: rectangle(x, [foyer, z[1]]), high: 1.55, wall: TAN },
        ...{ roof: '#cfcabb', rim: '#a8905f', windows: WALL.ribs },
    });
    addBlockHouse(put, {
        ...{ outline: rectangle([west + 0.5, east], [z[0], foyer]), high: 0.98, wall: CREAM },
        ...{ roof: '#bdb7a8', rim: TEAL },
    });
    const front = alongWall(pieces, [east, z[0]], [west + 0.5, z[0]]);
    const half = front.half - 0.1;
    addBox(front.put, GLASS, [-half, half], [0.03, 0.42], [-0.02, 0.02]);
    addBox(front.put, '#8c3a34', [-half, half], [0.44, 0.52], [-0.02, 0.24]);
    addBox(front.put, '#f2d79a', [-half, half], [0.425, 0.44], [0.02, 0.22], WALL.neon);
    for (const at of [-3.1, -1, 1, 3.1]) {
        addBox(front.put, '#7c3f6a', [at - 0.5, at + 0.5], [0.6, 0.88], [-0.02, 0.03]);
        addBox(front.put, TEAL, [at - 0.54, at + 0.54], [0.56, 0.6], [-0.02, 0.05]);
    }
    for (const at of [east - 0.4, east - 3, west + 3.1, west + 0.9])
        addPylon(pieces, at, z[0], 1.5);
    const middle = { x: (east + west + 0.5) / 2, z: z[0], turn: Math.PI, out: 0.1 };
    addBox(front.put, '#23242a', [-0.66, 0.66], [0.96, 1.42], [-0.04, 0.09]);
    addWords(pieces, middle, 'AMC', {
        gap: 0.36,
        base: 1.03,
        height: 0.32,
        colour: '#e8402e',
        glow: true,
    });
    addRoofPlant(pieces);
}

function addRoofPlant(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const [west] = CINEMA.x;
    for (let i = 0; i < 12; i++) {
        const [x, z] = [west + 1.1 + (i % 6) * 1.35, i < 6 ? 6.3 : 10];
        addBox(put, '#b3b3ab', [x - 0.24, x + 0.24], [1.55, 1.72], [z - 0.17, z + 0.17]);
    }
}

const HALL = { west: -63.05, east: -58.3, north: -3.75, south: 0.35 } as const;
const [BRICK, STONE, SILVER] = ['#96604c', '#e2dbc8', '#b9c3c8'];

// Brick piers between cream reliefs of athletes, over green awnings.
function addHallSide(pieces: Pieces, from: Spot, to: Spot): void {
    const { put, half } = alongWall(pieces, from, to);
    const bays = Math.round((half * 2) / 0.72);
    const wide = (half * 2) / bays;
    for (let i = 0; i <= bays; i++) {
        const x = -half + i * wide;
        addBox(put, BRICK, [x - 0.08, x + 0.08], [0, 1.2], [-0.04, 0.08]);
        addBox(put, STONE, [x - 0.1, x + 0.1], [1.2, 1.25], [-0.06, 0.1]);
        if (i === bays) continue;
        const [a, b] = [x + 0.08, x + wide - 0.08];
        addBox(put, GLASS, [a, b], [0.03, 0.36], [-0.02, 0.015]);
        addBox(put, '#1f6a4e', [a, b], [0.38, 0.47], [-0.02, 0.18]);
        addBox(put, STONE, [a, b], [0.52, 1.02], [-0.02, 0.02]);
        addBox(put, '#cdc5b0', [a + 0.1, b - 0.1], [0.62, 0.92], [-0.02, 0.035]);
    }
}

// The hollow silver corner, with a string of red balls down it and the scores running round.
function addHallCorner(pieces: Pieces): void {
    const put = pieces.group(HALL.east, HALL.south, 1, { turn: Math.PI / 4 });
    const arc = (y: number, out: number) =>
        Array.from({ length: 11 }, (_, i) => {
            const share = i / 5 - 1;
            return [share * 0.72, y, out + share * share * 0.16];
        });
    put(band(arc(0, 0.06), arc(1.62, 0.06)), SILVER, [0, 0, 0]);
    put(band(arc(1.62, 0.06), arc(1.62, -0.06)), '#dfe5e7', [0, 0, 0]);
    put(band(arc(1.62, -0.06), arc(0, -0.06)), SILVER, [0, 0, 0]);
    put(band(arc(0.56, 0.1), arc(0.63, 0.1)), '#e5392c', [0, 0, 0], undefined, WALL.neon);
    addBox(put, '#a85f48', [-0.3, 0.3], [0, 0.48], [-0.02, 0.1]);
    addBox(put, GLASS, [-0.22, 0.22], [0.04, 0.4], [0, 0.115]);
    for (let i = 0; i < 6; i++) {
        const ball = new SphereGeometry(0.065, 10, 7).scale(1, i % 2 ? 0.75 : 1, 1);
        put(ball, '#b8442f', [0, 0.78 + i * 0.145, 0.14]);
    }
    put(new CylinderGeometry(0.008, 0.008, 1.1, 4), DARK, [0, 1.25, 0.14]);
}

// ESPN Zone, in the hall that was later refaced in white.
export function addSportsZone(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const { west, east, north, south } = HALL;
    addBlockHouse(put, {
        ...{ outline: rectangle([west, east], [north, south]), high: 1.12, wall: BRICK },
        ...{ roof: '#b9b4a8', rim: STONE },
    });
    addBox(put, BRICK, [-64.3, west + 0.02], [0, 0.6], [-2.7, -0.7]);
    addHallSide(pieces, [west, south], [east, south]);
    addHallSide(pieces, [east, south], [east, north]);
    addHallCorner(pieces);
    const sign = { x: west + 1.9, z: south, turn: 0, out: 0.12 };
    const board = pieces.group(sign.x, sign.z);
    addBox(board, '#23242a', [-0.84, 0.84], [1.14, 1.4], [0, 0.1]);
    for (const [words, across, colour] of [
        ['ESPN', -0.4, '#f4f2ec'],
        ['ZONE', 0.4, '#e5392c'],
    ] as const)
        addWords(pieces, { ...sign, across }, words, {
            gap: 0.18,
            base: 1.18,
            height: 0.18,
            colour,
            glow: true,
        });
}
