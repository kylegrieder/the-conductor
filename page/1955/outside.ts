import {
    BoxGeometry,
    BufferGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    Group,
    IcosahedronGeometry,
    Mesh,
    type InstancedMesh,
    type Object3D,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from '../scene/architecture';
import { instanced, type Instance } from '../scene/instances';
import { litMaterial, type Uniforms } from '../scene/materials';
import { contains, extent, grown, points } from '../scene/outline';
import { createPieces, type Put } from '../scene/pieces';
import { createRandom, pick } from '../scene/random';
import { wedge } from '../scene/shapes';
import { FARMS, ROADS } from './groves';
import type { OldPark } from './old-park';
import type { Signs } from './signs';
import { patch, sidesOf, slab } from './solids';

const FAR = 320;

// A two-lane road with a yellow line down its middle, along one axis of the map.
function roadGeometry(
    list: readonly { readonly x?: number; readonly z?: number; readonly width: number }[],
): BufferGeometry {
    const position: number[] = [];
    const wall: number[] = [];
    const index: number[] = [];
    list.forEach(({ x, z, width }, i) => {
        const first = position.length / 3;
        // Crossing roads lie one above the other, or they would flicker.
        const up = 0.02 + i * 0.004;
        for (const [across, along] of [
            [0, -FAR],
            [2, -FAR],
            [2, FAR],
            [0, FAR],
        ] as const) {
            const side = (across - 1) * (width / 2);
            position.push(
                ...(x === undefined ? [along, up, (z ?? 0) + side] : [x + side, up, along]),
            );
            wall.push(across, along, -2);
        }
        const [a, b] = x === undefined ? [first + 1, first + 3] : [first + 3, first + 1];
        index.push(first, a, first + 2, first, first + 2, b);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('wall', new Float32BufferAttribute(wall, 3));
    const up = Array.from({ length: position.length }, (_, i) => Number(i % 3 === 1));
    geometry.setAttribute('normal', new Float32BufferAttribute(up, 3));
    return geometry.setIndex(index);
}

function createRoads(uniforms: Uniforms): Mesh {
    const material = litMaterial(uniforms, { surface: 'road', colour: '#5a5b5d' });
    const { west, harbor, katella, ball } = ROADS;
    const mesh = new Mesh(roadGeometry([west, harbor, katella, ball]), material);
    mesh.receiveShadow = true;
    return mesh;
}

const [PITCH, AISLE] = [0.29, 1.8];
const PAINT: readonly [string, ...string[]] = [
    '#ece6d2',
    '#ece6d2',
    '#8fc0b8',
    '#7da9c8',
    '#e6b7a4',
    '#a9c79a',
    '#26282b',
    '#3c5a78',
    '#8c2a24',
    '#d8c27a',
    '#5e7a5a',
    '#b9bdb8',
];

// Long, low and round-nosed, with a roof of its own colour and plenty of chrome.
function carShape(uniforms: Uniforms): BufferGeometry {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    put(new BoxGeometry(0.19, 0.055, 0.5), '#ffffff', [0, 0.07, 0]);
    put(new BoxGeometry(0.172, 0.03, 0.46), '#ffffff', [0, 0.108, 0]);
    put(
        new CylinderGeometry(0.095, 0.125, 0.052, 4).rotateY(Math.PI / 4).scale(1, 1, 1.5),
        '#30373c',
        [0, 0.147, -0.02],
    );
    put(new BoxGeometry(0.128, 0.012, 0.19), '#fbf8ee', [0, 0.178, -0.02]);
    for (const end of [-1, 1])
        put(new BoxGeometry(0.2, 0.02, 0.016), '#c9ced0', [0, 0.055, end * 0.255]);
    for (const side of [-1, 1])
        put(new BoxGeometry(0.012, 0.03, 0.12), '#ffffff', [side * 0.086, 0.125, -0.19]);
    return pieces.build(uniforms).geometry;
}

export function bays(lot: OldPark['lots'][number]): readonly (readonly [number, number, number])[] {
    const corners = points(lot);
    const { x0, x1, z0, z1 } = extent(corners);
    const spots: (readonly [number, number, number])[] = [];
    for (let x = x0 + 0.75; x < x1 - 0.6; x += AISLE)
        for (let z = z0 + 0.35; z < z1 - 0.2; z += PITCH)
            for (const side of [-1, 1]) {
                const at = x + side * 0.29;
                const fits = [-0.32, 0.32].every(
                    (dx) =>
                        contains(corners, at + dx, z - 0.25) &&
                        contains(corners, at + dx, z + 0.25),
                );
                if (fits) spots.push([at, z, (side * -Math.PI) / 2]);
            }
    return spots;
}

function createCars(park: OldPark, uniforms: Uniforms): InstancedMesh {
    const random = createRandom(83);
    const cars = park.lots
        .flatMap((lot) =>
            bays(lot).filter(([, z]) => {
                const { z0, z1 } = extent(points(lot));
                // Everyone wants to park near the gates.
                return random() < 0.93 - 0.5 * ((z - z0) / (z1 - z0)) * Number(z0 > 5);
            }),
        )
        .map(([x, z, turn]): Instance & { readonly order: number } => ({
            at: [x, 0.012, z],
            size: [1, 1, 1],
            turn: turn + (random() < 0.12 ? Math.PI : 0),
            colour: new Color(pick(random, PAINT)),
            order: random(),
        }))
        .toSorted((a, b) => a.order - b.order);
    const material = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
    const mesh = instanced(carShape(uniforms), material, cars);
    mesh.castShadow = false;
    mesh.name = 'parked cars';
    return mesh;
}

const HOTEL_LAWNS: readonly Flat[] = [[-66.8, -15.6, -51.2, -15.6, -51.2, 19.8, -66.8, 19.8]];
const HOTEL_TREES = Array.from({ length: 60 }, (_, i) => {
    const [x, z] = [-66.2 + ((i * 7.3) % 14.6), -15 + ((i * 11.9) % 34)];
    return [x, z] as const;
});

// The first motel-like blocks of the Disneyland Hotel, two storeys high under flat roofs.
function addHotel(pieces: ReturnType<typeof createPieces>, signs: Signs, park: OldPark): void {
    const put = pieces.group(0, 0);
    park.hotel.forEach((outline, i) => {
        const tall = i ? 0.72 : 0.5;
        const wall = ['#e9dcc0', '#d9b99a', '#c9d2c0'][i % 3] ?? '#e9dcc0';
        put(slab(outline, tall), wall, [0, 0, 0], undefined, WALL.ribbon);
        for (const { x, z, length, turn } of sidesOf(outline)) {
            const edge = pieces.group(x, z, 1, { turn });
            edge(new BoxGeometry(length + 0.16, 0.05, 0.2), '#f3efe4', [0, tall, 0.02]);
            if (i) edge(new BoxGeometry(length, 0.03, 0.12), '#a8583f', [0, tall / 2, 0.06]);
        }
    });
    const lawn = pieces.group(0, 0);
    for (const outline of HOTEL_LAWNS) lawn(patch(outline), '#6a7f4c', [0, 0.01, 0]);
    const blocks = park.hotel.map((outline) => grown(outline, 0.6)).map(points);
    for (const [x, z] of HOTEL_TREES) {
        if (blocks.some((block) => contains(block, x, z))) continue;
        const tree = pieces.group(x, z);
        tree(new IcosahedronGeometry(0.42, 0), '#4d6b34', [0, 0.4, 0]);
    }
    const pool = pieces.group(-61.4, 1.2);
    pool(new BoxGeometry(1.9, 0.02, 0.95), '#efe9da', [0, 0.012, 0]);
    pool(new BoxGeometry(1.5, 0.02, 0.6), '#3fa3b8', [0, 0.022, 0]);
    const sign = pieces.group(-49.6, -4.6);
    sign(new BoxGeometry(0.08, 1.5, 0.12), '#a83a30', [0, 0.75, 0]);
    sign(new BoxGeometry(0.07, 0.32, 1), '#f3efe4', [0, 1.25, 0.3]);
    const look = { board: '#f3efe4', ink: '#a83a30', face: 'plain' } as const;
    for (const way of [-1, 1])
        signs.group(-49.6, -4.3, { turn: (way * Math.PI) / 2 })(
            'DISNEYLAND\nHOTEL',
            look,
            [0.94, 0.28],
            [0, 1.25, 0.044],
        );
}

function addFarmhouse(put: Put, i: number): void {
    const wall = ['#efe9da', '#e2d3b0', '#d6dfe0'][i % 3] ?? '#efe9da';
    put(new BoxGeometry(1.1, 0.42, 0.85), wall, [0, 0.21, 0], undefined, WALL.victorian);
    put(wedge(1.3, 0.38, 1.05), '#7a6a5c', [0, 0.42, 0]);
    put(new BoxGeometry(0.9, 0.03, 0.4), '#8a7a68', [0, 0.34, 0.6]);
    put(new BoxGeometry(0.7, 0.5, 1), '#a4553c', [1.05, 0.25, -0.8], undefined, WALL.planks);
    put(wedge(0.86, 0.3, 1.1), '#8b8a86', [1.05, 0.5, -0.8]);
    // The tank house that kept each farm in water.
    put(new BoxGeometry(0.34, 0.8, 0.34), wall, [-0.95, 0.4, -0.5]);
    put(new CylinderGeometry(0.17, 0.17, 0.26, 8), '#8a6a4a', [-0.95, 0.93, -0.5]);
}

// The workshops and stores behind the scenes, on the bare ground towards West Street.
const SHEDS = [
    [-44.4, -54.6, 2, 5.6],
    [-44.4, -46.4, 2, 5.6],
    [-39.4, -57.4, 5.2, 1.4],
    [-40.6, -41.6, 1.6, 2.6],
    [26.6, -24.6, 1.4, 3.4],
    [24.4, -19.6, 2.2, 1.2],
] as const;

function addSheds(pieces: ReturnType<typeof createPieces>): void {
    for (const [x, z, wide, deep] of SHEDS) {
        const put = pieces.group(x, z);
        put(new BoxGeometry(wide, 0.5, deep), '#c9c3b2', [0, 0.25, 0], undefined, WALL.planks);
        const along =
            wide > deep ? wedge(deep, 0.3, wide).rotateY(Math.PI / 2) : wedge(wide, 0.3, deep);
        put(along, '#9aa0a0', [0, 0.5, 0]);
    }
}

// The ticket booths and the turnstiles, between the lot and the railroad's bank.
function addGates(pieces: ReturnType<typeof createPieces>): void {
    for (const x of [-4.4, -2.9, -1.4, 0.4, 2.2, 3.7, 5.2]) {
        const put = pieces.group(x, -4.7);
        put(new BoxGeometry(0.4, 0.4, 0.34), '#f0e8d4', [0, 0.2, 0], undefined, WALL.victorian);
        put(new ConeGeometry(0.38, 0.22, 4).rotateY(Math.PI / 4), '#a8443a', [0, 0.51, 0]);
    }
    for (const x of [-2.6, 3.4]) {
        const put = pieces.group(x, -7);
        put(new BoxGeometry(1.7, 0.06, 0.4), '#c8453c', [0, 0.42, 0]);
        for (const at of [-0.75, -0.25, 0.25, 0.75])
            put(new BoxGeometry(0.05, 0.4, 0.3), '#e9e2d0', [at, 0.2, 0]);
    }
    for (let i = 0; i < 5; i++) {
        const booth = pieces.group(25.6, 10.2 + i * 0.75, 1, { turn: Math.PI / 2 });
        booth(new BoxGeometry(0.2, 0.36, 0.3), '#f0e8d4', [0, 0.18, 0]);
        booth(new BoxGeometry(0.75, 0.04, 0.5), '#5f86a8', [0, 0.4, 0]);
    }
}

// The park's name in spaced letters over the toll booths, years before its sign on the boulevard.
function addName(pieces: ReturnType<typeof createPieces>, signs: Signs): void {
    const at = [25.6, 11.7, { turn: Math.PI / 2 }] as const;
    const [put, hang] = [pieces.group(at[0], at[1], 1, at[2]), signs.group(...at)];
    [...'DISNEYLAND'].forEach((letter, i) => {
        const x = (i - 4.5) * 0.37;
        put(new BoxGeometry(0.26, 0.3, 0.03), '#c8453c', [x, 0.6, 0]);
        put(new BoxGeometry(0.02, 0.1, 0.02), '#e9e2d0', [x, 0.44, 0]);
        hang(
            letter,
            { board: '#c8453c', ink: '#f6f0e2', face: 'plain' },
            [0.23, 0.27],
            [x, 0.6, 0.017],
        );
    });
}

export interface Outside {
    readonly object: Object3D;
    setShare(share: number): void;
}

export function createOutside(park: OldPark, uniforms: Uniforms, signs: Signs): Outside {
    const pieces = createPieces({ windowed: true });
    addHotel(pieces, signs, park);
    FARMS.forEach(([x, z, turn], i) => addFarmhouse(pieces.group(x, z, 1, { turn }), i));
    addGates(pieces);
    addSheds(pieces);
    addName(pieces, signs);
    const cars = createCars(park, uniforms);
    const most = cars.count;
    return {
        object: new Group().add(createRoads(uniforms), pieces.build(uniforms), cars),
        setShare: (share) => (cars.count = Math.round(most * Math.min(1, Math.max(0.5, share)))),
    };
}
