import {
    BoxGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Group,
    LatheGeometry,
    Matrix4,
    Quaternion,
    SphereGeometry,
    TorusGeometry,
    Vector2,
    Vector3,
    type Object3D,
} from 'three';

import { WALL } from '../scene/architecture';
import type { Vec3 } from '../scene/astronomy';
import { evenPace } from '../scene/even-pace';
import { face } from '../scene/facing';
import { instanced } from '../scene/instances';
import { litMaterial, type Uniforms } from '../scene/materials';
import { around, createPieces, type Pieces, type Put } from '../scene/pieces';
import { wedge } from '../scene/shapes';
import { addTimber } from '../scene/timber';
import type { OldPark } from './old-park';
import { looksAt, loopOf, sidesOf, slab } from './solids';
import type { Moving } from './trains';

const [WHITE, PALE, GLASS, STEEL] = ['#f1f1ec', '#dcdedb', '#33505c', '#c3cacd'];
const [RED, TURQUOISE, GOLD, NAVY] = ['#c8282c', '#3f9fae', '#d2a83e', '#2a2f3a'];
const PLAZA = [12, -33.3] as const;
const HALL = 0.62;

function addHalls(pieces: Pieces, park: OldPark): void {
    for (const outline of park.halls.tomorrow) {
        const put = pieces.group(0, 0);
        put(slab(outline, HALL), WHITE, [0, 0, 0]);
        sidesOf(outline).forEach((side, i) => {
            const edge = pieces.group(side.x, side.z, 1, { turn: side.turn });
            edge(new BoxGeometry(side.length + 0.1, 0.06, 0.24), WHITE, [0, HALL + 0.02, 0.06]);
            const panels = Math.floor(side.length / 0.3);
            for (let j = 0; j < panels; j++) {
                const x = ((j + 0.5) / panels - 0.5) * side.length;
                edge(new BoxGeometry(0.02, HALL, 0.03), STEEL, [x + 0.15, HALL / 2, 0.01]);
            }
            if (!looksAt(side, PLAZA) || side.length < 0.5) return;
            edge(new BoxGeometry(side.length * 0.86, 0.34, 0.02), GLASS, [0, 0.21, 0.012]);
            const stripe = [TURQUOISE, RED, GOLD][i % 3] ?? TURQUOISE;
            edge(new BoxGeometry(side.length * 0.86, 0.05, 0.03), stripe, [0, 0.43, 0.014]);
        });
    }
}

function addLegs(put: Put): void {
    around(3, (angle) => {
        const spot = (out: number, height: number): Vec3 => [
            Math.sin(angle + 0.5) * out,
            height,
            Math.cos(angle + 0.5) * out,
        ];
        addTimber(put, WHITE, spot(0.24, 1.15), spot(0.52, 0.42), 0.055, 0.09);
        addTimber(put, WHITE, spot(0.52, 0.42), spot(0.58, 0), 0.045, 0.07);
        addTimber(put, RED, spot(0.54, 0.3), spot(0.56, 0.2), 0.06, 0.085);
        addTimber(put, RED, spot(0.565, 0.15), spot(0.575, 0.08), 0.06, 0.085);
    });
}

// A white hull in two halves of a slim curve, widest at the middle, on three splayed legs.
function addMoonliner(put: Put): void {
    const hull: readonly (readonly [radius: number, height: number])[] = [
        [0.1, 0.42],
        [0.17, 0.62],
        [0.25, 1.05],
        [0.275, 1.45],
        [0.25, 1.9],
        [0.18, 2.35],
        [0.11, 2.66],
    ];
    const lathe = (from: readonly (readonly [number, number])[]) =>
        new LatheGeometry(
            from.map(([radius, height]) => new Vector2(radius, height)),
            20,
        );
    put(lathe(hull), WHITE, [0, 0, 0]);
    put(
        lathe([
            [0.112, 2.66],
            [0.085, 2.78],
        ]),
        WHITE,
        [0, 0, 0],
    );
    put(
        lathe([
            [0.087, 2.78],
            [0.035, 3.05],
        ]),
        RED,
        [0, 0, 0],
    );
    put(new ConeGeometry(0.02, 0.6, 6), STEEL, [0, 3.32, 0]);
    for (const [radius, height] of [
        [0.2, 0.74],
        [0.215, 0.84],
    ] as const)
        put(new CylinderGeometry(radius + 0.012, radius, 0.045, 20), RED, [0, height, 0]);
    // The airline's three letters, too small here to read, down each side.
    for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
        for (const [i, height] of [2.24, 2.12, 2].entries())
            put(new BoxGeometry(0.09, 0.08, 0.02), RED, [0, 0, 0], (letter) => {
                const radius = 0.2 + i * 0.014;
                letter.position.set(Math.sin(turn) * radius, height, Math.cos(turn) * radius);
                letter.rotation.y = turn;
            });
    around(10, (angle) => {
        const at: Vec3 = [Math.sin(angle) * 0.262, 1.68, Math.cos(angle) * 0.262];
        put(new SphereGeometry(0.022, 6, 5), NAVY, at);
    });
    addLegs(put);
    put(new CylinderGeometry(0.85, 0.9, 0.05, 28), '#cfccc4', [0, 0.025, 0]);
}

function addRocketHouse(put: Put): void {
    for (const [x, z] of [
        [-0.55, -0.55],
        [0.95, 0.6],
    ] as const) {
        put(new CylinderGeometry(1.02, 1.06, 0.55, 28), WHITE, [x, 0.27, z]);
        const dome = new SphereGeometry(1.06, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
        put(dome.scale(1, 0.62, 1), PALE, [x, 0.55, z]);
        put(new CylinderGeometry(1.09, 1.09, 0.05, 28), TURQUOISE, [x, 0.55, z]);
        put(new CylinderGeometry(0.03, 0.05, 0.3, 6), STEEL, [x, 1.32, z]);
    }
    put(new BoxGeometry(1.1, 0.5, 1.5), WHITE, [-1.15, 0.25, 0.7], undefined, WALL.bare);
    put(new BoxGeometry(1.3, 0.05, 1.7), RED, [-1.15, 0.52, 0.7]);
    put(new BoxGeometry(0.04, 0.24, 1.3), RED, [-1.74, 0.72, 0.7]);
    put(new BoxGeometry(0.04, 0.32, 1), GLASS, [-1.71, 0.2, 0.7]);
}

// An hourglass of blue tiles and silver, with the world's hours round its waist.
function addClock(put: Put): void {
    put(new CylinderGeometry(0.75, 0.78, 0.06, 6), '#cfc9ba', [0, 0.03, 0]);
    put(new CylinderGeometry(0.68, 0.7, 0.08, 6), '#6d9445', [0, 0.05, 0]);
    put(new CylinderGeometry(0.16, 0.42, 0.46, 20), TURQUOISE, [0, 0.3, 0]);
    put(new CylinderGeometry(0.4, 0.16, 0.5, 20), STEEL, [0, 0.77, 0]);
    around(9, (angle, i) => {
        const at: Vec3 = [Math.sin(angle) * 0.31, 0.78 + (i % 3) * 0.05, Math.cos(angle) * 0.31];
        put(new BoxGeometry(0.13, 0.12, 0.02), GOLD, at, (land) => {
            land.rotation.set(0.45, angle, 0, 'YXZ');
        });
    });
    put(new CylinderGeometry(0.42, 0.42, 0.1, 24), '#f6f4ea', [0, 1.06, 0]);
    around(24, (angle) => {
        put(
            new BoxGeometry(0.03, 0.06, 0.01),
            NAVY,
            [Math.sin(angle) * 0.424, 1.06, Math.cos(angle) * 0.424],
            (hour) => {
                hour.rotation.y = angle;
            },
        );
    });
    put(new TorusGeometry(0.42, 0.014, 5, 28).rotateX(Math.PI / 2), NAVY, [0, 1.12, 0]);
    put(new SphereGeometry(0.13, 14, 10), GOLD, [0, 1.25, 0]);
    around(8, (angle) => {
        const from: Vec3 = [Math.sin(angle) * 0.1, 1.27, Math.cos(angle) * 0.1];
        addTimber(put, GOLD, from, [from[0] * 2.6, 1.42, from[2] * 2.6], 0.012);
    });
}

// Tall silver poles down both sides of the way in, flying the flags of the states.
function addFlags(pieces: Pieces): void {
    const colours = [RED, '#2f4f9a', '#f2ead2', '#3f7f4f', '#e0b23c', TURQUOISE];
    for (let i = 0; i < 9; i++)
        for (const side of [-1, 1]) {
            const bow = Math.sin((i / 8) * Math.PI) * 0.55;
            const put = pieces.group(8.6 + i * 0.86, -33.35 + side * (0.75 + bow * 0.6));
            put(new CylinderGeometry(0.01, 0.014, 1.15, 5), STEEL, [0, 0.57, 0]);
            const colour = colours[(i * 2 + side + 1) % colours.length] ?? RED;
            put(new BoxGeometry(0.26, 0.16, 0.008), colour, [0.14, 1.05, 0]);
        }
}

// Where drivers got in, the snack bar with its folded roof, and the boats' little landing.
function addSheds(pieces: Pieces): void {
    const autopia = pieces.group(23.6, -36.95, 1, { turn: 0.16 });
    autopia(new BoxGeometry(2.6, 0.05, 0.9), '#b9b4a8', [0, 0.03, 0]);
    autopia(new BoxGeometry(2.7, 0.05, 1), WHITE, [0, 0.58, 0]);
    autopia(new BoxGeometry(2.72, 0.05, 0.03), RED, [0, 0.64, 0.5]);
    for (const x of [-1.2, -0.4, 0.4, 1.2])
        for (const z of [-0.4, 0.4])
            autopia(new CylinderGeometry(0.02, 0.02, 0.56, 5), STEEL, [x, 0.3, z]);
    const snacks = pieces.group(24.9, -34, 1, { turn: 0.9 });
    snacks(new BoxGeometry(2.6, 0.45, 0.8), PALE, [0, 0.22, 0]);
    snacks(new BoxGeometry(2.3, 0.22, 0.02), GLASS, [0, 0.27, 0.41]);
    for (let i = 0; i < 6; i++)
        snacks(wedge(0.45, 0.2, 1.1), i % 2 ? TURQUOISE : WHITE, [-1.12 + i * 0.45, 0.46, 0]);
    const landing = pieces.group(17.2, -41.7, 1, { turn: 0.75 });
    landing(new BoxGeometry(1.6, 0.06, 0.4), '#c9c3b4', [0, 0.05, 0.1]);
    landing(new BoxGeometry(1.3, 0.04, 0.5), TURQUOISE, [0, 0.5, 0.2]);
    for (const x of [-0.6, 0.6])
        landing(new CylinderGeometry(0.018, 0.018, 0.46, 5), STEEL, [x, 0.27, 0.2]);
}

function phantomBoat(put: Put): void {
    put(new BoxGeometry(0.24, 0.07, 0.62), '#e8e4d6', [0, 0.05, 0]);
    put(new ConeGeometry(0.12, 0.26, 4).rotateX(Math.PI / 2), '#e8e4d6', [0, 0.05, 0.42]);
    put(new BoxGeometry(0.2, 0.05, 0.22), '#5a4038', [0, 0.1, -0.06]);
    for (const side of [-1, 1])
        put(new BoxGeometry(0.02, 0.16, 0.24), TURQUOISE, [side * 0.12, 0.13, -0.24]);
}

const DRIVERS = 26;

function createAutopiaCars(park: OldPark, uniforms: Uniforms): Moving {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    put(new BoxGeometry(0.13, 0.05, 0.27), '#ffffff', [0, 0.055, 0]);
    put(new CylinderGeometry(0.065, 0.065, 0.05, 8).scale(1, 1, 0.7), '#ffffff', [0, 0.055, 0.135]);
    put(new BoxGeometry(0.09, 0.02, 0.09), '#2a2624', [0, 0.085, -0.03]);
    put(new SphereGeometry(0.022, 6, 5), '#d9a37c', [0, 0.15, -0.04]);
    const material = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
    const paint = ['#c8282c', '#2f6fb0', '#e0b23c', '#f1f1ec', '#3f8f63'];
    const cars = instanced(
        pieces.build(uniforms).geometry,
        material,
        Array.from({ length: DRIVERS }, (_, i) => ({
            at: [0, 0, 0] as const,
            size: [1, 1, 1] as const,
            colour: new Color(paint[i % paint.length] ?? '#c8282c'),
        })),
    );
    cars.castShadow = false;
    const curve = evenPace(loopOf(park.autopia, 0.02));
    const long = curve.getLength();
    const [at, ahead, size] = [new Vector3(), new Vector3(), new Vector3(1, 1, 1)];
    const [rotation, matrix] = [new Quaternion(), new Matrix4()];
    function move(seconds: number): void {
        for (let i = 0; i < DRIVERS; i++) {
            // Nothing kept the cars apart but their young drivers, so they bunch up a little.
            const drift = Math.sin(seconds * 0.09 + i * 2.4) * 0.4;
            const share = (((i * long) / DRIVERS + seconds * 0.3 + drift) / long) % 1;
            curve.getPointAt((share + 1) % 1, at);
            curve.getTangentAt((share + 1) % 1, ahead);
            cars.setMatrixAt(i, matrix.compose(at, face(rotation, ahead), size));
        }
        cars.instanceMatrix.needsUpdate = true;
    }
    move(0);
    return { object: cars, move };
}

export function createTomorrowland(park: OldPark, uniforms: Uniforms): Moving {
    const at = (id: string) => park.spots[id] ?? ([0, 0] as const);
    const pieces = createPieces({ windowed: true });
    addHalls(pieces, park);
    addMoonliner(pieces.group(...at('moonliner'), 1.12));
    addRocketHouse(pieces.group(...at('rocket-to-the-moon')));
    addClock(pieces.group(...at('clock')));
    addFlags(pieces);
    addSheds(pieces);
    for (const [x, z, turn] of [
        [18.4, -43.6, 0.6],
        [21.6, -44.4, 1.9],
        [23.6, -45.2, 2.4],
        [20.6, -41, -0.8],
        [17.6, -42.6, 2.3],
    ] as const)
        phantomBoat(pieces.group(x, z, 1, { turn, base: 0.01 }));
    const cars = createAutopiaCars(park, uniforms);
    const object: Object3D = new Group().add(pieces.build(uniforms), cars.object);
    return { object, move: cars.move };
}
