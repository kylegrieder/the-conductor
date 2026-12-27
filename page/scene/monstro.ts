import {
    BoxGeometry,
    BufferGeometry,
    CatmullRomCurve3,
    Color,
    ConeGeometry,
    Euler,
    Float32BufferAttribute,
    Group,
    InstancedMesh,
    Matrix4,
    Quaternion,
    SphereGeometry,
    TubeGeometry,
    Vector3,
    type Object3D,
} from 'three';

import type { Flat } from '../map/types';
import { litMaterial, type Uniforms } from './materials';
import type { Pieces, Put } from './pieces';
import { createSteam } from './steam';

const [BLUE, SHEEN, NAVY] = ['#2c4470', '#5d82b0', '#18263f'];
const [PALE, GUMS, THROAT, TOOTH] = ['#cfc8d6', '#9a2f2a', '#130606', '#efe6cc'];

// He faces the landing, and his own z runs from his tail to his lip.
const PLACE = { x: 4.28, z: -50.57, turn: 1.07 } as const;

// One arch over his body, whose edges are in the water until his jaws part.
interface Rib {
    readonly z: number;
    readonly half: number;
    readonly top: number;
    readonly edge: number;
}
const rib = (z: number, half: number, top: number, edge = 0): Rib => ({ z, half, top, edge });
const BODY: readonly Rib[] = [
    rib(-0.74, 0.06, 0.1),
    rib(-0.68, 0.15, 0.19),
    rib(-0.58, 0.215, 0.28),
    rib(-0.44, 0.26, 0.38),
    rib(-0.28, 0.285, 0.47),
    rib(-0.12, 0.295, 0.53),
    rib(0.01, 0.3, 0.56),
    rib(0.02, 0.3, 0.565, 0.15),
    rib(0.05, 0.305, 0.575, 0.23),
    rib(0.11, 0.305, 0.58, 0.275),
    rib(0.18, 0.285, 0.57, 0.298),
    rib(0.24, 0.24, 0.54, 0.31),
    rib(0.285, 0.18, 0.49, 0.32),
    rib(0.31, 0.11, 0.43, 0.325),
    rib(0.32, 0.03, 0.365, 0.327),
    rib(0.324, 0.001, 0.33, 0.329),
];
const MOUTH = BODY.filter(({ edge }) => edge > 0);
// The roof of his mouth, just under his skin.
const PALATE: readonly Rib[] = [
    rib(-0.17, 0.25, 0.33),
    rib(0.01, 0.275, 0.37),
    ...MOUTH.slice(0, -3).map(({ z, half, edge }) =>
        rib(z - 0.012, half * 0.9, edge + 0.3 * half, edge),
    ),
];
const STEPS = 20;

function archPoint({ z, half, top, edge }: Rib, step: number): Vector3 {
    const angle = (step / STEPS) * Math.PI;
    const [across, up] = [Math.cos(angle), Math.sin(angle)];
    const x = Math.sign(across) * Math.abs(across) ** 0.8 * half;
    return new Vector3(x, edge + (top - edge) * up ** 0.85, z);
}

function skin(
    ribs: readonly Rib[],
    paint: (at: Vector3) => Color,
    inwards = false,
): BufferGeometry {
    const at = ribs.flatMap((one) =>
        Array.from({ length: STEPS + 1 }, (_, step) => archPoint(one, step)),
    );
    const faces = ribs.slice(1).flatMap((_, i) =>
        Array.from({ length: STEPS }, (_, step) => {
            const a = i * (STEPS + 1) + step;
            const [b, c, d] = [a + 1, a + STEPS + 1, a + STEPS + 2];
            return inwards ? [a, b, c, b, d, c] : [a, c, b, b, c, d];
        }).flat(),
    );
    const geometry = new BufferGeometry().setFromPoints(at).setIndex(faces);
    const colours = at.flatMap((point) => paint(point).toArray());
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    return geometry;
}

// Blue above and pale below, along a line that climbs from his tail to his cheeks.
function hide({ y, z }: Vector3): Color {
    if (z < 0.015 && y < 0.05 + 0.1 * Math.max(0, 1 + z / 0.7)) return new Color(PALE);
    return new Color(BLUE).lerp(new Color(SHEEN), Math.min(1, (y / 0.56) ** 3));
}

const LIP = new CatmullRomCurve3([
    ...MOUTH.map(({ z, half, edge }) => new Vector3(-half, edge, z)),
    ...MOUTH.toReversed().map(({ z, half, edge }) => new Vector3(half, edge, z)),
]);
function addLip(put: Put): void {
    put(new TubeGeometry(LIP, 48, 0.026, 6), PALE, [0, 0, 0]);
    for (const side of [-1, 1]) {
        // The corner of his mouth curls down and forward into the lower jaw, which lies in the water.
        const jaw = new CatmullRomCurve3(
            [
                [0.3, 0.15, 0.02],
                [0.285, 0.08, 0.01],
                [0.285, 0.035, 0.06],
                [0.275, 0.03, 0.13],
                [0.262, 0.025, 0.18],
            ].map(([x = 0, y, z]) => new Vector3(side * x, y, z)),
        );
        put(new TubeGeometry(jaw, 14, 0.034, 7), PALE, [0, 0, 0]);
        put(new SphereGeometry(0.034, 7, 5), PALE, [side * 0.262, 0.025, 0.18]);
    }
}

function addTeeth(put: Put): void {
    const [upper, lower] = [15, 4];
    for (let i = 0; i < upper; i++) {
        const { x, y, z } = LIP.getPointAt(0.07 + (0.86 * i) / (upper - 1));
        const size = 1 - 0.25 * Math.cos((i / (upper - 1)) * Math.PI) ** 2;
        put(
            new ConeGeometry(0.023 * size, 0.088 * size, 6),
            TOOTH,
            [x * 0.9, y - 0.05, z - 0.016],
            (tooth) => (tooth.rotation.x = Math.PI),
        );
    }
    for (const side of [-1, 1]) {
        for (let i = 0; i < lower; i++) {
            const along = i / (lower - 1);
            const at = [side * (0.262 - 0.012 * along), 0.075, 0.05 + 0.12 * along] as const;
            put(new ConeGeometry(0.018, 0.06, 6), TOOTH, at);
        }
    }
}

const EYE = { x: 0.283, y: 0.215, z: -0.13, radius: 0.034 } as const;
const HOLE = { y: 0.545, z: -0.05 } as const;
function addSides(put: Put): void {
    for (const side of [-1, 1]) {
        const eye = [side * EYE.x, EYE.y, EYE.z] as const;
        put(new SphereGeometry(EYE.radius, 10, 8), TOOTH, eye, (ball) => ball.scale.setX(0.45));
        const pupil = [side * (EYE.x + 0.012), EYE.y - 0.002, EYE.z + 0.006] as const;
        put(new SphereGeometry(0.017, 8, 6), NAVY, pupil, (ball) => ball.scale.setX(0.5));
        const brow = new CatmullRomCurve3([
            new Vector3(side * 0.278, 0.215, -0.2),
            new Vector3(side * 0.282, 0.262, -0.15),
            new Vector3(side * 0.288, 0.252, -0.09),
            new Vector3(side * 0.298, 0.2, -0.045),
        ]);
        put(new TubeGeometry(brow, 10, 0.015, 5), NAVY, [0, 0, 0]);
        put(new SphereGeometry(1, 10, 8), NAVY, [side * 0.33, 0.07, -0.33], (fin) => {
            fin.scale.set(0.035, 0.026, 0.14);
            fin.rotation.set(-0.3, side * -0.45, 0);
        });
    }
}

export function addMonstro(pieces: Pieces): void {
    const put = pieces.group(PLACE.x, PLACE.z, 1, { turn: PLACE.turn });
    put(skin(BODY, hide), 'painted', [0, 0, 0]);
    put(
        skin(PALATE, () => new Color(GUMS), true),
        'painted',
        [0, 0, 0],
    );
    put(new BoxGeometry(0.5, 0.31, 0.02), THROAT, [0, 0.155, -0.16]);
    addLip(put);
    addTeeth(put);
    addSides(put);
    put(new SphereGeometry(0.02, 8, 4), NAVY, [0, HOLE.y - 0.008, HOLE.z]);
}

const placed = new Matrix4()
    .makeRotationY(PLACE.turn)
    .setPosition(new Vector3(PLACE.x, 0, PLACE.z));
export const MONSTRO_FOOTPRINT: Flat = [
    [-0.12, -0.74],
    [-0.34, -0.42],
    [-0.35, 0.12],
    [-0.12, 0.35],
    [0.12, 0.35],
    [0.35, 0.12],
    [0.34, -0.42],
    [0.12, -0.74],
].flatMap(([x = 0, z = 0]) => {
    const at = new Vector3(x, 0, z).applyMatrix4(placed);
    return [at.x, at.z];
});

// He blinks slowly every few seconds, and blows between two of the boats.
const [BLINK_EVERY, BLINK_LASTS] = [7, 1.5];
const [BLOWS_EVERY, BLOWS_LASTS, PUFFS, PUFF_LASTS] = [17, 1.8, 9, 2.2];

// From 0, with his eyes open, to 1.
function shut(seconds: number): number {
    const into = (seconds % BLINK_EVERY) / BLINK_LASTS;
    return into < 1 ? Math.min(1, Math.sin(into * Math.PI) * 1.6) : 0;
}

export function createMonstroLife(uniforms: Uniforms): {
    readonly object: Object3D;
    move(seconds: number): void;
} {
    const lids = new InstancedMesh(
        new SphereGeometry(1, 10, 8),
        litMaterial(uniforms, { surface: 'plain', colour: BLUE }),
        2,
    );
    lids.name = 'lids';
    const steam = createSteam(PUFFS, uniforms);
    steam.mesh.name = 'spout';
    const object = new Group().add(lids, steam.mesh);
    object.rotation.copy(new Euler(0, PLACE.turn, 0));
    object.position.set(PLACE.x, 0, PLACE.z);
    const [at, size, still, matrix] = [
        new Vector3(),
        new Vector3(),
        new Quaternion(),
        new Matrix4(),
    ];

    function blink(seconds: number): void {
        const high = EYE.radius * 1.15 * (0.25 + 0.75 * shut(seconds));
        [-1, 1].forEach((side, i) => {
            // The lid comes down from the brow, so its upper edge stays where it is.
            at.set(side * EYE.x, EYE.y + EYE.radius * 1.15 - high, EYE.z);
            size.set(EYE.radius * 0.72, high, EYE.radius * 1.15);
            lids.setMatrixAt(i, matrix.compose(at, still, size));
        });
        lids.instanceMatrix.needsUpdate = true;
    }

    function blow(seconds: number): void {
        for (let i = 0; i < PUFFS; i++) {
            const age = Math.max((seconds % BLOWS_EVERY) - (i / PUFFS) * BLOWS_LASTS, 0);
            const out = age > 0 && age < PUFF_LASTS;
            const fading = Math.min(1, (PUFF_LASTS - age) / 0.9);
            at.set(
                Math.sin(i * 2.4) * age * 0.035,
                HOLE.y + 0.2 * age ** 0.6,
                HOLE.z + Math.cos(i * 2.4) * age * 0.035,
            );
            size.setScalar(out ? (0.018 + age * 0.03) * fading : 0);
            steam.mesh.setMatrixAt(i, matrix.compose(at, still, size));
        }
        steam.mesh.instanceMatrix.needsUpdate = true;
        steam.tint();
    }

    function move(seconds: number): void {
        blink(seconds);
        blow(seconds);
    }
    // Between blinks and blows, which is how he stays for visitors who asked for less motion.
    move(BLINK_LASTS + PUFF_LASTS + BLOWS_LASTS);
    return { object, move };
}
