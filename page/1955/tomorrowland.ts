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

import type { Vec3 } from '../scene/astronomy';
import { evenPace } from '../scene/even-pace';
import { face } from '../scene/facing';
import { instanced } from '../scene/instances';
import { litMaterial, type Uniforms } from '../scene/materials';
import { around, createPieces, type Pieces, type Put } from '../scene/pieces';
import { band } from '../scene/shapes';
import { addTimber } from '../scene/timber';
import { addFlightCircle, createFlyer } from './flight-circle';
import type { OldPark } from './old-park';
import type { Hang, Signs } from './signs';
import { addStripedCone, loopOf } from './solids';
import { addTomorrowHalls } from './tomorrow-halls';
import type { Moving } from './trains';

const [WHITE, PALE, GLASS, STEEL] = ['#f1f1ec', '#dcdedb', '#33505c', '#c3cacd'];
const [RED, TURQUOISE, GOLD, NAVY] = ['#c8282c', '#3f9fae', '#d2a83e', '#2a2f3a'];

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
function addMoonliner(put: Put, hang: Hang): void {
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
    around(10, (angle) => {
        const at: Vec3 = [Math.sin(angle) * 0.262, 1.68, Math.cos(angle) * 0.262];
        put(new SphereGeometry(0.022, 6, 5), NAVY, at);
    });
    around(4, (angle) =>
        hang(
            'TWA',
            { board: '#f1f1ec', ink: RED, face: 'plain' },
            [0.2, 0.11],
            [Math.sin(angle) * 0.215, 2.18, Math.cos(angle) * 0.215],
            (letters) => (letters.rotation.y = angle),
        ),
    );
    addLegs(put);
    put(new CylinderGeometry(0.85, 0.9, 0.05, 28), '#cfccc4', [0, 0.025, 0]);
}

// One theatre's white shell, a crescent that leaps from the ground, leans out at its height and trails away.
function addShell(put: Put, [x, z]: readonly [number, number], tall: number): void {
    const steps = Array.from({ length: 19 }, (_, i) => i / 18);
    const edge = (side: number, lift: number) =>
        steps.map((t) => {
            const rise = Math.sin(Math.PI * Math.min(1, t ** 0.62 * 0.97));
            const wide = 0.1 + rise * 0.34;
            return [
                x + 1.3 - t * 2.75,
                rise * tall * (side > 0 ? 1.12 : 0.96) + lift,
                z + 0.62 + rise * 0.3 + side * wide,
            ];
        });
    put(band(edge(1, 0), edge(-1, 0)), WHITE, [0, 0, 0]);
    put(band(edge(1, 0), edge(1, -0.05)), STEEL, [0, 0, 0]);
}

// Two domed theatres, each under a sweeping shell, with a low dark hall between the legs.
function addRocketHouse(put: Put, hang: Hang): void {
    for (const [x, z, tall] of [
        [0.35, 0.2, 1],
        [-0.95, -1.15, 1.12],
    ] as const) {
        put(new CylinderGeometry(1.02, 1.06, 0.45, 28), WHITE, [x, 0.22, z]);
        const dome = new SphereGeometry(1.04, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
        put(dome.scale(1, 0.6, 1), PALE, [x, 0.45, z]);
        put(new CylinderGeometry(1.08, 1.08, 0.05, 28), WHITE, [x, 0.45, z]);
        addShell(put, [x, z], tall);
    }
    put(new BoxGeometry(1.7, 0.4, 0.5), WHITE, [0.25, 0.2, 1.05]);
    put(new BoxGeometry(1.5, 0.27, 0.02), GLASS, [0.25, 0.15, 1.305]);
    put(new BoxGeometry(1.84, 0.05, 0.74), WHITE, [0.25, 0.42, 1.1]);
    put(new BoxGeometry(0.64, 0.12, 0.02), STEEL, [0.55, 0.5, 1.45]);
    const look = { board: '#f6f3ea', ink: RED, face: 'plain' } as const;
    hang('Rocket to the Moon', look, [0.62, 0.1], [0.55, 0.5, 1.465]);
    put(new BoxGeometry(0.24, 0.11, 0.02), STEEL, [-0.1, 0.5, 1.45]);
    hang('TWA', look, [0.22, 0.095], [-0.1, 0.5, 1.465]);
}

// An hourglass of blue tiles and silver, with the world's hours round its waist.
function addClock(put: Put): void {
    put(new CylinderGeometry(0.75, 0.78, 0.06, 6), '#cfc9ba', [0, 0.03, 0]);
    put(new CylinderGeometry(0.68, 0.7, 0.08, 6), '#e6c33c', [0, 0.05, 0]);
    put(new CylinderGeometry(0.16, 0.42, 0.46, 20), '#3f78b8', [0, 0.3, 0]);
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

const FLAGS = [RED, '#2f4f9a', '#f2ead2', '#3f7f4f', '#e0b23c', TURQUOISE];

function addFlag(put: Put, i: number): void {
    put(new CylinderGeometry(0.01, 0.014, 1.25, 5), STEEL, [0, 0.62, 0]);
    put(new BoxGeometry(0.26, 0.16, 0.008), FLAGS[i % FLAGS.length] ?? RED, [0.14, 1.14, 0]);
    put(new SphereGeometry(0.016, 6, 5), GOLD, [0, 1.26, 0]);
}

// The flags of the states, down both sides of the way in from the hub.
function addFlags(pieces: Pieces): void {
    for (let i = 0; i < 8; i++)
        for (const side of [-1, 1])
            addFlag(pieces.group(3.9 + i * 0.4, -33.3 + side * 0.82), i * 2 + (side + 1) / 2);
}

// Where drivers got in: a long low shelter, shades of every colour, and a striped tent.
function addAutopiaStation(put: Put, hang: Hang): void {
    put(new BoxGeometry(3, 0.05, 1), '#b9b4a8', [0, 0.03, 0]);
    put(new BoxGeometry(2, 0.06, 0.8), WHITE, [-0.5, 0.56, 0]);
    put(new BoxGeometry(1.7, 0.42, 0.3), PALE, [-0.5, 0.26, -0.2]);
    put(new BoxGeometry(1.5, 0.14, 0.02), GLASS, [-0.5, 0.36, -0.04]);
    put(new BoxGeometry(1.2, 0.18, 0.03), RED, [-0.5, 0.68, 0.4]);
    const look = { board: RED, ink: '#f6f3ea', face: 'plain' } as const;
    hang('AUTOPIA', look, [1.1, 0.16], [-0.5, 0.68, 0.42]);
    for (const x of [-1.4, -0.8, -0.2, 0.4])
        put(new CylinderGeometry(0.018, 0.018, 0.54, 5), STEEL, [x, 0.29, 0.36]);
    addStripedCone(put, [RED, WHITE], [0.52, 0.5, 0.34], [1.05, 0], 16);
    for (const [x, z] of [
        [0.7, 0.3],
        [1.4, 0.3],
        [0.7, -0.3],
        [1.4, -0.3],
    ] as const)
        put(new CylinderGeometry(0.014, 0.014, 0.52, 5), WHITE, [x, 0.27, z]);
    for (let i = 0; i < 7; i++)
        put(
            new BoxGeometry(0.34, 0.02, 0.42),
            [TURQUOISE, GOLD, RED, '#e59aa4'][i % 4] ?? RED,
            [-1.3 + i * 0.42, 0.42, 0.78],
            (shade) => (shade.rotation.x = 0.2),
        );
    put(new BoxGeometry(3, 0.02, 0.02), WHITE, [0, 0.14, 0.98]);
}

// The Space Bar, whose pink and turquoise shades stood round it in a half circle.
function addSpaceBar(put: Put, hang: Hang): void {
    put(new BoxGeometry(2.4, 0.45, 0.7), WHITE, [0, 0.22, -0.2]);
    put(new BoxGeometry(2.1, 0.2, 0.02), GLASS, [0, 0.27, 0.16]);
    put(new BoxGeometry(2.6, 0.05, 0.95), PALE, [0, 0.47, -0.12]);
    put(new BoxGeometry(0.96, 0.2, 0.03), STEEL, [0, 0.6, 0.3]);
    const look = { board: '#ece6d4', ink: '#262424', face: 'plain' } as const;
    hang('space bar', look, [0.92, 0.17], [0, 0.6, 0.32]);
    for (let i = 0; i < 9; i++) {
        const angle = (i / 8 - 0.5) * 2.6;
        const at: Vec3 = [Math.sin(angle) * 1.25, 0.38, 0.1 + Math.cos(angle) * 0.85];
        put(new BoxGeometry(0.4, 0.02, 0.5), i % 2 ? '#e59aa4' : TURQUOISE, at, (shade) =>
            shade.rotation.set(0.18, angle, 0, 'YXZ'),
        );
        put(new CylinderGeometry(0.01, 0.01, 0.38, 4), WHITE, [at[0], 0.19, at[2]]);
    }
}

function addLanding(put: Put): void {
    put(new BoxGeometry(1.6, 0.06, 0.4), '#c9c3b4', [0, 0.05, 0.1]);
    put(new BoxGeometry(1.3, 0.04, 0.5), TURQUOISE, [0, 0.5, 0.2]);
    for (const x of [-0.6, 0.6])
        put(new CylinderGeometry(0.018, 0.018, 0.46, 5), STEEL, [x, 0.27, 0.2]);
}

// White discs on slanting legs, in clusters, and the oval bed between the halls and the rocket.
function addPlaza(pieces: Pieces): void {
    for (const [x, z] of [
        [10.4, -33.5],
        [13.6, -33.1],
        [16.6, -33.5],
        [22, -34.6],
    ] as const)
        for (let i = 0; i < 5; i++) {
            const put = pieces.group(x + Math.cos(i * 2.4) * 0.42, z + Math.sin(i * 2.4) * 0.34);
            const high = 0.3 + (i % 3) * 0.05;
            put(new CylinderGeometry(0.17, 0.17, 0.014, 16), i % 2 ? '#efe3bd' : WHITE, [
                0,
                high,
                0,
            ]);
            for (const side of [-1, 1])
                addTimber(put, STEEL, [side * 0.1, 0, 0], [0, high, 0], 0.008);
        }
    const bed = pieces.group(17.4, -32.6, 1, { turn: 0.5 });
    bed(new CylinderGeometry(0.6, 0.62, 0.05, 20).scale(1.3, 1, 0.6), '#cfc9ba', [0, 0.025, 0]);
    bed(new CylinderGeometry(0.55, 0.55, 0.07, 20).scale(1.3, 1, 0.55), '#6d9445', [0, 0.04, 0]);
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

export function createTomorrowland(park: OldPark, uniforms: Uniforms, signs: Signs): Moving {
    const at = (id: string) => park.spots[id] ?? ([0, 0] as const);
    const pieces = createPieces({ windowed: true });
    addTomorrowHalls(pieces, signs, park);
    const rocket = at('moonliner');
    addMoonliner(pieces.group(...rocket, 1.12), signs.group(...rocket, { scale: 1.12 }));
    // Its way in faces the rocket and the Flight Circle beyond.
    const house = [...at('rocket-to-the-moon'), 1, { turn: -2.45 }] as const;
    addRocketHouse(pieces.group(...house), signs.group(house[0], house[1], house[3]));
    addFlightCircle(pieces, signs);
    addClock(pieces.group(...at('clock')));
    addFlags(pieces);
    addPlaza(pieces);
    const [drivers, bar] = [{ turn: 0.16 }, { turn: -1.1 }];
    addAutopiaStation(pieces.group(23.6, -36.75, 1, drivers), signs.group(23.6, -36.75, drivers));
    addSpaceBar(pieces.group(24.9, -34, 1, bar), signs.group(24.9, -34, bar));
    addLanding(pieces.group(17.2, -41.7, 1, { turn: 0.75 }));
    for (const [x, z, turn] of [
        [18.4, -43.6, 0.6],
        [21.6, -44.4, 1.9],
        [23.6, -45.2, 2.4],
        [20.6, -41, -0.8],
        [17.6, -42.6, 2.3],
    ] as const)
        phantomBoat(pieces.group(x, z, 1, { turn, base: 0.01 }));
    const cars = createAutopiaCars(park, uniforms);
    const flyer = createFlyer(uniforms);
    const object: Object3D = new Group().add(pieces.build(uniforms), cars.object, flyer.object);
    return {
        object,
        move(seconds) {
            cars.move(seconds);
            flyer.move(seconds);
        },
    };
}
