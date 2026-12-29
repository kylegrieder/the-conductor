import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { extent, points } from '../scene/outline';
import type { Pieces, Put } from '../scene/pieces';
import { addTimber } from '../scene/timber';
import type { OldPark } from './old-park';
import type { Hang, Signs } from './signs';
import { looksAt, sidesOf, slab, type Side } from './solids';

const [WHITE, ROOF, WALL, GLASS] = ['#f3f1ea', '#dedcd4', '#e2d8c4', '#33505c'];
const [LOUVRE, MAST, RED, GOLD] = ['#9aa3a6', '#efe2a4', '#c8322f', '#dba93a'];
// Speckled tiles, which look like this from a few steps away.
const TILES = ['#e2dac8', '#d5d3cc', '#ddd2be', '#cfd3d1', '#e6ddcc'];
const BALLS = [RED, '#2f7fa8', GOLD, '#3f8f63', '#e07a3a'];
const [STEEL, NIGHT] = ['#c3cacd', '#3a4850'];
const PLAZA = [12, -33.3] as const;
const [LOW, BOX, DRUM] = [0.5, 0.82, 0.94];

// Each group of halls: a box towards the hub, a round theatre, and a box at the far end.
interface Halls {
    readonly near: Flat;
    readonly far: Flat;
    readonly drum: readonly [x: number, z: number, radius: number];
    readonly dress: (put: Put, hang: Hang) => void;
    readonly clad: (put: Put, length: number, seed: number) => void;
}

function addCircarama(put: Put, hang: Hang): void {
    put(new BoxGeometry(1.24, 0.3, 0.04), STEEL, [0, 0.6, 0.38]);
    const look = { board: '#f6f3ea', ink: '#2a2a2c', face: 'plain' } as const;
    hang('American Motors presents\nCIRCARAMA', look, [1.2, 0.27], [0, 0.6, 0.405]);
}

// The maker's board in the shape of its initial, over a frame like a molecule.
function addChemistry(put: Put, hang: Hang): void {
    const ring = [
        [-0.62, 0.5],
        [-0.3, 0.68],
        [0.42, 0.68],
        [0.72, 0.5],
        [0.46, 0.3],
        [-0.28, 0.3],
    ] as const;
    ring.forEach(([x, y], i) => {
        const [nx, ny] = ring[(i + 1) % ring.length] ?? [x, y];
        addTimber(put, STEEL, [x, y, 0.36], [nx, ny, 0.36], 0.02);
        put(new SphereGeometry(0.045, 10, 7), BALLS[i % BALLS.length] ?? RED, [x, y, 0.37]);
    });
    put(new BoxGeometry(0.92, 0.2, 0.02), NIGHT, [0.05, 0.49, 0.355]);
    const script = { board: NIGHT, ink: '#f0b8ae', face: 'script' } as const;
    hang('Hall of Chemistry', script, [0.9, 0.18], [0.05, 0.49, 0.368]);
    put(new BoxGeometry(0.5, 0.2, 0.03), '#f1ede2', [-0.4, 0.7, 0.385]);
    const maker = { board: RED, ink: '#f6f3ea' } as const;
    hang('MONSANTO\nCHEMICALS - PLASTICS', maker, [0.47, 0.17], [-0.4, 0.7, 0.403]);
}

const HALLS: readonly [north: Halls, south: Halls] = [
    {
        near: [9.44, -33.78, 7.56, -35.03, 9.47, -37.37, 10.9, -35.6],
        far: [13.26, -38.04, 13.66, -38.51, 16.42, -35.96, 14.95, -34.41, 13.3, -35.7],
        drum: [12.1, -36.4, 1.75],
        dress: addCircarama,
        clad: addPanels,
    },
    {
        near: [7.65, -31.03, 9.22, -32.55, 10.6, -31, 9.69, -28.77],
        far: [14.23, -31.44, 14.83, -31.83, 16.51, -30.22, 13.66, -27.53, 13, -28.6],
        drum: [12.1, -30.05, 1.75],
        dress: addChemistry,
        clad: addMosaic,
    },
];

// An open front in a thick white frame, with grey louvres set back inside it.
function addFrame(put: Put, length: number): void {
    put(new BoxGeometry(length - 0.2, BOX - 0.14, 0.03), GLASS, [0, BOX / 2, 0.02]);
    put(new BoxGeometry(length + 0.12, 0.12, 0.42), WHITE, [0, BOX, 0.16]);
    for (const side of [-1, 1])
        put(new BoxGeometry(0.12, BOX, 0.42), WHITE, [side * (length / 2), BOX / 2, 0.16]);
    const slats = Math.round(length / 0.13);
    for (let i = 1; i < slats; i++)
        put(new BoxGeometry(0.03, 0.3, 0.1), LOUVRE, [(i / slats - 0.5) * length, 0.61, 0.09]);
}

// Monsanto's walls were dark speckled mosaic between bright metal fins.
function addMosaic(put: Put, length: number, seed: number): void {
    const bays = Math.max(2, Math.round(length / 0.3));
    for (let i = 0; i <= bays; i++) {
        const x = (i / bays - 0.5) * length;
        put(new BoxGeometry(0.02, BOX - 0.06, 0.06), STEEL, [x, BOX / 2, 0.03]);
        if (i === bays) continue;
        const colour = ['#56534d', '#4c4a46', '#5e5a52'][(i + seed) % 3] ?? '#56534d';
        const middle = [x + length / bays / 2, BOX / 2, 0.01] as const;
        put(new BoxGeometry(length / bays - 0.02, BOX - 0.1, 0.03), colour, middle);
    }
    if (length < 1.4) return;
    // An atom in gold on a dark blue square.
    put(new BoxGeometry(0.46, 0.46, 0.02), '#2f4668', [length * 0.22, 0.52, 0.065]);
    for (const turn of [0, Math.PI / 3, -Math.PI / 3]) {
        const orbit = new TorusGeometry(0.17, 0.008, 4, 20).scale(1, 0.38, 1).rotateZ(turn);
        put(orbit, GOLD, [length * 0.22, 0.52, 0.08]);
    }
}

function addPanels(put: Put, length: number, seed: number): void {
    const panels = Math.max(1, Math.round(length / 0.36));
    for (let i = 0; i < panels; i++) {
        const x = ((i + 0.5) / panels - 0.5) * length;
        const colour = TILES[(i * 2 + seed) % TILES.length] ?? WALL;
        put(new BoxGeometry(length / panels - 0.03, BOX - 0.16, 0.03), colour, [x, BOX / 2, 0.01]);
    }
}

// Dark glass over gold panels towards the plaza, and coloured balls on the plain walls.
function addFarSide(put: Put, side: Side, seed: number): void {
    if (looksAt(side, PLAZA)) {
        const bays = Math.max(1, Math.round(side.length / 0.3));
        put(new BoxGeometry(side.length - 0.08, 0.24, 0.03), GLASS, [0, 0.62, 0.01]);
        for (let i = 0; i < bays; i++)
            put(new BoxGeometry(side.length / bays - 0.03, 0.36, 0.03), i % 2 ? GOLD : '#ead07a', [
                ((i + 0.5) / bays - 0.5) * side.length,
                0.24,
                0.01,
            ]);
        return;
    }
    if (side.length < 1) return;
    for (let i = 0; i < 11; i++)
        put(new SphereGeometry(0.045, 7, 5), BALLS[(i + seed) % BALLS.length] ?? RED, [
            ((i + 0.5) / 11 - 0.5) * side.length * 0.8,
            0.42 + Math.sin(i * 2.3) * 0.2,
            0.03,
        ]);
}

function addBox(pieces: Pieces, outline: Flat, dress: (put: Put, side: Side, i: number) => void) {
    const put = pieces.group(0, 0);
    put(slab(outline, BOX), WALL, [0, 0, 0]);
    put(slab(outline, 0.012), ROOF, [0, BOX, 0]);
    sidesOf(outline).forEach((side, i) => {
        const edge = pieces.group(side.x, side.z, 1, { turn: side.turn });
        edge(new BoxGeometry(side.length + 0.06, 0.07, 0.1), WHITE, [0, BOX, 0]);
        dress(edge, side, i);
    });
}

function addDrum(pieces: Pieces, [x, z, radius]: Halls['drum']): void {
    const put = pieces.group(x, z);
    put(new CylinderGeometry(radius, radius, DRUM, 40), WHITE, [0, DRUM / 2, 0]);
    put(new CylinderGeometry(radius * 0.4, radius * 1.03, 0.1, 40), ROOF, [0, DRUM + 0.05, 0]);
    put(new CylinderGeometry(radius + 0.04, radius + 0.04, 0.05, 40), LOUVRE, [0, DRUM - 0.1, 0]);
    for (const [dx, dz, size] of [
        [0, 0, 0.34],
        [0.8, 0.3, 0.2],
        [-0.6, -0.7, 0.24],
        [-0.5, 0.8, 0.16],
    ] as const)
        put(new BoxGeometry(size, 0.16, size), '#b9bbb8', [dx, DRUM + 0.12, dz]);
}

// A slim open pylon of crossed rods with a red tip, leaning out over the canopy's edge.
function addMast(put: Put): void {
    const [foot, top] = [0.5, 1.5];
    for (const side of [-1, 1])
        addTimber(put, MAST, [side * 0.07, 0, foot], [side * 0.012, top, foot + 0.1], 0.014);
    for (let i = 0; i < 8; i++) {
        const at = (share: number, way: number) =>
            [way * (0.07 - share * 0.058), share * top, foot + share * 0.1] as const;
        const way = i % 2 ? 1 : -1;
        addTimber(put, MAST, at(i / 8, way), at((i + 1) / 8, -way), 0.009);
    }
    put(new CylinderGeometry(0.004, 0.014, 0.18, 5), RED, [0, top + 0.08, foot + 0.11]);
}

// Set a little inside the boxes at either end, whose walls would otherwise flicker through it.
function drawnIn(outline: Flat): Flat {
    const { x0, x1, z0, z1 } = extent(points(outline));
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    return outline.map((at, i) => (i % 2 ? z : x) + (at - (i % 2 ? z : x)) * 0.985);
}

// The plain far side, with a door and the pipes that nobody was meant to look at.
function addStageDoor(put: Put, length: number, i: number): void {
    put(new BoxGeometry(0.02, LOW, 0.02), LOUVRE, [length / 2 - 0.03, LOW / 2, 0.01]);
    if (i % 2) {
        put(new BoxGeometry(0.2, 0.22, 0.02), '#7f8c90', [0, 0.11, 0.01]);
        put(new BoxGeometry(0.28, 0.02, 0.12), WHITE, [0, 0.25, 0.06]);
    } else put(new BoxGeometry(0.24, 0.1, 0.02), GLASS, [0, 0.36, 0.01]);
}

// The low curved side under a deep canopy, with pennants strung between its masts.
function addCurve(pieces: Pieces, mapped: Flat): void {
    const outline = drawnIn(mapped);
    pieces.group(0, 0)(slab(outline, LOW), WHITE, [0, 0, 0]);
    sidesOf(outline).forEach((side, i) => {
        const put = pieces.group(side.x, side.z, 1, { turn: side.turn });
        if (!looksAt(side, PLAZA) && side.length > 0.4) addStageDoor(put, side.length, i);
        if (!looksAt(side, PLAZA) || side.length > 1.3 || side.length < 0.4) return;
        put(new BoxGeometry(side.length, 0.4, 0.02), GLASS, [0, 0.22, 0.012]);
        put(new BoxGeometry(side.length + 0.16, 0.05, 0.75), WHITE, [0, LOW + 0.05, 0.2]);
        put(new BoxGeometry(side.length + 0.18, 0.06, 0.02), GOLD, [0, LOW + 0.05, 0.585]);
        for (let j = 0; j < 3; j++)
            put(new BoxGeometry(0.014, 0.4, 0.03), WHITE, [
                (j - 1) * side.length * 0.33,
                0.22,
                0.015,
            ]);
        if (i % 2) addMast(put);
        for (let j = 0; j < 4; j++)
            put(new BoxGeometry(0.05, 0.07, 0.006), BALLS[(i + j) % BALLS.length] ?? RED, [
                (j - 1.5) * 0.17,
                1.02 - Math.abs(j - 1.5) * 0.02,
                0.58,
            ]);
    });
}

export function addTomorrowHalls(pieces: Pieces, signs: Signs, park: OldPark): void {
    park.halls.tomorrow.forEach((outline, i) => {
        const halls = HALLS[i];
        if (!halls) return;
        addCurve(pieces, outline);
        addDrum(pieces, halls.drum);
        addBox(pieces, halls.near, (put, side, j) => {
            // Both outlines begin with the side that faces the way in from the hub.
            if (j) return halls.clad(put, side.length, j);
            addFrame(put, side.length);
            halls.dress(put, signs.group(side.x, side.z, { turn: side.turn }));
        });
        addBox(pieces, halls.far, (put, side, j) => addFarSide(put, side, j));
    });
}
