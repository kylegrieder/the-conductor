import {
    BoxGeometry,
    BufferGeometry,
    CircleGeometry,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    RingGeometry,
} from 'three';

import { addPipe } from './boxes';
import { addBlockHouse, type Block } from './flat-roofs';
import { points } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { wedge } from './shapes';

type Spot = readonly [x: number, z: number];

const DECK = 0.633;
const [WHITE, WALLS, SEAM, SILVER] = ['#f1efe8', '#eceae3', '#c9cbc8', '#b9bec4'];
const [STRIPE, MARK, SHADED, HEDGE] = ['#a9bdd6', '#eef1f4', '#75869f', '#466035'];
const [SLAB, TROUGH, GLASS, RIB] = ['#ddd3bb', '#a3988a', '#d3dfd8', '#a9b8ae'];

const COMPASS = { x: 15.85, z: -26.2 } as const;
const FLOOR: readonly Spot[] = [
    [13.95, -25.85],
    [15.35, -27.2],
    [16.4, -26.85],
    [17.3, -26.55],
    [17.35, -24.2],
    [16.6, -23.95],
    [16.3, -24],
    [14.1, -24.9],
];

// How far the floor runs from the compass in one direction.
function reach(angle: number): number {
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
    const corners = points(FLOOR.flat());
    const hits = corners.flatMap((from, i) => {
        const to = corners[(i + 1) % corners.length] ?? from;
        const [ex, ez] = [to.x - from.x, to.y - from.y];
        const [ox, oz] = [from.x - COMPASS.x, from.y - COMPASS.z];
        const cross = dx * ez - dz * ex;
        const along = (ox * ez - oz * ex) / cross;
        const side = (ox * dz - oz * dx) / cross;
        return along > 0 && side >= 0 && side <= 1 ? [along] : [];
    });
    return Math.min(...hits);
}

// Pale stripes that fan out over the blue floor, all in one flat shape.
function fan(count: number): BufferGeometry {
    const step = (Math.PI * 2) / count;
    const corners = Array.from({ length: count }).flatMap((_, i) => {
        const [from, to] = [i * step, (i + 0.5) * step];
        const at = (angle: number, away: number) => [
            Math.cos(angle) * away,
            0,
            Math.sin(angle) * away,
        ];
        const [a, b] = [at(from, 0.36), at(to, 0.36)];
        const [c, d] = [at(to, reach(to)), at(from, reach(from))];
        return [...a, ...b, ...d, ...b, ...c, ...d];
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
    geometry.computeVertexNormals();
    return geometry;
}

function addFloor(put: Put): void {
    const at = (up: number) => [COMPASS.x, DECK + up, COMPASS.z] as const;
    put(fan(14), STRIPE, at(0.01));
    const flat = (inner: number, outer: number, colour: string, up: number) =>
        put(new RingGeometry(inner, outer, 28).rotateX(-Math.PI / 2), colour, at(up));
    put(new CircleGeometry(0.33, 28).rotateX(-Math.PI / 2), SHADED, at(0.014));
    flat(0.29, 0.36, MARK, 0.02);
    flat(0.16, 0.19, STRIPE, 0.02);
    put(new CircleGeometry(0.08, 12).rotateX(-Math.PI / 2), MARK, at(0.02));
    around(4, (angle) => {
        const turn = angle + Math.PI / 4;
        const [x, z] = [Math.sin(turn) * 0.42, Math.cos(turn) * 0.42];
        put(
            new BoxGeometry(0.035, 0.012, 0.2),
            MARK,
            [COMPASS.x + x, DECK + 0.02, COMPASS.z + z],
            (tick) => {
                tick.rotation.y = turn;
            },
        );
    });
}

const plain = (outline: readonly Spot[], from: number, high: number, wall: string, roof = wall) =>
    ({ outline, from, high, wall, roof }) satisfies Block;

// The big planter at the mountain's foot, with hedges at both ends of its front.
const HEDGES: readonly (readonly Spot[])[] = [
    [
        [14, -25.15],
        [14.3, -26],
        [15.1, -25.72],
        [15.04, -25.5],
        [14.48, -25.7],
        [14.24, -25.05],
    ],
    [
        [15.85, -25.36],
        [16.88, -25],
        [16.62, -24.28],
        [16.4, -24.36],
        [16.58, -24.84],
        [15.78, -25.12],
    ],
];

function addPlanter(put: Put): void {
    const slab: readonly Spot[] = [
        [14.5, -25.62],
        [16.62, -24.82],
        [16.3, -23.95],
        [15.4, -24.3],
        [14.2, -24.8],
    ];
    addBlockHouse(put, plain(slab, 0, DECK + 0.2, WHITE, SLAB));
    for (const hedge of HEDGES) {
        addBlockHouse(put, plain(hedge, 0, DECK + 0.1, WHITE));
        addBlockHouse(put, plain(hedge, DECK + 0.1, DECK + 0.17, HEDGE));
    }
}

const ROOF = 0.975;
// From the courtyard back: a ledge, a trough where the PeopleMover ran, and the higher roof.
const WINGS = [
    {
        ledge: [
            [17.5, -26.2],
            [18.2, -26.5],
            [18.2, -23.4],
            [17.5, -23.75],
        ],
        trough: [
            [18.2, -26.5],
            [18.58, -26.6],
            [18.58, -21.6],
            [18.2, -22.6],
        ],
        roof: [
            [18.58, -26.48],
            [18.9, -26.6],
            [19.3, -26.3],
            [19.3, -25.7],
            [20.35, -25.15],
            [21.2, -24.75],
            [18.95, -20.95],
            [18.58, -20.4],
        ],
    },
    {
        ledge: [
            [14.92, -27.58],
            [13.45, -26.05],
            [14.02, -24.6],
            [13.6, -24.5],
            [13.02, -26.1],
            [14.6, -27.78],
        ],
        trough: [
            [14.6, -27.78],
            [13.02, -26.1],
            [13.4, -25],
            [13.1, -25],
            [12.68, -26.2],
            [14.25, -27.85],
        ],
        roof: [
            [14.25, -27.85],
            [12.68, -26.2],
            [13.05, -25.1],
            [11.3, -24.85],
            [11.35, -26.1],
            [12.45, -28.4],
            [13.5, -28.05],
            [13.9, -28.45],
        ],
    },
] as const satisfies readonly Readonly<Record<string, readonly Spot[]>>[];

// A long glass gable with ribs, by its middle and the way its ridge runs.
function addSkylight(pieces: Pieces, at: Spot, turn: number, wide: number, long: number): void {
    const put = pieces.group(...at, 1, { turn, base: 1.1 });
    put(wedge(wide, 0.16, long), GLASS, [0, 0, 0]);
    const count = Math.round(long / 0.24);
    for (let i = 0; i <= count; i++) {
        put(wedge(wide + 0.05, 0.175, 0.03), RIB, [0, 0, ((i / count) * 2 - 1) * (long / 2)]);
    }
    put(new BoxGeometry(0.05, 0.02, long), WHITE, [0, 0.165, 0]);
}

function addWings(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const { ledge, trough, roof } of WINGS) {
        addBlockHouse(put, plain(ledge, 0.96, 1.05, WHITE));
        addBlockHouse(put, plain(trough, 0.96, ROOF + 0.014, TROUGH));
        addBlockHouse(put, { ...plain(roof, 0.96, 1.1, WALLS), rim: SEAM });
    }
    addSkylight(pieces, [19.05, -24.15], 0, 0.62, 2.7);
    addSkylight(pieces, [12.5, -26.9], Math.atan2(0.745, -0.668), 0.45, 1.25);
}

// Angular white sails on posts, one at each end of the front edge.
function addSail(put: Put, [x, z]: Spot, turn: number): void {
    const sail = new ConeGeometry(0.34, 0.16, 4).scale(1, 1, 0.65).rotateY(turn);
    put(sail, WHITE, [x, DECK + 0.42, z]);
    put(new CylinderGeometry(0.02, 0.03, 0.36, 5), SILVER, [x, DECK + 0.18, z]);
}

function addFront(put: Put): void {
    const wall: readonly Spot[] = [
        [15.82, -27.7],
        [17.05, -27.6],
        [17.76, -26.84],
        [17.66, -26.76],
        [17, -27.48],
        [15.82, -27.58],
    ];
    addBlockHouse(put, plain(wall, 0, DECK + 0.1, WHITE));
    const bed = (size: number, high: number) =>
        new CylinderGeometry(size, size, high, 8).rotateY(Math.PI / 8).scale(1.35, 1, 0.85);
    put(bed(0.31, 0.12), WHITE, [16.55, DECK + 0.06, -27.22]);
    put(bed(0.26, 0.13), '#8f8468', [16.55, DECK + 0.06, -27.22]);
    addSail(put, [15.6, -27.3], 0.3);
    addSail(put, [17.3, -26.75], -0.5);
    // The queue's shaded lane under the western ledge
    const lane: readonly Spot[] = [
        [15.15, -27.35],
        [13.7, -26],
        [14.2, -24.85],
        [13.95, -24.8],
        [13.35, -26.05],
        [14.8, -27.45],
    ];
    addBlockHouse(put, plain(lane, 0, DECK + 0.008, SHADED));
    for (const up of [0.05, 0.1]) {
        const west = [
            [15.15, -27.3],
            [13.72, -25.98],
            [14.15, -24.95],
        ] as const;
        const east = [
            [17.38, -26.4],
            [17.38, -24.2],
        ] as const;
        for (const line of [west, east]) {
            const rail = line.map(([x, z]) => [x, DECK + up, z] as const);
            addPipe(put, SILVER, rail, 0.009, 4);
        }
    }
}

export function addSpaceCourt(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addFloor(put);
    addPlanter(put);
    addWings(pieces);
    addFront(put);
}
