import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    Group,
    SphereGeometry,
    type Object3D,
} from 'three';

import { WALL } from '../scene/architecture';
import type { Uniforms } from '../scene/materials';
import { around, createPieces, type Pieces, type Put } from '../scene/pieces';
import { between, createRandom } from '../scene/random';
import { slopes, wedge } from '../scene/shapes';
import { addHorse, addHorseLeg, HIP_HEIGHT, HORSE_HIPS } from '../scene/street-models';
import { addFence, addTimber } from '../scene/timber';
import { recoloured } from './colours';
import type { OldPark } from './old-park';
import { BANDSTAND, CORRAL } from './plots';
import type { Hang, Signs } from './signs';
import { looksAt, sidesOf, slab } from './solids';
import { addBazaar, addBridges, addFrontierStreet, addJungleGate } from './west-side';

const [LOG, DARK, PLANK, SHAKE] = ['#7d5a3c', '#54402f', '#8f7354', '#6e5a48'];
const [WHITE, THATCH] = ['#f3eee0', '#9c8557'];
const IRON = '#3f6f58';
const STREET = [-9.6, -34.6] as const;

// The sharpened logs on both sides of the gate, and the two square blockhouses over it.
function addStockade(pieces: Pieces, signs: Signs): void {
    const wall = (x0: number, z0: number, x1: number, z1: number) => {
        const count = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.1);
        const put = pieces.group(0, 0);
        for (let i = 0; i < count; i++) {
            const share = (i + 0.5) / count;
            const [x, z] = [x0 + (x1 - x0) * share, z0 + (z1 - z0) * share];
            const tall = 0.62 + (i % 3) * 0.025;
            put(new CylinderGeometry(0.048, 0.052, tall, 6), i % 2 ? LOG : '#8a6646', [
                x,
                tall / 2,
                z,
            ]);
            put(new ConeGeometry(0.048, 0.09, 6), '#a5805a', [x, tall + 0.045, z]);
        }
    };
    wall(-7, -36.2, -7, -34.3);
    wall(-7, -32.4, -7, -30.8);
    for (const z of [-34.15, -32.55]) {
        const put = pieces.group(-7, z);
        put(new BoxGeometry(0.44, 0.85, 0.44), LOG, [0, 0.42, 0], undefined, WALL.logs);
        put(new BoxGeometry(0.6, 0.34, 0.6), '#8a6646', [0, 1, 0], undefined, WALL.logs);
        put(slopes(0.74, 0.32, 0.74, 0.05), SHAKE, [0, 1.33, 0]);
    }
    const gate = pieces.group(-7, -33.35);
    gate(new BoxGeometry(0.12, 0.1, 1.3), DARK, [0, 0.92, 0]);
    gate(new BoxGeometry(0.05, 0.2, 1.02), PLANK, [0.06, 0.78, 0]);
    const look = { board: PLANK, ink: '#f3e6c4', face: 'slab' } as const;
    for (const way of [-1, 1])
        signs.group(-7, -33.35, { turn: (way * Math.PI) / 2 })(
            'FRONTIERLAND',
            look,
            [0.98, 0.17],
            [0, 0.78, way * 0.06 + 0.028],
        );
}

function addShops(pieces: Pieces, park: OldPark): void {
    for (const outline of park.halls.frontier) {
        pieces.group(0, 0)(slab(outline, 0.6), PLANK, [0, 0, 0], undefined, WALL.planks);
        // Tarred roofs, which only the park's own aerial photographers ever saw.
        pieces.group(0, 0)(slab(outline, 0.012), '#8b857a', [0, 0.6, 0]);
        for (const side of sidesOf(outline)) {
            if (side.length < 0.55) continue;
            const put = pieces.group(side.x, side.z, 1, { turn: side.turn });
            const north = looksAt(side, STREET);
            const roof = north ? SHAKE : THATCH;
            put(new BoxGeometry(side.length + 0.05, 0.03, 0.42), roof, [0, 0.42, 0.18], (porch) => {
                porch.rotation.x = 0.28;
            });
            if (north) put(new BoxGeometry(side.length * 0.9, 0.24, 0.05), LOG, [0, 0.7, 0]);
        }
    }
    // Roofs of shingle on the frontier's side and of thatch or tin on the jungle's.
    for (const [x, z, wide, deep, colour, turn] of [
        [-11.4, -31.6, 1.5, 2.2, SHAKE, 1.57],
        [-9.6, -30.4, 1.5, 2, '#8a7a62', 0],
        [-10, -28.9, 1.2, 2.4, THATCH, 1.4],
        [-12.6, -28.5, 1, 1.3, '#8c5a46', 0.6],
        [-14.2, -27.1, 0.9, 1.1, THATCH, 0.8],
        [-12.3, -27.1, 0.8, 1, THATCH, 1.2],
    ] as const)
        pieces.group(x, z, 1, { turn })(wedge(wide, 0.42, deep), colour, [0, 0.58, 0]);
}

// White, with a balcony all the way round and a golden horseshoe over the door.
function addHorseshoe(put: Put, hang: Hang): void {
    put(new BoxGeometry(1.6, 0.95, 1.5), '#ead9a4', [0, 0.47, 0], undefined, WALL.victorian);
    put(new BoxGeometry(1.75, 0.07, 1.65), WHITE, [0, 0.97, 0]);
    put(new BoxGeometry(1.6, 0.02, 1.5), '#8f897d', [0, 1.01, 0]);
    for (const [x, z] of [
        [-0.4, -0.3],
        [0.45, -0.1],
    ] as const)
        put(new BoxGeometry(0.22, 0.12, 0.2), '#a9a499', [x, 1.07, z]);
    // The curved top over the name.
    const crown = new CylinderGeometry(0.43, 0.43, 0.05, 20, 1, false, Math.PI / 2, Math.PI);
    put(crown.rotateX(Math.PI / 2).scale(1, 0.42, 1), WHITE, [0, 1.25, 0.83]);
    put(new BoxGeometry(2.06, 0.04, 1.96), WHITE, [0, 0.47, 0]);
    put(new BoxGeometry(2.06, 0.03, 1.96), '#d9d2bf', [0, 0.84, 0]);
    for (let i = 0; i < 6; i++)
        for (const [x, z] of [
            [-1 + i * 0.4, 0.95],
            [1, -0.95 + i * 0.38],
        ] as const) {
            put(new BoxGeometry(0.035, 0.84, 0.035), WHITE, [x, 0.42, z]);
        }
    addFence(
        put,
        [
            [-1, 0.49, 0.96],
            [1, 0.49, 0.96],
            [1, 0.49, -0.95],
        ],
        { colour: WHITE, height: 0.13 },
    );
    put(new BoxGeometry(1.7, 0.1, 0.05), '#ead9a4', [0, 1.04, 0.82]);
    put(new BoxGeometry(0.86, 0.26, 0.05), WHITE, [0, 1.13, 0.83]);
    const [top, cloth] = [
        { board: WHITE, ink: '#2c2a2a', face: 'slab' },
        { board: '#e6c04a', ink: '#a83a30', face: 'slab' },
    ] as const;
    hang("SLUE-FOOT SUE'S\nGOLDEN HORSESHOE", top, [0.82, 0.21], [0, 1.13, 0.86]);
    for (const x of [-0.76, -0.54, 0.54, 0.76])
        put(new SphereGeometry(0.03, 7, 5), WHITE, [x, 1.13, 0.82]);
    put(new BoxGeometry(1.1, 0.1, 0.01), '#e6c04a', [0, 0.56, 0.99]);
    hang('GOLDEN HORSESHOE REVUE', cloth, [1.08, 0.09], [0, 0.56, 1]);
}

const LODGE = '#e6d6b2';
function addTepee(put: Put, i: number): void {
    put(new ConeGeometry(0.3, 0.72, 9, 1, true), LODGE, [0, 0.36, 0]);
    put(new ConeGeometry(0.305, 0.2, 9, 1, true).scale(1, 1, 1), LODGE, [0, 0.1, 0]);
    put(
        new CylinderGeometry(0.17, 0.2, 0.07, 9, 1, true),
        ['#a8443a', '#3f6f8a', '#c9963c'][i % 3] ?? '#a8443a',
        [0, 0.3, 0],
    );
    put(
        new BoxGeometry(0.12, 0.24, 0.02),
        DARK,
        [0, 0.12, 0.26],
        (flap) => (flap.rotation.x = -0.39),
    );
    for (const [x, z] of [
        [0.07, 0.03],
        [-0.06, 0.05],
        [0, -0.07],
    ] as const)
        addTimber(put, DARK, [0, 0.66, 0], [x, 0.86, z], 0.012);
}

const COATS = [
    { '#8a4a22': '#4a2e1e', '#e0c28a': '#1f1814', '#efe6d6': '#4a2e1e' },
    { '#8a4a22': '#6b5a48', '#e0c28a': '#3a3028', '#efe6d6': '#8a7a66' },
] as const;

function addTeam(
    put: Put,
    coat: (typeof COATS)[number],
    count: number,
    from: number,
    gap: number,
): void {
    for (let i = 0; i < count; i++) {
        const [x, z] = [
            gap ? (i % 2 ? 0.07 : -0.07) : 0,
            from + Math.floor(i / (gap ? 2 : 1)) * 0.42,
        ];
        const moved = recoloured(
            (shape, colour, [px, py, pz], ...rest) =>
                put(shape, colour, [px + x, py, pz + z], ...rest),
            coat,
        );
        addHorse(moved);
        for (const [hx, hz] of HORSE_HIPS)
            addHorseLeg((shape, colour, [px, py, pz], ...rest) =>
                moved(shape, colour, [px + hx, py + HIP_HEIGHT, pz + hz], ...rest),
            );
    }
}

function addWheels(put: Put, colour: string, half: number): void {
    for (const side of [-1, 1])
        for (const [z, radius] of [
            [-half, 0.075],
            [half, 0.058],
        ] as const)
            put(new CylinderGeometry(radius, radius, 0.02, 12).rotateZ(Math.PI / 2), colour, [
                side * 0.11,
                radius,
                z,
            ]);
}

function addStagecoach(put: Put): void {
    addWheels(put, '#d9b23c', 0.17);
    put(new BoxGeometry(0.17, 0.17, 0.28), '#8a2f24', [0, 0.21, 0]);
    put(new BoxGeometry(0.175, 0.07, 0.2), '#2c2622', [0, 0.24, 0]);
    put(new BoxGeometry(0.19, 0.02, 0.34), '#5a2018', [0, 0.305, 0]);
    put(new BoxGeometry(0.14, 0.05, 0.1), '#5a4030', [0, 0.18, 0.2]);
    put(new CylinderGeometry(0.02, 0.026, 0.1, 6), '#4a5a78', [0, 0.27, 0.19]);
    addTeam(put, COATS[0], 4, 0.46, 1);
}

function addWagon(put: Put, colour: string): void {
    addWheels(put, '#a8443a', 0.2);
    put(new BoxGeometry(0.17, 0.08, 0.5), colour, [0, 0.15, 0]);
    const cover = new CylinderGeometry(0.11, 0.11, 0.5, 10, 1, false, 0, Math.PI);
    put(cover.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#f2ecdc', [0, 0.2, 0]);
    addTeam(put, COATS[0], 2, 0.48, 1);
}

export const SAND_BANKS = [
    [-18.4, -52, 0.7],
    [-12.6, -53.6, 0.85],
    [-10, -51.2, 0.5],
    [-19.6, -49.2, 0.45],
    [-12.2, -42.6, 0.42],
    [-20.6, -44.4, 0.4],
] as const;
// Bare banks of pale sand, and the tall cactuses that Walt Disney had brought in.
function addDesert(pieces: Pieces): void {
    const random = createRandom(41);
    for (const [x, z, size] of SAND_BANKS) {
        const put = pieces.group(x, z, size, { turn: x });
        for (const [dx, dz, wide, tall] of [
            [0, 0, 1.1, 0.7],
            [0.9, 0.3, 0.8, 0.5],
            [-0.8, 0.4, 0.7, 0.36],
        ] as const) {
            put(new CylinderGeometry(wide * 0.7, wide, tall, 7), '#c4a880', [dx, tall / 2, dz]);
            put(new CylinderGeometry(wide * 0.74, wide * 0.72, tall * 0.2, 7), '#d9c7a2', [
                dx,
                tall * 0.9,
                dz,
            ]);
        }
    }
    for (let i = 0; i < 26; i++) {
        const [x, z] = [between(random, -20, -8), between(random, -54, -39)];
        const [put, tall] = [pieces.group(x, z, 1, { turn: i }), between(random, 0.3, 0.55)];
        put(new CylinderGeometry(0.03, 0.035, tall, 6), '#6f8a4e', [0, tall / 2, 0]);
        put(new BoxGeometry(0.17, 0.03, 0.03), '#6f8a4e', [0, tall * 0.5, 0]);
        for (const side of [-1, 1])
            put(new CylinderGeometry(0.018, 0.018, tall * 0.35, 5), '#6f8a4e', [
                side * 0.08,
                tall * 0.65,
                0,
            ]);
    }
}

function addTrails(pieces: Pieces): void {
    addStagecoach(pieces.group(-17.4, -47.2, 1, { turn: 2 }));
    addStagecoach(pieces.group(-11.6, -37.6, 1, { turn: -1.5 }));
    addWagon(pieces.group(-8.6, -46.3, 1, { turn: -0.6 }), '#4a6f96');
    addWagon(pieces.group(-21.8, -43.6, 1, { turn: 0.4 }), '#8a6a44');
    // One string of mules, nose to tail.
    for (let i = 0; i < 7; i++) {
        const angle = -0.9 + i * 0.2;
        const put = pieces.group(-14.4 - Math.sin(angle) * 2.2, -45 + Math.cos(angle) * 1.4, 0.82, {
            turn: angle + 1.7,
        });
        addTeam(put, COATS[1], 1, 0, 0);
        put(
            new CylinderGeometry(0.03, 0.045, 0.1, 6),
            ['#c8453c', '#3f6da8', '#e6d9b8'][i % 3] ?? '#c8453c',
            [0, 0.34, 0],
        );
        put(new SphereGeometry(0.024, 6, 5), '#d9a37c', [0, 0.41, 0]);
    }
    const corral = pieces.group(...CORRAL);
    corral(new BoxGeometry(1.4, 0.4, 0.6), LOG, [0, 0.2, 0], undefined, WALL.logs);
    corral(wedge(0.8, 0.26, 1.6).rotateY(Math.PI / 2), SHAKE, [0, 0.4, 0]);
    addFence(
        corral,
        [
            [-1.4, 0, -0.5],
            [-1.4, 0, 0.9],
            [1.4, 0, 0.9],
            [1.4, 0, -0.5],
        ],
        { colour: PLANK },
    );
}

// Where a band in straw hats played by the water, under a shingled roof on iron lacework.
function addBandstand(put: Put): void {
    put(new CylinderGeometry(0.46, 0.48, 0.09, 8), '#8a6c4c', [0, 0.05, 0]);
    put(new ConeGeometry(0.58, 0.2, 8), '#4f463c', [0, 0.68, 0]);
    put(new CylinderGeometry(0.44, 0.44, 0.07, 8, 1, true), IRON, [0, 0.56, 0]);
    around(8, (angle) => {
        const [x, z] = [Math.sin(angle) * 0.43, Math.cos(angle) * 0.43];
        put(new BoxGeometry(0.03, 0.5, 0.03), IRON, [x, 0.33, z]);
    });
}

// The Mark Twain's landing on the east bank, and the keel boats' small one across the water.
function addLandings(pieces: Pieces, signs: Signs): void {
    const dock = pieces.group(-14.8, -35);
    dock(new BoxGeometry(0.8, 0.07, 2.8), '#8a6c4c', [0, 0.05, 0]);
    dock(new BoxGeometry(0.62, 0.03, 1.9), IRON, [0.05, 0.56, 0]);
    dock(new BoxGeometry(0.66, 0.04, 1.94), '#8fb09a', [0.05, 0.595, 0]);
    for (const [x, z, size] of [
        [0.2, 1.15, 0.13],
        [0.05, 1.22, 0.1],
        [0.18, -1.15, 0.12],
    ] as const)
        dock(new BoxGeometry(size, size, size), '#a88a5e', [x, 0.085 + size / 2, z]);
    for (const z of [-0.85, 0, 0.85])
        for (const x of [-0.2, 0.3]) dock(new BoxGeometry(0.03, 0.5, 0.03), IRON, [x, 0.31, z]);
    for (const z of [-0.42, 0.42])
        for (const x of [-0.2, 0.3]) dock(new BoxGeometry(0.01, 0.07, 0.84), IRON, [x, 0.5, z]);
    addBandstand(pieces.group(...BANDSTAND));
    const keel = pieces.group(-27, -32.4, 1, { turn: 0.75 });
    keel(new BoxGeometry(1.1, 0.06, 0.4), '#8a6c4c', [0, 0.05, 0.2]);
    keel(new BoxGeometry(0.6, 0.36, 0.42), PLANK, [0, 0.18, -0.35], undefined, WALL.planks);
    keel(wedge(0.8, 0.2, 0.6), SHAKE, [0, 0.36, -0.35]);
    keel(new BoxGeometry(0.62, 0.13, 0.012), '#f0e6cc', [0, 0.5, 0.0]);
    const look = { board: '#f0e6cc', ink: '#8a2f24', face: 'slab' } as const;
    signs.group(-27, -32.4, { turn: 0.75 })(
        "Mike Fink's\nKEEL BOAT RIDE",
        look,
        [0.6, 0.12],
        [0, 0.5, 0.01],
    );
}

// Thatched huts over the jungle's river, where the boats took on their passengers.
function addJungleDock(pieces: Pieces): void {
    const put = pieces.group(-9, -26.1, 1, { turn: 0.16 });
    put(new BoxGeometry(2.4, 0.06, 0.6), '#8a6c4c', [0, 0.06, 0.1]);
    put(new BoxGeometry(1.1, 0.42, 0.42), '#c9b283', [0, 0.27, -0.1], undefined, WALL.planks);
    put(slopes(1.7, 0.4, 0.95, 0.3), THATCH, [0, 0.66, 0]);
    put(new BoxGeometry(0.42, 0.34, 0.42), '#c9b283', [0, 0.95, 0]);
    put(slopes(0.7, 0.3, 0.7, 0.05), THATCH, [0, 1.22, 0]);
    for (const x of [-1, 1]) {
        put(slopes(0.7, 0.24, 0.8, 0.2), THATCH, [x, 0.52, 0.05]);
        for (const z of [-0.25, 0.32])
            put(new CylinderGeometry(0.02, 0.02, 0.42, 5), DARK, [x, 0.24, z]);
    }
}

// An explorer's launch under a striped canopy.
export function addLaunch(put: Put, stripe: string): void {
    put(new BoxGeometry(0.26, 0.1, 0.78), '#f1ead8', [0, 0.05, 0]);
    put(new ConeGeometry(0.13, 0.2, 4).rotateX(Math.PI / 2), '#f1ead8', [0, 0.05, 0.48]);
    put(new BoxGeometry(0.2, 0.05, 0.6), '#7a5638', [0, 0.1, 0]);
    for (let i = 0; i < 8; i++)
        put(new BoxGeometry(0.3, 0.02, 0.09), i % 2 ? '#f6f0e2' : stripe, [
            0,
            0.36,
            -0.32 + i * 0.09,
        ]);
    for (const x of [-0.12, 0.12])
        for (const z of [-0.33, 0.3]) put(new BoxGeometry(0.014, 0.28, 0.014), DARK, [x, 0.22, z]);
    put(new CylinderGeometry(0.025, 0.025, 0.12, 6), '#2a2624', [0, 0.42, -0.2]);
}

export function createFrontierland(park: OldPark, uniforms: Uniforms, signs: Signs): Object3D {
    const at = (id: string) => park.spots[id] ?? ([0, 0] as const);
    const pieces = createPieces({ windowed: true });
    addStockade(pieces, signs);
    addShops(pieces, park);
    const [hx, hz] = at('golden-horseshoe');
    const south = { turn: Math.PI };
    addHorseshoe(pieces.group(hx, hz, 0.94, south), signs.group(hx, hz, { ...south, scale: 0.94 }));
    const [vx, vz] = at('indian-village');
    [
        [0, 0],
        [-0.9, 0.5],
        [0.8, 0.6],
        [-0.2, 1.1],
        [1.5, -0.1],
    ].forEach(([dx = 0, dz = 0], i) =>
        addTepee(pieces.group(vx + dx, vz + dz, 1, { turn: i * 1.1 }), i),
    );
    addDesert(pieces);
    addTrails(pieces);
    addLandings(pieces, signs);
    addJungleDock(pieces);
    addBridges(pieces);
    addFrontierStreet(pieces, signs);
    const gate = { turn: 1.75 };
    addJungleGate(pieces.group(-5.8, -30.8, 1, gate), signs.group(-5.8, -30.8, gate));
    addBazaar(pieces.group(-9.6, -27.75, 1, { turn: 0.16 }));
    return new Group().add(pieces.build(uniforms));
}
