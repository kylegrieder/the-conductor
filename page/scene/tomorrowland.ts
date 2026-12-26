import {
    BoxGeometry,
    CatmullRomCurve3,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Shape,
    SphereGeometry,
    TorusGeometry,
    Vector2,
    Vector3,
    type BufferGeometry,
    type Mesh,
    type Object3D,
} from 'three';

import type { Flat, ResortMap } from '../map/types';
import { addAutopia } from './autopia';
import type { Uniforms } from './materials';
import { BEAM_HEIGHT } from './monorail-line';
import { points } from './outline';
import { createPieces, type Pieces, type Put } from './pieces';
import { sweep } from './sweep';

type Spot = readonly [x: number, z: number];

const WHITE = '#f1efe8';
const NAVY = '#232f5e';
const PURPLE = '#7e4c9e';
const TEAL = '#4fb3cb';
const TAN = '#c9ad80';
const ORANGE = '#db6a22';
const DECK_HEIGHT = 0.7;
const SIDES = [-1, 1] as const;

const turned =
    (angle: number, tip = 0) =>
    (piece: Object3D): void => {
        piece.rotation.order = 'YXZ';
        piece.rotation.set(tip, angle, 0);
    };

function slab(outline: Flat, thickness: number): BufferGeometry {
    const shape = new Shape(points(outline).map(({ x, y }) => new Vector2(x, -y)));
    const plate = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
    return plate.rotateX(-Math.PI / 2);
}

const trackCurve = (line: Flat): CatmullRomCurve3 =>
    new CatmullRomCurve3(
        points(line).map(({ x, y }) => new Vector3(x, DECK_HEIGHT, y)),
        false,
        'centripetal',
    );

export function peopleMoverPylons({ peoplemover }: ResortMap): readonly Spot[] {
    return peoplemover.flatMap((line) => {
        const curve = trackCurve(line);
        const count = Math.floor(curve.getLength() / 1.5);
        return Array.from({ length: count + 1 }, (_, i): Spot => {
            const { x, z } = curve.getPointAt((i + 0.5) / (count + 1));
            return [x, z];
        });
    });
}

// The PeopleMover closed in 1995, but its track still crosses the land.
function addPeopleMover(put: Put, map: ResortMap): void {
    for (const line of map.peoplemover) {
        const curve = trackCurve(line);
        const steps = Math.ceil(curve.getLength() / 0.35);
        put(sweep(curve, steps, 0.42, 0.08), '#d5d3cc', [0, 0, 0]);
        put(sweep(curve, steps, 0.46, 0.03), '#b99a5a', [0, 0, 0]);
        put(sweep(curve, steps, 0.05, 0.03), '#77787a', [0, 0.05, 0]);
    }
    for (const [x, z] of peopleMoverPylons(map)) {
        const pylon = new CylinderGeometry(0.13, 0.05, DECK_HEIGHT - 0.04, 6);
        put(pylon, WHITE, [x, (DECK_HEIGHT - 0.04) / 2, z]);
    }
}

// Tall pointed walls of shimmering tiles, one on each side of the way in.
function addShimmeringWall(put: Put, from: Spot, to: Spot): void {
    const tiles = ['#7fb0b4', '#b084a8', '#c0996a', '#8f86c0', '#a88a80', '#6f9fc4'];
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const turn = -Math.atan2(dz, dx);
    const strips = 14;
    for (let i = 0; i < strips; i++) {
        const along = (i + 0.5) / strips;
        const height = 0.85 + 1.05 * (1 - along) ** 2.2;
        const width = Math.hypot(dx, dz) / strips;
        for (let row = 0; row < 3; row++) {
            const tile = tiles[(i * i + row * 5 + i) % tiles.length] ?? TEAL;
            const at = [from[0] + dx * along, (height * (row + 0.5)) / 3, from[1] + dz * along];
            put(
                new BoxGeometry(width, height / 3, 0.08),
                tile,
                [at[0] ?? 0, at[1] ?? 0, at[2] ?? 0],
                turned(turn),
            );
        }
    }
}

interface Mural {
    readonly wall: Flat;
    readonly outward: 1 | -1;
    readonly sky: string;
    readonly height: number;
    readonly planets: readonly (readonly [
        along: number,
        up: number,
        size: number,
        colour: string,
    ])[];
}

// Painted space scenes on the curved walls that face each other across the entrance.
const MURALS: readonly Mural[] = [
    {
        wall: [11.1, -34.4, 11.7, -34.3, 12.4, -34.28, 13, -34.42, 13.5, -34.65],
        outward: 1,
        sky: '#1c2f86',
        height: 1.05,
        planets: [
            [0.12, 0.35, 0.3, '#e8963a'],
            [0.36, 0.72, 0.09, '#7a4fa8'],
            [0.55, 0.42, 0.12, '#5aa87a'],
            [0.74, 0.7, 0.14, '#c56a9a'],
            [0.9, 0.36, 0.09, '#e2c25a'],
        ],
    },
    {
        wall: [10.55, -31.72, 11.2, -32.12, 11.9, -32.24, 12.5, -32.24, 13.4, -32.04, 14.2, -31.46],
        outward: -1,
        sky: '#1e3a7a',
        height: 0.95,
        planets: [
            [0.2, 0.42, 0.3, '#5c9bd6'],
            [0.45, 0.62, 0.08, ORANGE],
            [0.58, 0.4, 0.1, '#e6e4dc'],
            [0.8, 0.6, 0.17, '#b5752f'],
        ],
    },
];

function addMural(put: Put, { wall, outward, sky, height, planets }: Mural): void {
    const corners = points(wall);
    corners.slice(1).forEach((to, i) => {
        const from = corners[i] ?? to;
        const run = to.clone().sub(from);
        const middle = from.clone().lerp(to, 0.5);
        const at = [middle.x, height / 2, middle.y + outward * 0.04] as const;
        const panel = new BoxGeometry(run.length() + 0.03, height, 0.05);
        put(panel, sky, at, turned(-Math.atan2(run.y, run.x)));
    });
    for (const [along, up, size, colour] of planets) {
        const place = along * (corners.length - 1);
        const [from, to] = [corners[Math.floor(place)], corners[Math.ceil(place)]];
        if (!from || !to) continue;
        const { x, y } = from.clone().lerp(to, place % 1);
        const flat = new SphereGeometry(size, 12, 8).scale(1, 1, 0.12);
        put(flat, colour, [x, up * height, y + outward * 0.07]);
    }
}

function addBuzzTower(put: Put): void {
    [0.44, 0.38, 0.32, 0.27, 0.22].forEach((width, i) => {
        put(new BoxGeometry(width, 0.3, 0.3 - i * 0.03), WHITE, [i * 0.02, 0.16 + i * 0.32, 0]);
        put(new BoxGeometry(width * 0.8, 0.03, 0.2), '#dcd9cf', [i * 0.02, 0.32 + i * 0.32, 0]);
    });
    put(new BoxGeometry(0.4, 0.46, 0.03), '#1c2f86', [0, 0.55, 0.17]);
    put(new BoxGeometry(0.3, 0.1, 0.04), '#f0b62c', [0, 0.48, 0.18]);
    put(new BoxGeometry(0.24, 0.07, 0.04), '#58a878', [0, 0.66, 0.18]);
    put(new BoxGeometry(0.4, 0.09, 0.2), WHITE, [0.18, 1.72, 0]);
    put(new SphereGeometry(0.075, 10, 8), ORANGE, [0.32, 1.84, 0]);
    put(new CylinderGeometry(0.018, 0.018, 1.7, 6), '#a9adb2', [0.34, 0.86, 0]);
    for (const y of [0.55, 0.85, 1.15, 1.45]) {
        put(new TorusGeometry(0.06, 0.008, 4, 12).rotateX(Math.PI / 2), '#b5752f', [0.34, y, 0]);
    }
}

function addStarToursFin(put: Put): void {
    const outline = new Shape();
    outline.moveTo(0, 0);
    outline.lineTo(0.75, 0);
    outline.quadraticCurveTo(0.24, 0.9, 0.06, 2.1);
    outline.lineTo(0, 0);
    const blade = new ExtrudeGeometry(outline, { depth: 0.08, bevelEnabled: false });
    put(blade, '#5a6a9a', [0, 0, 0]);
    for (const [x, height] of [
        [0.1, 1.5],
        [0.22, 0.95],
        [0.36, 0.6],
    ] as const) {
        put(new BoxGeometry(0.025, height, 0.12), '#8492bd', [x, height / 2, 0.04]);
    }
    for (const x of SIDES) {
        put(new BoxGeometry(0.015, 2.3, 0.015), WHITE, [-0.12 + x * 0.05, 1.15, 0.04]);
    }
    for (let i = 0; i < 9; i++) {
        put(new BoxGeometry(0.11, 0.012, 0.012), WHITE, [-0.12, 0.4 + i * 0.22, 0.04]);
    }
    put(new ConeGeometry(0.02, 0.35, 5), WHITE, [-0.12, 2.45, 0.04]);
}

function addEntrance(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addShimmeringWall(put, [7.72, -35.62], [9, -37.02]);
    addShimmeringWall(put, [7.62, -30.88], [8.85, -29.4]);
    MURALS.forEach((mural) => addMural(put, mural));
    addBuzzTower(pieces.group(9, -34.35, 1, { turn: -0.7 }));
    addStarToursFin(pieces.group(9.42, -32.67, 1, { turn: -2.423 }));
    // The land's name hangs from the track on both sides.
    for (const z of [-34.55, -32.15]) {
        put(new BoxGeometry(0.05, 0.16, 0.8), '#edede6', [7.06, 0.7, z]);
        put(new BoxGeometry(0.06, 0.05, 0.6), '#33343a', [7.05, 0.7, z]);
    }
    // Planters and vents on the flat roofs.
    for (const [x, y, z, size] of [
        [10.4, 1.25, -37.6, 0.5],
        [12, 1.25, -37.4, 0.7],
        [13.6, 1.25, -36.3, 0.4],
        [14.8, 1.25, -36.6, 0.35],
        [11.6, 1.25, -35.4, 0.35],
        [10.6, 1.25, -30, 0.5],
        [12.4, 1.25, -29.8, 0.6],
        [14, 1.25, -30.4, 0.35],
        [10.4, 1.25, -26.6, 0.4],
    ] as const) {
        put(new BoxGeometry(size, 0.12, size * 0.6), '#b9bcb8', [x, y + 0.06, z]);
    }
}

const GRILL_ROOFS: readonly Flat[] = [
    [
        15.6, -37.4, 16, -37.4, 16.4, -37.8, 15.1, -38.9, 14.7, -38.6, 14.3, -39, 13.3, -39, 13.9,
        -38.8,
    ],
    [16, -37.4, 17.9, -37.3, 17.6, -36.5, 17.8, -35.6, 16, -35.6],
];

function addUmbrella(put: Put, x: number, z: number, colour: string): void {
    put(new CylinderGeometry(0.008, 0.008, 0.26, 4), '#d8d8d4', [x, 0.13, z]);
    put(new ConeGeometry(0.15, 0.07, 8), colour, [x, 0.28, z]);
}

// The Galactic Grill's wavy roofs, and the stage that rises out of its terrace.
function addGrill(put: Put): void {
    for (const roof of GRILL_ROOFS) put(slab(roof, 0.07), TAN, [0, 0.78, 0]);
    for (const [x, z] of [
        [16.3, -37],
        [16.9, -37],
        [16.3, -36.1],
        [16.9, -36.1],
        [15.3, -38.2],
        [14.6, -38.75],
    ] as const) {
        put(new CylinderGeometry(0.03, 0.03, 0.78, 6), WHITE, [x, 0.39, z]);
        put(new SphereGeometry(0.16, 10, 6).scale(1, 0.6, 1), WHITE, [x, 0.85, z]);
    }
    put(new CylinderGeometry(0.5, 0.54, 0.12, 20), WHITE, [18.4, 0.06, -36.4]);
    put(new CylinderGeometry(0.34, 0.5, 0.08, 20), '#dfe3e6', [18.4, 0.62, -36.4]);
    for (const [x, z] of [
        [18.15, -36.75],
        [18.65, -36.75],
        [18.4, -36.02],
    ] as const) {
        put(new ConeGeometry(0.045, 1.05, 4), WHITE, [x, 0.52, z]);
    }
    for (const [x, z] of [
        [17.2, -38],
        [17.7, -38.3],
        [18.3, -37.9],
        [18.8, -38.2],
        [17.5, -37.7],
        [19.3, -37.7],
        [19.2, -37.1],
    ] as const) {
        addUmbrella(put, x, z, '#2f6fc0');
    }
}

// Alien Pizza Planet has the painted prow of a spaceship over its door.
function addPizzaPlanet(put: Put): void {
    const [red, blue, white] = ['#b3262c', '#2f62b8', '#eeece6'];
    put(new BoxGeometry(1.9, 0.62, 0.12), red, [0, 0.98, 0]);
    put(new BoxGeometry(1.94, 0.09, 0.2), blue, [0, 1.3, 0]);
    put(new BoxGeometry(1.94, 0.05, 0.36), white, [0, 0.66, 0.08]);
    // The nose of the ship leans out over the door.
    const nose = new ConeGeometry(0.42, 0.5, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2);
    put(nose.scale(1.7, 0.8, 1), red, [0, 0.98, 0.26]);
    put(new BoxGeometry(0.9, 0.05, 0.3), blue, [0, 1.24, 0.14]);
    put(new BoxGeometry(0.9, 0.12, 0.03), '#a8d843', [0, 1.43, 0]);
    for (const [x, colour] of [
        [-0.75, '#e9b23a'],
        [-0.45, '#58a878'],
        [0.48, '#7a4fa8'],
        [0.78, ORANGE],
    ] as const) {
        put(new SphereGeometry(0.085, 8, 6), colour, [x, 0.96, 0.1]);
    }
}

// The splayed white pylon at the way in to Space Mountain.
function addSpacePylon(put: Put): void {
    for (const side of SIDES) {
        put(new BoxGeometry(0.07, 1.1, 0.1), '#edebe3', [side * 0.24, 0.53, 0], (leg) => {
            leg.rotation.z = side * 0.36;
        });
        put(new ConeGeometry(0.035, 1.9, 6), WHITE, [side * 0.75, 0.95, -0.1]);
    }
    put(new CylinderGeometry(0.2, 0.2, 0.08, 6).rotateX(Math.PI / 2), '#241f2a', [0, 0.82, 0.06]);
    for (const side of [-1, 0, 1]) {
        put(new ConeGeometry(0.03, 0.75, 4), WHITE, [side * 0.07, 1.38, 0], (spike) => {
            spike.rotation.z = -side * 0.14;
        });
    }
}

const STATION = { x: 21.1, z: -41.24, turn: 0.434, length: 3.8 } as const;

// The monorail's platforms under their folded navy roof, above the submarines' dock.
function addMonorailStation(put: Put): void {
    const { length } = STATION;
    const floor = BEAM_HEIGHT - 0.04;
    for (const side of SIDES) {
        put(new BoxGeometry(length, 0.07, 0.34), '#c9ccd2', [0, floor, side * 0.42]);
        put(new BoxGeometry(length, 0.1, 0.02), '#3f7fb8', [0, floor - 0.02, side * 0.6]);
        put(new BoxGeometry(length, 0.02, 0.015), '#d8d8dc', [0, floor + 0.17, side * 0.59]);
        for (let i = 0; i < 6; i++) {
            const x = -length / 2 + 0.2 + (i * (length - 0.4)) / 5;
            // The old PeopleMover track runs right under the south platform.
            const foot = side > 0 ? floor : 0;
            const post = new CylinderGeometry(0.03, 0.03, 1.8 - foot, 6);
            put(post, NAVY, [x, (1.8 + foot) / 2, side * 0.52]);
            if (side > 0) put(new BoxGeometry(0.05, 0.05, 1.2), NAVY, [x, floor - 0.06, 0]);
        }
    }
    const folds = 10;
    for (let i = 0; i < folds; i++) {
        const lean = i % 2 ? 0.3 : -0.3;
        const x = ((i + 0.5) / folds - 0.5) * (length + 0.2);
        const wide = (length + 0.2) / folds / Math.cos(lean);
        put(new BoxGeometry(wide, 0.035, 1.25), NAVY, [x, 1.86, 0], (fold) => {
            fold.rotation.z = lean;
        });
        for (const side of SIDES) {
            put(new BoxGeometry(wide, 0.09, 0.03), PURPLE, [x, 1.87, side * 0.64], (fold) => {
                fold.rotation.z = lean;
            });
        }
    }
    put(new BoxGeometry(0.9, 0.16, 0.03), '#a274c4', [-0.6, 1.68, 0.68]);
    // The dock's plank piers stand in the lagoon behind the station.
    for (const z of [-0.78, -1.3]) {
        put(new BoxGeometry(2.6, 0.05, 0.12), '#6e5a48', [0.1, 0.07, z]);
        put(new BoxGeometry(2.62, 0.025, 0.14), '#3fa0d8', [0.1, 0.035, z]);
    }
    put(new CylinderGeometry(0.015, 0.02, 1.3, 6), '#2f9fd8', [-1.3, 0.68, -1.3]);
    put(new BoxGeometry(0.36, 0.02, 0.02), '#2f9fd8', [-1.3, 1.08, -1.3]);
    put(new BoxGeometry(0.17, 0.09, 0.01), '#58c0e8', [-1.2, 1.28, -1.3]);
}

const SUBMARINES: readonly (readonly [x: number, z: number, turn: number])[] = [
    [20.1, -41.95, STATION.turn],
    [21.75, -42.7, STATION.turn],
    [16.3, -41.5, -0.35],
    [15.6, -43.2, 0.7],
    [19, -42.55, 0.15],
];

function addSubmarine(put: Put): void {
    const yellow = '#f2c414';
    const hull = new SphereGeometry(1, 14, 8).scale(0.68, 0.09, 0.13);
    put(hull, yellow, [0, 0.07, 0]);
    put(new BoxGeometry(1, 0.025, 0.12), yellow, [0, 0.15, 0]);
    put(new SphereGeometry(1, 14, 6).scale(0.69, 0.03, 0.135), '#2c5fb0', [0, 0.045, 0]);
    put(new BoxGeometry(0.24, 0.12, 0.09), yellow, [0.08, 0.2, 0]);
    put(new BoxGeometry(0.1, 0.04, 0.1), '#2c5fb0', [0.14, 0.22, 0]);
    put(new BoxGeometry(0.1, 0.12, 0.015), yellow, [-0.56, 0.15, 0]);
}

function addLagoon(pieces: Pieces): void {
    for (const [x, z, turn] of SUBMARINES) addSubmarine(pieces.group(x, z, 1, { turn }));
    // The gulls sit on a red buoy and shout "Mine!"
    const buoy = pieces.group(14.9, -42.2);
    buoy(new CylinderGeometry(0.1, 0.13, 0.06, 10), '#b5342c', [0, 0.05, 0]);
    buoy(new ConeGeometry(0.08, 0.3, 4), '#b5342c', [0, 0.23, 0]);
    for (const [x, z] of [
        [-0.07, 0.03],
        [0.07, 0.04],
        [0, -0.08],
    ] as const) {
        buoy(new SphereGeometry(0.022, 5, 4), '#ffffff', [x, 0.1, z]);
    }
}

export function createTomorrowland(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    addPeopleMover(put, map);
    addAutopia(pieces);
    addEntrance(pieces);
    addGrill(put);
    // Raised, so that the PeopleMover's track passes under it.
    addPizzaPlanet(pieces.group(19.86, -29.02, 1, { turn: Math.PI + 0.25, base: 0.23 }));
    addUmbrella(put, 21.15, -29.62, ORANGE);
    addUmbrella(put, 19.1, -30.05, '#7cc04a');
    addSpacePylon(pieces.group(17.2, -28.2, 1, { turn: Math.PI - 0.3 }));
    addMonorailStation(pieces.group(STATION.x, STATION.z, 1, { turn: STATION.turn }));
    addLagoon(pieces);
    return pieces.build(uniforms);
}
