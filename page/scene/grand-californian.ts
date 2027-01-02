import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, type Span } from './boxes';
import { boxFootprint } from './downtown-fronts';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { addGrounds, groundsCovers, groundsFootprints } from './grand-californian-grounds';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { slopes, wedge } from './shapes';

const [CREAM, SHINGLE, ROOF, FASCIA] = ['#d9c7a3', '#955a45', '#657063', '#8fae9f'];
const [TIMBER, STONE, RAIL] = ['#5e3529', '#9a8b78', '#43302a'];

// An opening through a wing, along its length and up.
interface Opening {
    readonly along: Span;
    readonly up: Span;
}

export interface Wing {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    // Along the ridge, across it, and up to the eaves.
    readonly long: number;
    readonly deep: number;
    readonly high: number;
    readonly rise?: number;
    readonly openings?: readonly Opening[];
    // The stretches of each long side that stand free of other wings.
    readonly back?: readonly Span[];
    readonly front?: readonly Span[];
}

const NORTHWARDS = Math.PI / 2;
// The monorail glides through the hotel between its second and fifth floors.
const beam = (along: Span): Opening => ({ along, up: [0.98, 1.68] });

export const WINGS: readonly Wing[] = [
    // Beside Downtown Disney, over the archway to the garden
    {
        ...{ x: -30.35, z: 6.55, turn: 0, long: 8.5, deep: 2.7, high: 2.12 },
        openings: [{ along: [-2.6, -1.7], up: [0, 0.8] }],
        back: [
            [-1.5, 4.2],
            [-4.1, -2.8],
        ],
        front: [[-1.5, 4.2]],
    },
    // The long wing behind the front door
    {
        ...{ x: -34.95, z: 12.7, turn: NORTHWARDS, long: 13.6, deep: 2.75, high: 2.24 },
        openings: [beam([2.44, 3.3])],
        back: [
            [0.2, 2.2],
            [-6.7, -3.2],
        ],
        front: [[3.5, 4.6]],
    },
    {
        ...{ x: -34.75, z: 21.6, turn: NORTHWARDS, long: 4.9, deep: 2.6, high: 1.98 },
        back: [[-0.4, 2.3]],
        front: [[-1.3, 2.3]],
    },
    // Between the garden and the pools
    {
        ...{ x: -27.85, z: 11.95, turn: 0, long: 6.9, deep: 2.8, high: 2.12 },
        back: [[-2.6, 3.1]],
        front: [
            [-1.6, 0.5],
            [2.4, 3.3],
        ],
    },
    // Facing the park
    {
        ...{ x: -22.82, z: 12.85, turn: NORTHWARDS + 0.07, long: 12.9, deep: 2.7, high: 2.24 },
        openings: [beam([2.55, 3.55])],
        back: [
            [-6.2, -0.8],
            [3.8, 5],
        ],
        front: [
            [-6.2, -2.5],
            [-0.9, 2.3],
        ],
    },
    // The villas, above the big store
    {
        ...{ x: -19.36, z: 6.03, turn: 0.121, long: 8.2, deep: 2.94, high: 2.12 },
        back: [[-3.6, 3.7]],
        front: [[-1.9, 3.7]],
    },
    // The southern wings
    {
        ...{ x: -38.2, z: 25.6, turn: 0, long: 4.2, deep: 2.7, high: 1.98 },
        back: [[-1.9, 1.7]],
        front: [[-1.9, 1.7]],
    },
    {
        ...{ x: -33.25, z: 24.45, turn: 0, long: 6.1, deep: 2.75, high: 2.12 },
        back: [[0.1, 1.8]],
        front: [[-1.7, 1.8]],
    },
    {
        ...{ x: -29.6, z: 24.95, turn: NORTHWARDS, long: 5.3, deep: 1.95, high: 1.98 },
        front: [[-2.5, 2.5]],
    },
];
// The great hall of the lobby, whose tall gable looks out over the pools between two wings.
export const LOBBY: Wing = {
    ...{ x: -32.45, z: 14.35, turn: 0, long: 5.1, deep: 1.3, high: 1.62, rise: 0.4 },
};
const BESIDE_LOBBY: readonly Wing[] = [
    {
        ...{ x: -31.65, z: 12.85, turn: 0, long: 4, deep: 1.7, high: 2.12 },
        back: [[-1.7, 1.2]],
    },
    {
        ...{ x: -31.65, z: 15.87, turn: 0, long: 4, deep: 1.75, high: 2.12 },
        front: [[-1.5, 1.9]],
    },
];
const HALL_WINGS = [LOBBY, ...BESIDE_LOBBY];

const BASE = 0.84;
const EAVES = 0.13;
const STOREY = 0.42;

// What is left of a span of wall once its openings are cut out.
function solids(wing: Wing, [low, high]: Span): readonly (readonly [Span, Span])[] {
    const half = wing.long / 2;
    const cuts = [...(wing.openings ?? [])].sort((a, b) => a.along[0] - b.along[0]);
    const ends = [-half, ...cuts.flatMap(({ along }) => along), half];
    const whole = Array.from({ length: cuts.length + 1 }, (_, i): readonly [Span, Span] => [
        [ends[i * 2] ?? 0, ends[i * 2 + 1] ?? 0],
        [low, high],
    ]);
    const parts = cuts.flatMap(({ along, up }): (readonly [Span, Span])[] => [
        [along, [low, Math.min(high, up[0])]],
        [along, [Math.max(low, up[1]), high]],
    ]);
    return [...whole, ...parts.filter(([, [from, to]]) => to - from > 0.01)];
}

function addWalls(put: Put, wing: Wing): void {
    const half = wing.deep / 2;
    for (const [along, up] of solids(wing, [0, BASE])) {
        addBox(put, CREAM, along, up, [-half, half], WALL.grid);
    }
    for (const [along, up] of solids(wing, [BASE, wing.high])) {
        addBox(put, SHINGLE, along, up, [0.035 - half, half - 0.035], WALL.grid);
    }
}

// A low gable under eaves that reach well beyond the walls.
function addRoof(put: Put, { long, deep, high, rise = 0.3 }: Wing): void {
    const [half, side] = [long / 2 + EAVES, deep / 2 + EAVES];
    addBox(put, FASCIA, [-half, half], [high, high + 0.05], [-side, side]);
    const roof = wedge(side * 2 - 0.05, rise, half * 2 - 0.05).rotateY(NORTHWARDS);
    put(roof, ROOF, [0, high + 0.05, 0]);
    // Shingled gable ends, set in below the slopes
    const wide = side * 2 - 0.3;
    const gable = wedge(wide, (rise * wide) / (side * 2 - 0.05), 0.03).rotateY(NORTHWARDS);
    for (const end of [0.01 - half, half - 0.01])
        put(gable.clone(), SHINGLE, [end, high + 0.05, 0]);
}

// A bay of rooms that stands out from the wall under a gable of its own.
function addBay(put: Put, x: number, face: number, side: number, high: number): void {
    const out = (from: number, to: number): Span =>
        side > 0 ? [face + from, face + to] : [-face - to, -face - from];
    const top = high + 0.12;
    addBox(put, CREAM, [x - 0.36, x + 0.36], [0, BASE + 0.1], out(-0.1, 0.17), WALL.grid);
    addBox(put, SHINGLE, [x - 0.33, x + 0.33], [BASE + 0.1, top], out(-0.1, 0.14), WALL.grid);
    addBox(put, FASCIA, [x - 0.47, x + 0.47], [top, top + 0.04], out(-0.6, 0.3));
    put(wedge(0.9, 0.17, 0.86), ROOF, [x, top + 0.04, side * (face - 0.15)]);
    for (const at of [x - 0.3, x + 0.3]) {
        addBox(put, TIMBER, [at - 0.025, at + 0.025], [top - 0.34, top], out(0.12, 0.24));
    }
}

// Balconies one above another between two tall timbers.
function addBalconies(put: Put, x: number, face: number, side: number, high: number): void {
    const out = (from: number, to: number): Span =>
        side > 0 ? [face + from, face + to] : [-face - to, -face - from];
    for (let y = BASE; y < high - 0.3; y += STOREY) {
        addBox(put, RAIL, [x - 0.36, x + 0.36], [y, y + 0.13], out(0.07, 0.11));
        addBox(put, TIMBER, [x - 0.36, x + 0.36], [y - 0.03, y + 0.01], out(-0.05, 0.09));
    }
    for (const at of [x - 0.39, x + 0.39]) {
        addBox(put, TIMBER, [at - 0.03, at + 0.03], [BASE - 0.12, high + 0.02], out(-0.05, 0.12));
    }
}

interface Room {
    readonly along: number;
    readonly bay: boolean;
}

// Every third stack of rooms stands out in a bay, and the others have balconies.
function roomsOf(spans: readonly Span[]): readonly Room[] {
    return spans.flatMap(([from, to]) => {
        const count = Math.max(1, Math.floor((to - from) / 0.94));
        return Array.from({ length: count }, (_, i) => ({
            along: from + ((i + 0.5) * (to - from)) / count,
            bay: i % 3 === 1 || count === 1,
        }));
    });
}

function addSide(put: Put, wing: Wing, side: number, spans: readonly Span[]): void {
    for (const { along, bay } of roomsOf(spans)) {
        (bay ? addBay : addBalconies)(put, along, wing.deep / 2, side, wing.high);
    }
}

function addWing(pieces: Pieces, wing: Wing): void {
    const put = pieces.group(wing.x, wing.z, 1, { turn: wing.turn });
    addWalls(put, wing);
    addRoof(put, wing);
    addSide(put, wing, -1, wing.back ?? []);
    addSide(put, wing, 1, wing.front ?? []);
}

// A tall window wall under the hall's gable, and its stone chimneys.
function addLobby(pieces: Pieces): void {
    HALL_WINGS.forEach((wing) => addWing(pieces, wing));
    const put = pieces.group(LOBBY.x, LOBBY.z);
    const end = LOBBY.long / 2;
    addBox(put, TIMBER, [end - 0.05, end + 0.06], [0.1, 1.56], [-0.58, 0.58]);
    addBox(put, CREAM, [end - 0.04, end + 0.075], [0.16, 1.5], [-0.52, 0.52], WALL.arcade);
    for (const z of [-0.92, 0.92]) {
        addBox(put, STONE, [2.7, 2.98], [0, 2.62], [z - 0.17, z + 0.17]);
        addBox(put, '#6f6457', [2.66, 3.02], [2.62, 2.68], [z - 0.21, z + 0.21]);
    }
}

// The bowed rooms that look down the pools, below a gently curved roof.
function addBow(pieces: Pieces): void {
    const put = pieces.group(-26.75, 13.35);
    const drum = (radius: number, tall: number) =>
        new CylinderGeometry(radius, radius, tall, 14, 1, false, -NORTHWARDS, Math.PI).scale(
            1,
            1,
            0.55,
        );
    put(drum(1, BASE), STONE, [0, BASE / 2, -0.05], undefined, WALL.arcade);
    put(drum(0.94, 1.36), SHINGLE, [0, BASE + 0.68, -0.05], undefined, WALL.grid);
    put(drum(1.16, 0.06), FASCIA, [0, 2.23, -0.05]);
    put(slopes(1.9, 0.2, 1.1, 0.4), ROOF, [0, 2.33, -0.42]);
}

const OFFICES: readonly Block[] = [
    // The conference centre, and the terrace of the store below the villas
    {
        outline: [
            [-42.4, 4.1],
            [-41, 3.72],
            [-34.7, 3.72],
            [-34.7, 5.9],
            [-36.3, 5.9],
            [-36.3, 9.4],
            [-41.9, 9.5],
            [-41.9, 7.7],
            [-41.6, 7.6],
            [-41.7, 5.4],
            [-42.4, 5.4],
        ],
        ...{ high: 0.74, wall: CREAM, roof: ROOF, windows: WALL.arcade, rim: FASCIA },
    },
    {
        outline: [
            [-23.4, 5.15],
            [-23.35, 5.62],
            [-24.35, 6.3],
            [-24.4, 7.1],
            [-23, 7.1],
            [-22.9, 5.15],
        ],
        ...{ high: 0.92, wall: CREAM, roof: '#b98c64', rim: STONE },
    },
    // The conference centre's eastern rooms, up against the hotel
    {
        outline: [
            [-37.35, 3.8],
            [-34.75, 3.8],
            [-34.75, 5.85],
            [-36.3, 5.85],
            [-36.3, 8.4],
            [-37.35, 8.4],
        ],
        ...{ from: 0.74, high: 1.1, wall: CREAM, roof: ROOF, rim: FASCIA },
    },
    // The corner tower towards the parks
    {
        outline: [
            [-15.9, 4.3],
            [-15.4, 3.7],
            [-14.82, 4.11],
            [-15.1, 5.2],
            [-15.7, 5.4],
        ],
        ...{ high: 1.5, wall: CREAM, roof: ROOF, windows: WALL.grid, rim: FASCIA },
    },
];

function addOffices(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    OFFICES.forEach((block) => addBlockHouse(put, block));
    // The hall in its middle rises above the rest, under a low gable
    addBox(put, CREAM, [-40.65, -37.4], [0.74, 1.2], [3.85, 8.45], WALL.arcade);
    addBox(put, FASCIA, [-40.75, -37.3], [1.2, 1.25], [3.78, 8.52]);
    put(wedge(3.4, 0.24, 4.7), ROOF, [-39.02, 1.25, 6.15]);
    addBox(put, CREAM, [-41.8, -40.7], [0.74, 1.24], [8.05, 9.4]);
    addBox(put, FASCIA, [-41.87, -40.66], [1.24, 1.29], [7.98, 9.46]);
    put(wedge(1.15, 0.1, 1.4), ROOF, [-41.27, 1.29, 8.72]);
    for (let i = 0; i < 6; i++) {
        const z = 4.4 + i * 0.9;
        const [west, tall] = [z > 5.4 && z < 7.7 ? -41.65 : -41.98, 0.72];
        put(new BoxGeometry(0.2, tall, 0.12), TIMBER, [west, tall / 2, z]);
    }
}

export function addGrandCalifornian(pieces: Pieces): void {
    WINGS.forEach((wing) => addWing(pieces, wing));
    addLobby(pieces);
    addBow(pieces);
    addOffices(pieces);
    addGrounds(pieces);
}

function wingFootprints(wing: Wing): readonly Flat[] {
    const side = wing.deep / 2 + 0.02;
    return solids(wing, [0, 0.4]).map(([[from, to]]) =>
        placed(wing, [
            [from, -side],
            [to, -side],
            [to, side],
            [from, side],
        ]),
    );
}

function bayFootprints(wing: Wing): readonly Flat[] {
    const [near, far] = [wing.deep / 2, wing.deep / 2 + 0.19];
    return [
        { side: -1, spans: wing.back ?? [] },
        { side: 1, spans: wing.front ?? [] },
    ].flatMap(({ side, spans }) =>
        roomsOf(spans)
            .filter(({ bay }) => bay)
            .map(({ along }) =>
                placed(wing, [
                    [along - 0.38, side * near],
                    [along + 0.38, side * near],
                    [along + 0.38, side * far],
                    [along - 0.38, side * far],
                ]),
            ),
    );
}

// The ground below its eaves, archways and porches, where nothing should grow.
export const grandCalifornianCovers = (): readonly Flat[] => [
    ...[...WINGS, ...HALL_WINGS].map((wing) => {
        const [half, side] = [wing.long / 2 + EAVES + 0.05, wing.deep / 2 + 0.36];
        return placed(wing, [
            [-half, -side],
            [half, -side],
            [half, side],
            [-half, side],
        ]);
    }),
    // The posts before the conference centre, and the eaves of the lobby's round bay
    boxFootprint([-42.1, -41.5], [4.3, 9]),
    boxFootprint([-27.95, -25.55], [13.3, 13.98]),
    ...groundsCovers(),
];

export const grandCalifornianFootprints = (): readonly Flat[] => [
    ...[...WINGS, ...HALL_WINGS].flatMap((wing) => [
        ...wingFootprints(wing),
        ...bayFootprints(wing),
    ]),
    ...OFFICES.map(({ outline }) => flatOf(outline)),
    [-27.8, 13.3, -25.7, 13.3, -25.9, 13.75, -26.75, 13.92, -27.6, 13.75],
    ...groundsFootprints(),
];
