import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { addBlockHouse } from './flat-roofs';
import { circle, contains, edgeDistance, ring } from './outline';
import type { Pieces, Put } from './pieces';
import { hash, painted, type Face } from './rock-faces';
import { addTimber } from './timber';
import { addUmbrella } from './umbrellas';

type Spot = readonly [x: number, z: number];

// The round turntables of Mater's Jingle Jamboree, which overlap in pairs.
const PADS: readonly (readonly [x: number, z: number, radius: number])[] = [
    [-1.72, 28.24, 0.7],
    [-2.66, 29.12, 0.7],
    [-1.02, 29.96, 0.62],
    [0.12, 28.95, 0.64],
    [-0.2, 29.72, 0.62],
];
const SHEDS: readonly (readonly Spot[])[] = [
    [
        [-2.2, 29.16],
        [-1.94, 28.7],
        [-1.5, 28.96],
        [-1.8, 29.42],
    ],
    [
        [-1.36, 28.82],
        [-0.62, 28.78],
        [-0.6, 29.26],
        [-1.36, 29.28],
    ],
];

function addTractor(put: Put, [x, z]: Spot, turn: number, colour: string): void {
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
    const facing = (piece: { rotation: { y: number } }) => {
        piece.rotation.y = turn;
    };
    put(new BoxGeometry(0.09, 0.06, 0.16), colour, [x + dx * 0.05, 0.09, z + dz * 0.05], facing);
    put(
        new BoxGeometry(0.12, 0.05, 0.13),
        '#4a3d38',
        [x - dx * 0.09, 0.075, z - dz * 0.09],
        facing,
    );
}

function addJamboree(put: Put): void {
    PADS.forEach(([x, z, radius], pad) => {
        // Pads that overlap would flicker at one height
        const top = 0.03 + pad * 0.003;
        put(new CylinderGeometry(radius + 0.05, radius + 0.05, top - 0.008, 22), '#c2a58c', [
            x,
            (top - 0.008) / 2,
            z,
        ]);
        put(new CylinderGeometry(radius, radius, top, 22), '#8f6259', [x, top / 2, z]);
        const count = 5;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + pad;
            const at: Spot = [
                x + Math.sin(angle) * radius * 0.62,
                z + Math.cos(angle) * radius * 0.62,
            ];
            const crowded = PADS.some(
                ([ox, oz, reach], other) =>
                    other < pad && Math.hypot(at[0] - ox, at[1] - oz) < reach + 0.1,
            );
            const sheltered = Math.hypot(at[0] + 1.4, at[1] - 29.05) < 0.55;
            if (!crowded && !sheltered)
                addTractor(put, at, angle + 1.4, i % 3 ? '#e9e6de' : '#b9553c');
        }
    });
    for (const outline of SHEDS) {
        addBlockHouse(put, { outline, high: 0.36, wall: '#9a7a5c', roof: '#eceae4' });
    }
}

const FLOOR: readonly Spot[] = [
    [7.95, 35.72],
    [8.5, 35.68],
    [9.55, 36.14],
    [9.72, 36.5],
    [9.5, 37.2],
    [8.55, 38.8],
    [7.8, 39.4],
    [7.3, 39.32],
    [6.5, 38.35],
    [6.55, 37.95],
];
const FLOOR_MIDDLE: Spot = [8.05, 37.5];
const FLAGS = ['#3f8a4e', '#f2efe6', '#c8342f'] as const;

// A place on the floor at some angle, drawn in towards the middle until a whole car fits on it.
function dancer(angle: number, reach: number): Spot {
    // The floor is longer from north-east to south-west
    const [u, v] = [Math.cos(angle) * reach * 1.08, Math.sin(angle) * reach * 0.86];
    const [x, z] = [FLOOR_MIDDLE[0] + u * 0.52 + v * 0.85, FLOOR_MIDDLE[1] - u * 0.85 + v * 0.52];
    const floor = ring(FLOOR.flat());
    const fits = contains(floor, x, z) && edgeDistance(floor, x, z) > 0.18;
    return fits || reach < 0.4 ? [x, z] : dancer(angle, reach - 0.06);
}

// Small round-backed cars in a loose double ring, as if in the middle of their dance.
function addRoadsters(put: Put): void {
    addBlockHouse(put, { outline: FLOOR, high: 0.024, wall: '#77726a', roof: '#8c9096' });
    const colours = ['#3f7fc0', '#c8342f', '#58b5a4', '#e6b04a', '#f0ece2', '#d9709a'];
    for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const [x, z] = dancer(angle, i % 2 ? 1.3 : 0.86);
        const turn = angle + (i % 2 ? 2.2 : -0.6);
        const colour = colours[i % colours.length] ?? '#3f7fc0';
        const facing = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = turn;
        };
        put(new BoxGeometry(0.13, 0.06, 0.26), colour, [x, 0.075, z], facing);
        const back = [x - Math.sin(turn) * 0.03, z - Math.cos(turn) * 0.03] as const;
        put(new BoxGeometry(0.11, 0.05, 0.11), '#e8dcc0', [back[0], 0.125, back[1]], facing);
    }
}

const POLES: readonly Spot[] = [
    [7.95, 35.5],
    [9.95, 36.2],
    [8.78, 39.05],
    [7.25, 39.62],
    [6.24, 38.15],
];
const POLE_TOP = 0.82;

// Strings of little flags over the floor, from pole to pole.
function addPennants(put: Put): void {
    POLES.forEach(([x, z]) => addTimber(put, '#6b5a4a', [x, 0, z], [x, POLE_TOP, z], 0.03));
    const flags: Face[] = [];
    POLES.forEach((from, i) => {
        POLES.slice(i + 1).forEach((to) => {
            const [a, b] = [from, to].map(([x, z]) => new Vector3(x, POLE_TOP - 0.02, z));
            if (!a || !b) return;
            const count = Math.round(a.distanceTo(b) / 0.2);
            const sag = (share: number) =>
                a
                    .clone()
                    .lerp(b, share)
                    .setY(POLE_TOP - 0.02 - share * (1 - share) * 0.5);
            for (let k = 0; k < count; k++) {
                const [left, right] = [sag((k + 0.15) / count), sag((k + 0.85) / count)];
                flags.push([
                    left,
                    right,
                    left
                        .clone()
                        .lerp(right, 0.5)
                        .add(new Vector3(0, -0.1, 0)),
                ]);
            }
            addTimber(put, '#3a3532', [a.x, a.y, a.z], [b.x, b.y, b.z], 0.006);
        });
    });
    const shades = FLAGS.map((colour) => new Color(colour));
    const geometry: BufferGeometry = painted(
        flags,
        ({ x, z }) => shades[Math.floor(hash(x, z) * shades.length)] ?? new Color('#ffffff'),
    );
    put(geometry, 'painted', [0, 0, 0]);
}

const PARASOLS: readonly (readonly [number, number, string])[] = [
    [8.95, 38.95, '#c8342f'],
    [9.3, 38.45, '#f2efe6'],
    [9.62, 37.95, '#3f8a4e'],
    [7.62, 39.82, '#c8342f'],
];

export function addCarsRides(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addJamboree(put);
    addRoadsters(put);
    addPennants(put);
    PARASOLS.forEach(([x, z, colour]) => addUmbrella(put, x, z, colour, 0.15));
}

export const carsRidesFootprints = (): readonly Flat[] => [
    ...PADS.map(([x, z, radius]) => circle(x, z, radius + 0.08)),
    ...SHEDS.map((outline) => outline.flat()),
    FLOOR.flat(),
    ...POLES.map(([x, z]) => circle(x, z, 0.04)),
    ...PARASOLS.map(([x, z]) => circle(x, z, 0.1)),
];
