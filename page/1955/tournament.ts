import {
    BoxGeometry,
    BufferGeometry,
    CircleGeometry,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
} from 'three';

import type { Pieces, Put } from '../scene/pieces';
import type { OldPark } from './old-park';
import type { Hang, Signs } from './signs';
import { addPennant, addStripedCone, looksAt, sidesOf, slab, type Side } from './solids';

const [STONE, PARAPET, ROOF, SLATE] = ['#a9a7a2', '#bdbab3', '#d6d3ca', '#4e5a66'];
const [CREAM, OLIVE, RED, GOLD] = ['#f3ead2', '#c9b24a', '#c23a34', '#e0b040'];
const [CANVAS, LATTICE, SCALES] = ['#6f8fae', '#3f5f8c', '#2f6b52'];
const SHIELDS = [RED, '#2f5fa0', '#e9e2cc', '#6a4a8a', '#3f8f63', '#d8803a'];
const COURT = [0.2, -45] as const;
const HIGH = 0.95;

type Pair = readonly [string, string];
interface Entrance {
    readonly wall: Pair;
    readonly tent: Pair;
    readonly ribbon: string;
    readonly words: string;
    // Harlequin diamonds in place of squares.
    readonly diamonds?: true;
    // Where the porch stands, for a ride whose own place would put it under the carrousel's tent.
    readonly porch?: readonly [x: number, z: number];
}
// How each way in was dressed, from photographs of the courtyard's first year.
const ENTRANCES: Readonly<Record<string, Entrance>> = {
    'peter-pan': {
        wall: ['#f1efe6', '#4a7ab0'],
        tent: ['#f1efe6', '#4a7ab0'],
        ribbon: GOLD,
        words: 'Peter Pan',
    },
    'mr-toad': {
        wall: [CREAM, RED],
        diamonds: true,
        tent: [OLIVE, '#e6d58c'],
        ribbon: '#e29aa8',
        words: "Mr. Toad's Wild Ride",
    },
    'snow-white': {
        wall: ['#e08a4a', '#eab4b4'],
        tent: [OLIVE, '#e6d58c'],
        ribbon: '#d98a98',
        words: 'Snow White and her Adventures',
        porch: [-1.84, -44.88],
    },
    'club-theater': {
        wall: [CREAM, RED],
        tent: [CREAM, RED],
        ribbon: '#2f5fa0',
        words: 'Mickey Mouse Club Theater',
    },
};

function addBattlements(put: Put, length: number): void {
    put(new BoxGeometry(length + 0.06, 0.12, 0.08), PARAPET, [0, HIGH, 0]);
    const teeth = Math.floor(length / 0.17);
    for (let i = 0; i < teeth; i++)
        put(new BoxGeometry(0.09, 0.1, 0.08), PARAPET, [
            ((i + 0.5) / teeth - 0.5) * length,
            HIGH + 0.1,
            0,
        ]);
}

const [TOP, EDGE, REACH] = [0.86, 0.56, 0.44];
const onSlope = (x: number, share: number) => [
    x,
    TOP - (TOP - EDGE) * share + 0.008,
    0.02 + REACH * share + 0.004,
];

// Crossed ribbons painted on the canvas, as strips of two triangles each.
function lattice(length: number): BufferGeometry {
    const count = Math.max(3, Math.round(length / 0.22));
    const step = length / count;
    const corners: number[][] = [];
    for (let i = 0; i < count; i++)
        for (const way of [1, -1]) {
            const middle = (i + 0.5) * step - length / 2;
            const [from, to] = [middle - (way * step) / 2, middle + (way * step) / 2];
            const [a, b] = [onSlope(from - 0.018, 0), onSlope(from + 0.018, 0)];
            const [c, d] = [onSlope(to + 0.018, 1), onSlope(to - 0.018, 1)];
            corners.push(a, c, b, a, d, c);
        }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}

// Canvas pitched down from the wall, with a scalloped olive edge hung with shields.
function addCanopy(put: Put, length: number, seed: number): void {
    const [drop, slope] = [TOP - EDGE, Math.hypot(TOP - EDGE, REACH)];
    const middle = [0, (TOP + EDGE) / 2, 0.02 + REACH / 2] as const;
    put(new BoxGeometry(length, 0.014, slope), CANVAS, middle, (cloth) => {
        cloth.rotation.x = Math.atan2(drop, REACH);
    });
    put(lattice(length), LATTICE, [0, 0, 0]);
    put(new BoxGeometry(length, 0.06, 0.012), OLIVE, [0, EDGE - 0.02, REACH + 0.03]);
    put(new BoxGeometry(length, 0.016, 0.018), RED, [0, EDGE + 0.012, REACH + 0.03]);
    const scallops = Math.max(3, Math.round(length / 0.12));
    for (let i = 0; i < scallops; i++) {
        const x = ((i + 0.5) / scallops - 0.5) * length;
        put(new CircleGeometry(0.055, 6, Math.PI, Math.PI), OLIVE, [x, EDGE - 0.05, REACH + 0.034]);
        if (i % 3 === 1) {
            const colour = SHIELDS[(i + seed) % SHIELDS.length] ?? RED;
            put(new CircleGeometry(0.05, 5, Math.PI / 2), colour, [x, EDGE - 0.02, REACH + 0.045]);
        }
    }
    for (let i = 0; i <= Math.round(length / 0.8); i++) {
        const x = (i / Math.max(1, Math.round(length / 0.8)) - 0.5) * (length - 0.06);
        put(new CylinderGeometry(0.014, 0.014, EDGE, 5), CREAM, [x, EDGE / 2, REACH]);
    }
}

function addChequers(put: Put, [width, high]: readonly [number, number], colours: Pair): void {
    const [across, up] = [6, 7];
    put(new BoxGeometry(width, high, 0.34), colours[0], [0, high / 2, 0.17]);
    for (let i = 0; i < across; i++)
        for (let j = i % 2; j < up; j += 2)
            put(new BoxGeometry(width / across, high / up, 0.35), colours[1], [
                ((i + 0.5) / across - 0.5) * width,
                ((j + 0.5) / up) * high,
                0.17,
            ]);
}

function addDiamonds(put: Put, [width, high]: readonly [number, number], colours: Pair): void {
    put(new BoxGeometry(width, high, 0.34), colours[0], [0, high / 2, 0.17]);
    const [across, up] = [6, 5];
    for (let i = 0; i < across; i++)
        for (let j = 0; j < up; j++) {
            const diamond = new BoxGeometry(0.707, 0.707, 0.35).rotateZ(Math.PI / 4);
            put(diamond.scale(width / across, high / up, 1), colours[1], [
                ((i + 0.5) / across - 0.5) * width,
                ((j + 0.5) / up) * high,
                0.17,
            ]);
        }
}

// A square chequered porch under a pointed tent, between two scaled turrets.
function addEntrance(
    put: Put,
    hang: Hang,
    { wall, tent, ribbon, words, diamonds }: Entrance,
): void {
    (diamonds ? addDiamonds : addChequers)(put, [0.72, 1.02], wall);
    put(new BoxGeometry(0.36, 0.42, 0.02), '#2f2a2c', [0, 0.21, 0.35]);
    put(new BoxGeometry(0.76, 0.15, 0.03), ribbon, [0, 0.8, 0.35]);
    put(new BoxGeometry(0.72, 0.1, 0.03), CREAM, [0, 0.8, 0.365]);
    hang(words, { board: CREAM, ink: '#3a2c30' }, [0.7, 0.085], [0, 0.8, 0.382]);
    addStripedCone(put, tent, [0.52, 1, 0.12, 0.44], [0, 0.17], 12);
    addStripedCone(put, tent, [0.44, 1.12, 0.62], [0, 0.17], 12);
    addPennant(put, ribbon, 0, 1.72, 0.17);
    for (const side of [-1, 1]) {
        const x = side * 0.5;
        put(new CylinderGeometry(0.1, 0.11, 0.98, 10), CREAM, [x, 0.49, 0.2]);
        for (const [i, colour] of [GOLD, SCALES, GOLD, SCALES].entries())
            put(new ConeGeometry(0.15 - i * 0.034, 0.2, 10), colour, [x, 1.06 + i * 0.1, 0.2]);
        addPennant(put, side < 0 ? RED : GOLD, x, 1.44, 0.2);
    }
}

// The carrousel's first tent rose in one long curve, in plain stripes from the peak to the edge.
export function addCarrouselTent(put: Put): void {
    const stripes = ['#f1ede2', '#7f9ab4'];
    put(new CylinderGeometry(1.12, 1.15, 0.05, 32), '#cdbda8', [0, 0.025, 0]);
    addStripedCone(put, stripes, [1.24, 0.72, 0.3, 0.72], [0, 0], 32);
    addStripedCone(put, stripes, [0.72, 1.02, 0.34, 0.3], [0, 0], 32);
    addStripedCone(put, stripes, [0.3, 1.36, 0.42, 0.03], [0, 0], 32);
    addStripedCone(put, ['#3f5f8c', CREAM], [1.24, 0.63, 0.09, 1.24], [0, 0], 48);
    put(new ConeGeometry(0.06, 0.16, 10), SLATE, [0, 1.82, 0]);
    addPennant(put, RED, 0, 1.88, 0);
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const at = [Math.sin(angle) * 1.16, 0.36, Math.cos(angle) * 1.16] as const;
        put(new CylinderGeometry(0.02, 0.02, 0.72, 6), i % 2 ? CREAM : '#3f5f8c', at);
    }
}

function addVents(put: Put, outline: OldPark['halls']['fantasy'][number], i: number): void {
    const count = outline.length / 2;
    const [x, z] = [0, 1].map(
        (axis) => outline.filter((_, j) => j % 2 === axis).reduce((a, b) => a + b, 0) / count,
    );
    if (x === undefined || z === undefined) return;
    for (let j = 0; j < 6; j++) {
        const along = (j - 2.5) * 0.55;
        const at = [x + along * (i ? -0.56 : 0.58), HIGH + 0.06, z + along * -0.8] as const;
        put(new BoxGeometry(0.16 + (j % 3) * 0.08, 0.12, 0.2), j % 2 ? '#aeaba3' : '#c2bfb6', at);
    }
}

function addTurret(put: Put): void {
    put(new CylinderGeometry(0.15, 0.17, 1.12, 10), STONE, [0, 0.56, 0]);
    put(new CylinderGeometry(0.19, 0.16, 0.08, 10), PARAPET, [0, 1.12, 0]);
    put(new ConeGeometry(0.2, 0.4, 10), SLATE, [0, 1.36, 0]);
}

// The rides' own doors, and buttresses that break up the long stone walls behind.
function addServiceDoors(put: Put, length: number): void {
    const bays = Math.floor(length / 0.8);
    for (let i = 0; i < bays; i++) {
        const x = ((i + 0.5) / bays - 0.5) * length;
        put(new BoxGeometry(0.1, 0.8, 0.07), PARAPET, [x - length / bays / 2, 0.4, 0]);
        if (i % 2) put(new BoxGeometry(0.13, 0.16, 0.02), '#8a8c8a', [x, 0.68, 0.01]);
        else {
            put(new BoxGeometry(0.24, 0.28, 0.02), '#6a5a4a', [x, 0.14, 0.01]);
            put(new BoxGeometry(0.3, 0.03, 0.08), PARAPET, [x, 0.3, 0.03]);
        }
    }
}

// Turns a place on the map into how far along a side it lies, and how far off.
function alongSide(side: Side, [x, z]: readonly [number, number]) {
    const [dx, dz] = [x - side.x, z - side.z];
    const along = dx * Math.cos(side.turn) - dz * Math.sin(side.turn);
    const reach = Math.max(0, side.length / 2 - 0.5);
    const held = Math.min(reach, Math.max(-reach, along));
    const away = Math.abs(dx * Math.sin(side.turn) + dz * Math.cos(side.turn));
    return { along: held, off: away + Math.abs(along - held) };
}

// The two halls of rides: plain stone outside, and a tournament's tents towards the courtyard.
export function addTournament(pieces: Pieces, signs: Signs, park: OldPark): void {
    const court: Side[] = [];
    park.halls.fantasy.forEach((outline, i) => {
        const put = pieces.group(0, 0);
        put(slab(outline, HIGH), STONE, [0, 0, 0]);
        put(slab(outline, 0.01), ROOF, [0, HIGH, 0]);
        addVents(put, outline, i);
        const sides = sidesOf(outline);
        sides.forEach((side, j) => {
            const edge = pieces.group(side.x, side.z, 1, { turn: side.turn });
            addBattlements(edge, side.length);
            const next = sides[(j + 1) % sides.length];
            if (looksAt(side, COURT)) {
                if (side.length > 0.55) addCanopy(edge, side.length - 0.12, i * 3 + j);
                if (side.length > 1.2) court.push(side);
            } else {
                addServiceDoors(edge, side.length);
                if (side.length > 1.2 && next && next.length > 1.2)
                    addTurret(pieces.group(outline[j * 2 + 2] ?? 0, outline[j * 2 + 3] ?? 0));
            }
        });
    });
    for (const [id, dress] of Object.entries(ENTRANCES)) {
        const spot = dress.porch ?? park.spots[id] ?? [0, 0];
        const [nearest] = court.toSorted((a, b) => alongSide(a, spot).off - alongSide(b, spot).off);
        if (!nearest) continue;
        const place = pieces.group(nearest.x, nearest.z, 1, { turn: nearest.turn });
        const wall = signs.group(nearest.x, nearest.z, { turn: nearest.turn });
        const { along } = alongSide(nearest, spot);
        addEntrance(
            (shape, colour, [x, y, z], ...rest) => place(shape, colour, [x + along, y, z], ...rest),
            (words, look, size, [x, y, z]) => wall(words, look, size, [x + along, y, z]),
            dress,
        );
    }
}
