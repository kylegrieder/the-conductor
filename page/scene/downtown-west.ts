import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, addPipe, type Span } from './boxes';
import { addFront, addOval, alongWall, boxFootprint, GLASS, type Spot } from './downtown-fronts';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band } from './shapes';

const [WHITE, PALE, ROOF, STEEL] = ['#eeece5', '#d6d6d0', '#d3d1c9', '#5b6266'];
const [TIMBER, BRONZE, SCREEN, CLAY] = ['#8a5a36', '#4a3c30', '#c9d3d2', '#c9864a'];
const [YELLOW, TURQUOISE] = ['#e3ad34', '#2f9fa8'];

type Loop = readonly (readonly [x: number, y: number, z: number])[];
const closed = (loop: Loop) => [...loop, ...loop.slice(0, 1)];

// The round brick shop, whose roof is a broad disc over tall windows.
export const DRUM = { x: -49.8, z: 2.35, radius: 0.92 } as const;

// The dark dragon of bricks that lies along the edge of the roof.
function addBrickDragon(put: Put): void {
    const [HIDE, WING, FIRE] = ['#3a3d44', '#6a4f8a', '#9fc131'];
    const at = (angle: number, out: number, y: number) =>
        [Math.sin(angle) * out, y, Math.cos(angle) * out] as const;
    const spine = Array.from({ length: 9 }, (_, i) =>
        at(-2.6 + i * 0.2, 0.92, 1.04 + (i % 2) * 0.035),
    );
    addPipe(put, HIDE, spine, 0.05, 6);
    addPipe(put, HIDE, [at(-1, 0.92, 1.04), at(-0.85, 0.98, 1.2), at(-0.7, 1.06, 1.24)], 0.035, 6);
    const head = new BoxGeometry(0.08, 0.06, 0.13);
    put(head, HIDE, at(-0.68, 1.09, 1.24), (skull) => (skull.rotation.y = -0.68));
    for (const angle of [-1.75, -1.35]) {
        const wing = new ConeGeometry(0.16, 0.24, 3).scale(1, 1, 0.25);
        put(wing, WING, at(angle, 0.88, 1.18), (sail) => (sail.rotation.y = angle));
    }
    put(new ConeGeometry(0.03, 0.12, 6), FIRE, at(-0.68, 1.16, 1.235), undefined, WALL.neon);
}

function addBrickShop(pieces: Pieces): void {
    const put = pieces.group(DRUM.x, DRUM.z);
    const { radius } = DRUM;
    const ringOf = (top: number, foot: number, tall: number) =>
        new CylinderGeometry(top, foot, tall, 36);
    put(ringOf(radius, radius, 0.86), WHITE, [0, 0.43, 0]);
    put(ringOf(1.1, 0.94, 0.14), '#a9acab', [0, 0.91, 0]);
    put(ringOf(1.06, 1.08, 0.03), '#e6e6e1', [0, 0.985, 0]);
    put(ringOf(0.78, 0.8, 0.06), '#cdbf9f', [0, 1.02, 0]);
    put(ringOf(0.64, 0.66, 0.1), '#4c4f52', [0, 1.03, 0]);
    put(new ConeGeometry(0.64, 0.05, 36), '#585c60', [0, 1.1, 0]);
    addBrickDragon(put);
    around(16, (angle, i) => {
        const turned = (box: BoxGeometry, colour: string, out: number, y: number) => {
            const at = [Math.sin(angle) * out, y, Math.cos(angle) * out] as const;
            put(box, colour, at, (piece) => (piece.rotation.y = angle));
        };
        turned(new BoxGeometry(0.25, 0.24, 0.05), GLASS, radius - 0.02, 0.2);
        const bright = ['#d0202a', '#e8b81f', '#2f62a8'][i % 3] ?? WHITE;
        const panel = i % 4 === 1 ? bright : GLASS;
        turned(new BoxGeometry(0.27, 0.26, 0.05), panel, radius - 0.015, 0.58);
        turned(new BoxGeometry(0.03, 0.82, 0.05), PALE, radius - 0.03, 0.42);
    });
}

// Hanging eaves of timber that sweep up to a point over the corner door.
const DUMPLINGS = { x: [-60.7, -57.75], z: [4, 8.2], wall: 0.62 } as const;

function addDumplingHouse(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const { x, z, wall } = DUMPLINGS;
    const [west, east, north, south] = [x[0], x[1], z[0], z[1]];
    addBox(put, BRONZE, [west + 0.1, east - 0.1], [0, wall], [north + 0.1, south - 0.1]);
    const eaves: Loop = [
        [west - 0.15, 0.68, north - 0.12],
        [-59.2, 0.76, north - 0.16],
        [east + 0.34, 1.16, north - 0.34],
        [east + 0.18, 0.76, 5.9],
        [east + 0.14, 0.68, south + 0.05],
        [west - 0.15, 0.68, south + 0.05],
    ];
    const foot = eaves.map(([px, , pz]): Loop[number] => [
        Math.min(Math.max(px, west + 0.1), east - 0.1),
        wall - 0.03,
        Math.min(Math.max(pz, north + 0.1), south - 0.1),
    ]);
    const inner: Loop = [
        [-60.2, 0.74, 4.7],
        [-59.4, 0.78, 4.7],
        [-58.5, 0.86, 4.7],
        [-58.4, 0.78, 5.9],
        [-58.4, 0.74, 7.7],
        [-60.2, 0.74, 7.7],
    ];
    const lift = eaves.map(([px, y, pz]): Loop[number] => [px, y + 0.045, pz]);
    put(band(closed(foot), closed(eaves)), CLAY, [0, 0, 0]);
    put(band(closed(eaves), closed(lift)), '#d59a52', [0, 0, 0]);
    put(band(closed(lift), closed(inner)), '#dcdad3', [0, 0, 0]);
    addBox(put, '#c4c2ba', [-60.22, -58.38], [0.5, 0.75], [4.68, 7.72]);
    addBox(put, '#5d4c40', [-60.1, -58.9], [0.7, 0.83], [5.3, 7.5]);
    addOval(put, [-59.8, 0.6, 3.98], [0.72, 0.3], WHITE);
    addBox(put, WHITE, [-60.95, -58.7], [0, 0.58], [8.15, 9.3]);
    // Red characters over the doors in the corner, below the point of the eaves
    const door = pieces.group(east - 0.1, north + 0.1, 1, { turn: (3 * Math.PI) / 4 });
    addBox(door, '#3a2c22', [-0.24, 0.24], [0, 0.56], [-0.1, 0.03]);
    addBox(door, GLASS, [-0.15, 0.15], [0.03, 0.36], [0, 0.045]);
    for (const x of [-0.09, 0, 0.09]) {
        addBox(door, '#e0231c', [x - 0.028, x + 0.028], [0.42, 0.48], [0, 0.05], WALL.neon);
    }
    const [a, b, c, d] = [
        [west + 0.1, north + 0.1],
        [east - 0.1, north + 0.1],
        [east - 0.1, south - 0.1],
        [west + 0.1, south - 0.1],
    ] as const;
    for (const [from, to] of [
        [b, a],
        [c, b],
        [a, d],
    ] as const) {
        addFront(pieces, { from, to, posts: TIMBER, high: 0.5 });
    }
}

const SHOPS: readonly Block[] = (
    [
        // The clothes shop with the splayed porch, and the bar's terrace on its roof
        [[-53.85, -51.5], [3.5, 5.42], 1.2, WHITE, ROOF],
        [[-52.62, -51.5], [2.6, 3.48], 0.62, WHITE, '#c98a58'],
        // The food hall, and its kitchens
        [[-53.7, -51.5], [5.45, 9.35], 1.02, WHITE, '#e2e0d8'],
        [[-51.35, -50.45], [6.4, 8.35], 0.72, PALE, '#aeb0ad'],
        // The British pub over the sandwich shop: a tall block and a long low wing
        [[-54.95, -54], [8.95, 10.35], 1.28, '#f3f2ed', ROOF],
        [[-57.1, -54.98], [9.05, 11.9], 0.62, '#f3f2ed', '#a9744a'],
        [[-56.6, -55], [10.12, 11.85], 1.02, '#e6e4dc', ROOF],
    ] as const
).map(([x, z, high, wall, roof]) => ({
    outline: [
        [x[0], z[0]],
        [x[1], z[0]],
        [x[1], z[1]],
        [x[0], z[1]],
    ],
    high,
    wall,
    roof,
    rim: wall,
}));

// A screen of pierced blocks, with a few of them glazed in bright colours.
function addScreen(put: Put, [from, to]: Span, [low, high]: Span, tint: string): void {
    addBox(put, tint, [from, to], [low, high], [-0.02, 0.03]);
    const [across, up] = [Math.round((to - from) / 0.13), Math.round((high - low) / 0.13)];
    for (let i = 0; i < across; i++) {
        for (let j = 0; j < up; j++) {
            if ((i + j) % 2) continue;
            const [x, y] = [
                from + ((i + 0.5) * (to - from)) / across,
                low + ((j + 0.5) * (high - low)) / up,
            ];
            const pane = ['#8fa3a5', '#d8dedb', '#8fa3a5', TURQUOISE, '#e3a24a'][(i * 3 + j) % 5];
            addBox(put, pane ?? PALE, [x - 0.035, x + 0.035], [y - 0.035, y + 0.035], [0, 0.036]);
        }
    }
}

// The market's corner, glazed to the roof in panes of many colours.
function addGlassCorner(pieces: Pieces): void {
    const TINTS = ['#3e6e8a', '#3fa66b', '#3e6e8a', '#2f62b8', '#3e6e8a', '#d9553c', '#e0a12e'];
    for (const [from, to] of [
        [
            [-53.85, 3.5],
            [-53.85, 4.14],
        ],
        [
            [-53.21, 3.5],
            [-53.85, 3.5],
        ],
    ] as const) {
        const { put, half } = alongWall(pieces, from, to);
        addBox(put, '#f4f4f0', [-half, half], [0.02, 1.19], [-0.02, 0.03]);
        for (let i = 0; i < 12; i++) {
            const [column, row] = [i % 3, Math.floor(i / 3)];
            const [x, y] = [-half + (column + 0.5) * ((half * 2) / 3), 0.17 + row * 0.29];
            const tint = TINTS[(i * 3 + row + (from[0] === to[0] ? 0 : 2)) % TINTS.length] ?? GLASS;
            addBox(put, tint, [x - 0.092, x + 0.092], [y - 0.128, y + 0.128], [0, 0.042]);
        }
    }
}

function addMarketFronts(pieces: Pieces): void {
    // The clothes shop faces the stage
    const shop = alongWall(pieces, [-53.85, 3.5], [-53.85, 5.42]);
    addScreen(shop.put, [-0.3, 0.88], [0.7, 1.14], SCREEN);
    addGlassCorner(pieces);
    addBox(shop.put, GLASS, [-0.28, 0.8], [0.03, 0.42], [-0.02, 0.02]);
    addBox(shop.put, '#2b2d31', [-0.32, 0.92], [0.42, 0.48], [-0.03, 0.26]);
    addBox(shop.put, '#f2f0ea', [-1.02, 0.96], [1.21, 1.27], [-0.12, 0.3]);
    for (const side of [-0.29, 0.88]) {
        addBox(shop.put, PALE, [side - 0.03, side + 0.03], [0, 0.44], [-0.04, 0.22]);
    }
    // The food hall, between white fins with yellow edges
    const hall = alongWall(pieces, [-53.7, 5.45], [-53.7, 9.35]);
    addBox(hall.put, GLASS, [-1.8, 1.8], [0.03, 0.44], [-0.02, 0.02]);
    addScreen(hall.put, [-1.75, -0.45], [0.56, 0.96], '#e6e2d4');
    addScreen(hall.put, [0.6, 1.75], [0.56, 0.96], SCREEN);
    addBox(hall.put, GLASS, [-0.35, 0.5], [0.56, 0.94], [-0.02, 0.02]);
    addBox(hall.put, BRONZE, [-1.85, 1.85], [0.46, 0.51], [-0.03, 0.24]);
    for (let i = 0; i < 5; i++) {
        const at = -1.86 + i * 0.93;
        addBox(hall.put, WHITE, [at - 0.03, at + 0.03], [0, 1.08], [-0.05, 0.15]);
        addBox(hall.put, YELLOW, [at + 0.03, at + 0.055], [0.52, 1], [-0.05, 0.12]);
    }
    addBox(hall.put, TURQUOISE, [-1.5, -0.75], [0.56, 0.74], [0.02, 0.1]);
    addFront(pieces, { from: [-51.5, 2.6], to: [-52.62, 2.6], posts: YELLOW, shade: BRONZE });
    const put = pieces.group(0, 0);
    for (const x of [-52.32, -51.96]) {
        for (const z of [2.86, 3.2]) {
            put(new CylinderGeometry(0.008, 0.008, 0.26, 4), STEEL, [x, 0.75, z]);
            put(new ConeGeometry(0.2, 0.06, 4).rotateY(Math.PI / 4), '#dd6a2e', [x, 0.88, z]);
        }
    }
}

function addPubFronts(pieces: Pieces): void {
    const tall = alongWall(pieces, [-54, 8.95], [-54.95, 8.95]);
    addBox(tall.put, '#dcd8cc', [-0.42, 0.42], [0.6, 0.98], [-0.02, 0.025]);
    for (let i = 0; i < 40; i++) {
        const [column, row] = [i % 8, Math.floor(i / 8)];
        if ((column + row) % 2) continue;
        const [x, y] = [-0.42 + column * 0.105, 0.6 + row * 0.076];
        addBox(tall.put, '#8f8d88', [x, x + 0.105], [y, y + 0.076], [0, 0.029]);
    }
    for (const x of [-0.24, 0, 0.24]) {
        const lamp = new CylinderGeometry(0.02, 0.02, 0.02, 6);
        tall.put(lamp, '#ffd890', [x, 0.585, 0.06], undefined, WALL.neon);
        addBox(tall.put, '#b08a3c', [x - 0.004, x + 0.004], [0.58, 0.64], [0.01, 0.064]);
    }
    addBox(tall.put, GLASS, [-0.28, 0.28], [0.99, 1.2], [-0.03, 0.035]);
    addBox(tall.put, GLASS, [-0.36, 0.1], [0.03, 0.4], [-0.02, 0.02]);
    addBox(tall.put, '#c9812f', [-0.12, 0.04], [0.02, 0.41], [-0.03, 0.035]);
    // The open terrace on the lower wing, under a white roof lined with timber
    const put = pieces.group(0, 0);
    addBox(put, '#f3f2ed', [-57.15, -54.94], [0.98, 1.05], [8.98, 10.2]);
    addBox(put, '#a9744a', [-57.1, -54.96], [0.955, 0.982], [9.03, 10.15]);
    for (const x of [-57.05, -56, -55.05]) {
        addBox(put, '#f3f2ed', [x - 0.03, x + 0.03], [0.6, 0.98], [9.08, 9.14]);
    }
    addFront(pieces, {
        ...{ from: [-55, 9.05], to: [-57.1, 9.05], posts: '#f3f2ed', shade: '#f3f2ed' },
        ...{ high: 0.36 },
    });
}

// The old sports hall, new in white panels: curved corners rise above piers with little bowls.
const HALL = { x: [-63.05, -58.3], z: [-3.75, 0.35] } as const;

function addSportsHall(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const [west, east, north, south] = [...HALL.x, ...HALL.z];
    addBox(put, '#e4e4de', [west, east], [0, 1.12], [north, south]);
    addBox(put, PALE, [-64.3, west + 0.02], [0, 0.6], [-2.7, -0.7]);
    const sides = [
        [
            [west, south],
            [east, south],
        ],
        [
            [east, south],
            [east, north],
        ],
    ] as const;
    for (const [from, to] of sides) addHallSide(pieces, from, to);
    for (const [x, z, turn] of [
        [east, south, Math.PI / 4],
        [west, south, -Math.PI / 4],
        [east, north, (3 * Math.PI) / 4],
        [west, north, (-3 * Math.PI) / 4],
    ] as const) {
        addHallCorner(pieces, x, z, turn);
    }
}

function addHallSide(pieces: Pieces, from: Spot, to: Spot): void {
    const { put, half } = alongWall(pieces, from, to);
    const bays = Math.round((half * 2 - 1) / 0.75);
    const wide = (half * 2 - 1) / bays;
    for (let i = 0; i <= bays; i++) {
        const x = -half + 0.5 + i * wide;
        addBox(put, '#d3cfc3', [x - 0.07, x + 0.07], [0, 1.24], [-0.05, 0.09]);
        put(new CylinderGeometry(0.09, 0.05, 0.05, 8), '#4d423a', [x, 1.262, 0.02]);
        if (i === bays) continue;
        const [a, b] = [x + 0.1, x + wide - 0.1];
        addBox(put, GLASS, [a, b], [0.03, 0.38], [-0.02, 0.015]);
        addBox(put, '#b9bab5', [a, b], [0.42, 0.47], [-0.02, 0.17]);
        const upper = i % 3 === 1 ? '#5b8296' : '#f0f0ec';
        addBox(put, upper, [a, b], [0.56, 0.98], [-0.02, 0.02]);
        const tint = ['#e6c86a', '#d99ab5', '#8cc3c9'][i % 3] ?? PALE;
        addBox(put, tint, [a, b], [1, 1.03], [-0.02, 0.025]);
    }
}

function addHallCorner(pieces: Pieces, x: number, z: number, turn: number): void {
    const put = pieces.group(x, z, 1, { turn });
    const line = (y: (share: number) => number, out: number) =>
        Array.from({ length: 9 }, (_, i) => {
            const share = i / 4 - 1;
            return [share * 0.58, y(share), out - 0.06 + share * share * 0.12];
        });
    const top = (share: number) => 1.32 + share * share * 0.2;
    put(
        band(
            line(() => 0, 0),
            line(top, 0),
        ),
        '#c2c2bb',
        [0, 0, 0],
    );
    put(band(line(top, 0), line(top, -0.08)), '#8f918d', [0, 0, 0]);
    put(
        band(
            line(top, -0.08),
            line(() => 0, -0.08),
        ),
        '#b3b3ac',
        [0, 0, 0],
    );
    addBox(put, GLASS, [-0.2, 0.2], [0, 0.42], [-0.12, -0.03]);
    const shade = new CylinderGeometry(0.36, 0.36, 0.06, 16, 1, false, -Math.PI / 2, Math.PI);
    put(shade, '#55585e', [0, 0.5, -0.07]);
    const badge = new CylinderGeometry(0.11, 0.11, 0.05, 16).rotateX(Math.PI / 2);
    put(badge, '#d31f2c', [0, 0.85, 0.005]);
}

// The trading post in its stepped temple of tan stone, half lost in creepers.
export const TEMPLE = { x: [-55.35, -52.6], z: [-6.7, -1.5] } as const;
const TOWER = { x: [-55.93, -55.23], z: [-2.95, -2.25] } as const;

function addTemple(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const [STONE, VINE] = ['#a98d69', '#50693a'];
    for (const [x, z, low, high] of [
        [TEMPLE.x, TEMPLE.z, 0, 0.6],
        [[-55.05, -52.8], [-6.5, -2.9], 0.58, 0.86],
        [[-54.9, -53.1], [-4.98, -3.1], 0.84, 1.06],
        [[-54.35, -53.6], [-4.7, -3.75], 1.04, 1.3],
        [TOWER.x, TOWER.z, 0, 1.45],
        [[-55.84, -55.32], [-2.86, -2.34], 1.43, 1.78],
        [[-55.75, -55.4], [-2.78, -2.42], 1.76, 2.1],
    ] as const) {
        addBox(put, STONE, x, [low, high], z);
    }
    // Tall windows, lit amber, on every side of the tower
    const [tx, tz] = [-55.58, -2.6];
    for (const [low, high, half] of [
        [0.98, 1.36, 0.35],
        [1.5, 1.72, 0.26],
    ] as const) {
        for (const at of [-0.12, 0.12]) {
            const slit: Span = [at - 0.035, at + 0.035];
            for (const side of [-1, 1]) {
                const face: Span = [side * half - 0.012, side * half + 0.012];
                const [ax, az]: readonly [Span, Span] = [
                    [tx + slit[0], tx + slit[1]],
                    [tz + slit[0], tz + slit[1]],
                ];
                addBox(put, '#e0902a', ax, [low, high], [tz + face[0], tz + face[1]], WALL.neon);
                addBox(put, '#e0902a', [tx + face[0], tx + face[1]], [low, high], az, WALL.neon);
            }
        }
    }
    const dish = new ConeGeometry(0.16, 0.08, 12, 1, true).rotateX(Math.PI + 0.9);
    put(dish, '#c9c4b4', [-53.98, 1.4, -4.1]);
    addBox(put, '#6a665a', [-54, -53.96], [1.28, 1.42], [-4.16, -4.12]);
    // Two rows of dark beams over the terrace on its roof, half hidden by creepers
    for (const z of [-2.72, -2.1, -1.4]) {
        addBox(put, '#4a3a2c', [-55.25, -52.65], [0.78, 0.82], [z - 0.025, z + 0.025]);
        for (const x of [-55.2, -53.95, -52.7]) {
            addBox(put, '#4a3a2c', [x - 0.025, x + 0.025], [0.58, 0.8], [z - 0.02, z + 0.02]);
        }
    }
    for (let i = 0; i < 17; i++) {
        const x = -55.2 + i * 0.156;
        const slat: Span = [x - 0.022, x + 0.022];
        addBox(put, i % 5 ? '#5b4836' : VINE, slat, [0.81, 0.845], [-2.8, i % 2 ? -1.3 : -1.36]);
    }
    addFront(pieces, {
        ...{ from: [-55.35, -1.5], to: [-52.6, -1.5], posts: '#4f3d2c', shade: '#6a5a45' },
    });
}

// The monorail's western station, roofed by seven overlapping leaves of blue-grey metal.
const STATION = { west: -52.4, east: -50.8, north: -6.95, south: -0.5 } as const;

function addStationRoof(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const { west, east, north, south } = STATION;
    const [LEAF, RIB, MAST] = ['#2e4a63', '#5f93cc', '#dfe4e8'];
    const wide = (south - north) / 7;
    const bow = (z: number, lift: number, reach: number) =>
        Array.from({ length: 7 }, (_, i) => {
            const share = i / 6;
            const x = west + (east + reach - west) * share;
            return [x, 1.46 + lift + Math.sin(share * Math.PI) * 0.26, z] as const;
        });
    // Each leaf but the first ends in a rounded tip on the side of the street
    for (let i = 1; i < 7; i++) {
        const z = north + (i + 0.36) * wide;
        const tip = new CylinderGeometry(1, 1, 0.03, 12, 1, false, 0, Math.PI);
        put(tip.scale(0.34, 1, wide * 0.36), LEAF, [east - 0.08, 1.5, z]);
    }
    for (let i = 0; i < 7; i++) {
        const z = north + i * wide;
        put(band(bow(z + wide + 0.06, 0.1, 0.12), bow(z, 0.02, -0.04)), LEAF, [0, 0, 0]);
        addPipe(put, RIB, bow(z + 0.03, 0.01, 0), 0.022, 5);
        for (const x of [west, east]) {
            const post = [x - 0.03, x + 0.03] as const;
            addBox(put, RIB, post, [0, 1.48], [z, z + 0.06]);
        }
        const [foot, tip] = [
            [east, 1.4, z + 0.03],
            [east + 0.2, 1.72, z + 0.03],
        ] as const;
        addPipe(put, MAST, [foot, tip], 0.018, 5);
    }
    addBox(put, '#cfc8ba', [west - 0.02, west + 0.42], [0, 0.42], [-6.6, -0.8]);
    // The round-ended canopy over its gates
    addOval(put, [-51.45, 0.7, -0.12], [0.52, 0.4], '#eef0f0');
    addOval(put, [-51.45, 0.735, -0.12], [0.55, 0.43], '#2f5f96');
    for (const x of [-51.8, -51.1])
        addBox(put, '#dfe4e8', [x - 0.03, x + 0.03], [0, 0.69], [-0.15, -0.09]);
}

export const STAGE = { x: -56.25, z: 2.78, wide: 0.68, deep: 0.44 } as const;
export const LAWN = { x: [-57.15, -55.6], z: [3.4, 7.05] } as const;
// The torches along both sides of the lawn.
const TORCHES = LAWN.x.flatMap((x) => [3.9, 6.6].map((z): Spot => [x, z]));
const OVALS = [
    { x: -54.88, z: 7.4, wide: 0.6, deep: 0.46, turn: 0.4, posts: [-0.35, 0.35] },
    { x: -58.95, z: 10.75, wide: 1.5, deep: 0.5, turn: -0.7, posts: [-0.95, -0.3, 0.35, 0.95] },
] as const;

// The white oval stage at the head of the lawn, with its lattice spire.
function addStage(pieces: Pieces): void {
    const put = pieces.group(STAGE.x, STAGE.z);
    const { wide, deep } = STAGE;
    addOval(put, [0, 0.045, 0], [wide, deep], '#5f5a55');
    addOval(put, [0, 0.72, 0], [wide + 0.12, deep + 0.14], '#f4f3ee');
    for (const [x, z] of [
        [-0.5, 0.12],
        [-0.3, -0.26],
        [0.3, -0.26],
        [0.5, 0.12],
    ] as const) {
        const lean = new CylinderGeometry(0.035, 0.05, 0.68, 8);
        put(lean, '#f4f3ee', [x, 0.36, z], (post) => (post.rotation.z = x < 0 ? 0.12 : -0.12));
    }
    // Blue spots under the canopy's rim
    for (const x of [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45]) {
        addBox(put, '#4050ff', [x - 0.02, x + 0.02], [0.665, 0.69], [0.28, 0.32], WALL.neon);
    }
    const wall = pieces.group(STAGE.x - 0.72, STAGE.z + 0.32);
    addScreen(wall, [-0.4, 0.05], [0, 0.42], SCREEN);
    addStageSpire(pieces);
    addTorches(pieces);
}

// The spire: two blades joined by rungs.
function addStageSpire(pieces: Pieces): void {
    const mast = pieces.group(STAGE.x + 0.55, STAGE.z - 0.3);
    addPipe(
        mast,
        '#f4f3ee',
        [
            [-0.1, 0, 0],
            [0.04, 1.75, 0],
        ],
        0.022,
        5,
    );
    addPipe(
        mast,
        '#f4f3ee',
        [
            [0.12, 0, 0],
            [0.04, 1.75, 0],
        ],
        0.022,
        5,
    );
    for (const y of [0.85, 1, 1.15, 1.3, 1.45]) {
        const reach = 0.11 * (1 - y / 1.75) + 0.02;
        addBox(
            mast,
            '#dfe3e2',
            [0.02 - reach, 0.03 + reach],
            [y - 0.012, y + 0.012],
            [-0.01, 0.01],
        );
    }
}

function addTorches(pieces: Pieces): void {
    const green = pieces.group(0, 0);
    for (const [x, z] of TORCHES) {
        addPipe(
            green,
            '#e9e8e2',
            [
                [x, 0, z],
                [x, 0.91, z],
            ],
            0.018,
            5,
        );
        green(new ConeGeometry(0.045, 0.12, 6), '#e9b64a', [x, 0.95, z]);
    }
}

function addOvals(pieces: Pieces): void {
    for (const { x, z, wide, deep, turn, posts } of OVALS) {
        const put = pieces.group(x, z, 1, { turn });
        addOval(put, [0, 0.56, 0], [wide, deep], '#f4f3ee');
        for (const at of posts) addBox(put, PALE, [at - 0.03, at + 0.03], [0, 0.54], [-0.03, 0.03]);
    }
    const [hole] = OVALS;
    const put = pieces.group(hole.x, hole.z, 1, { turn: hole.turn });
    addOval(put, [0.1, 0.57, 0], [0.34, 0.24], '#3f4a3e');
    for (let i = 0; i < 7; i++) {
        const [x, long] = [-0.14 + i * 0.08, 0.22 - Math.abs(i - 3) * 0.035];
        addBox(put, '#dfded8', [x - 0.012, x + 0.012], [0.59, 0.625], [-long, long]);
    }
}

// The round hut beside the walk to the bridge.
export const HUT = { x: -50, z: -1.2, radius: 0.42 } as const;

function addHut(pieces: Pieces): void {
    const put = pieces.group(HUT.x, HUT.z);
    put(new CylinderGeometry(HUT.radius, HUT.radius, 0.42, 14), '#c9a77a', [0, 0.21, 0]);
    put(new CylinderGeometry(HUT.radius + 0.01, HUT.radius + 0.01, 0.2, 14), GLASS, [0, 0.25, 0]);
    put(new CylinderGeometry(0.58, 0.6, 0.16, 14), '#d3b68d', [0, 0.08, 0]);
    put(new ConeGeometry(0.5, 0.2, 14), '#6c727b', [0, 0.51, 0]);
    put(new ConeGeometry(0.08, 0.14, 6), '#dd9a4e', [0, 0.64, 0]);
}

export function addDowntownWest(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    SHOPS.forEach((block) => addBlockHouse(put, block));
    addBrickShop(pieces);
    addDumplingHouse(pieces);
    addMarketFronts(pieces);
    addPubFronts(pieces);
    addSportsHall(pieces);
    addTemple(pieces);
    addStationRoof(pieces);
    addStage(pieces);
    addOvals(pieces);
    addHut(pieces);
}

export const downtownWestFootprints = (): readonly Flat[] => [
    ...SHOPS.map(({ outline }) => flatOf(outline)),
    boxFootprint(DUMPLINGS.x, DUMPLINGS.z),
    boxFootprint([-60.95, -58.7], [8.15, 9.3]),
    boxFootprint(HALL.x, HALL.z),
    boxFootprint(TEMPLE.x, TEMPLE.z),
    boxFootprint(TOWER.x, TOWER.z),
    boxFootprint([STATION.west, -51.9], [-6.6, -0.8]),
    ...[-51.8, -51.1].map((x) => circle(x, -0.12, 0.05)),
    circle(DRUM.x, DRUM.z, DRUM.radius + 0.03),
    circle(HUT.x, HUT.z, 0.62),
    ...TORCHES.map(([x, z]) => circle(x, z, 0.045)),
    boxFootprint(
        [STAGE.x - STAGE.wide, STAGE.x + STAGE.wide],
        [STAGE.z - STAGE.deep, STAGE.z + STAGE.deep],
    ),
];

// A ring of twelve corners has to be this much wider to hold a true oval.
const ROUND = 1.04;

// Roofs on posts, and eaves that reach well beyond their walls.
export const downtownWestCovers = (): readonly Flat[] => [
    ...[...OVALS, { ...STAGE, wide: 0.82, deep: 0.6, turn: 0 }].map(({ x, z, wide, deep, turn }) =>
        circle(0, 0, 1).map((_, i, unit) => {
            const [across, along] = [
                (unit[i - (i % 2)] ?? 0) * wide * ROUND,
                (unit[i - (i % 2) + 1] ?? 0) * deep * ROUND,
            ];
            const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
            return i % 2 ? z - across * sin + along * cos : x + across * cos + along * sin;
        }),
    ),
    boxFootprint(
        [STATION.west - 0.1, STATION.east + 0.3],
        [STATION.north - 0.35, STATION.south + 0.35],
    ),
    // The canopy over the station's gates
    boxFootprint([-52.05, -50.85], [-0.6, 0.36]),
    boxFootprint([TEMPLE.x[0] - 0.05, TEMPLE.x[1] + 0.05], [TEMPLE.z[0], TEMPLE.z[1] + 0.25]),
    boxFootprint([-60.95, -57.3], [3.55, 8.35]),
    circle(DRUM.x, DRUM.z, 1.15),
    boxFootprint([HALL.x[0], HALL.x[1] + 0.18], [HALL.z[0], HALL.z[1] + 0.18]),
    boxFootprint([-52.62, -51.5], [2.38, 3.5]),
    // The sports hall's corners and annexe, and the fronts of the shops and the pub
    ...HALL.x.flatMap((x) => HALL.z.map((z) => circle(x, z, 0.62))),
    boxFootprint([-64.3, HALL.x[0]], [-2.7, -0.7]),
    boxFootprint([-54.15, -53.6], [3.5, 9.35]),
    boxFootprint([-57.1, -54], [8.8, 9.1]),
];
