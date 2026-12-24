import {
    CapsuleGeometry,
    CylinderGeometry,
    Group,
    LatheGeometry,
    Mesh,
    SphereGeometry,
    SplineCurve,
    TorusGeometry,
    Vector2,
    Vector3,
    type BufferGeometry,
} from 'three';

import type { Vec3 } from '../astronomy';
import { createCel, type Cel, type StageLight } from './cel';
import type { Pose } from './conductor';
import { createMouth, faceParts, HEAD_SIZE } from './face';
import { createHose } from './hose';
import { createParts, drawn, painted } from './parts';

const BLACK = { paint: '#17151b', gloss: 1 };
const RED = { paint: '#e0281e', gloss: 0.35 };
const SHOE = { paint: '#e2a02c', gloss: 0.5 };
const GLOVE = { paint: '#ffffff' };
const GOLD = { paint: '#f0bd45', gloss: 0.8, inked: false };
const FLAT = Math.PI / 2;
const UP = new Vector3(0, 1, 0);

const ball = (sides = 14) => new SphereGeometry(1, sides, Math.round(sides * 0.7));
const ring = (radius: number, width: number) =>
    new TorusGeometry(radius, width, 8, 28).rotateX(FLAT);
const spun = (points: readonly (readonly [number, number])[], smooth = true) => {
    const outline = points.map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(smooth ? new SplineCurve(outline).getPoints(12) : outline, 26);
};

function podium(): BufferGeometry {
    const side = [
        [0, 0],
        [1.32, 0],
        [1.26, -0.1],
        [1.3, -0.16],
        [1.3, -0.52],
        [1.4, -0.6],
        [1.4, -0.72],
        [0, -0.72],
    ] as const;
    return createParts()
        .add(spun(side, false), { paint: '#a8231c', gloss: 0.3 })
        .add(ring(1.31, 0.035), GOLD, { at: [0, -0.17, 0] })
        .add(ring(1.4, 0.04), GOLD, { at: [0, -0.6, 0] })
        .build();
}

const shoe = () =>
    createParts()
        .add(ball(20), SHOE, { at: [0, 0.25, 0.24], size: [0.37, 0.27, 0.52] })
        .add(ball(20), SHOE, { at: [0, 0.27, -0.14], size: [0.25, 0.25, 0.3] })
        .add(ring(0.19, 0.065), SHOE, { at: [0, 0.5, -0.12] })
        .build();

function body(): BufferGeometry {
    const chest = [
        [0.02, 2.42],
        [0.2, 2.4],
        [0.33, 2.22],
        [0.43, 1.95],
        [0.5, 1.7],
        [0.52, 1.5],
    ] as const;
    const shorts = [
        [0.535, 1.7],
        [0.58, 1.58],
        [0.63, 1.36],
        [0.6, 1.14],
        [0.42, 0.98],
        [0.02, 0.94],
    ] as const;
    const leg = [
        [0.24, 0.26],
        [0.3, 0.1],
        [0.335, -0.12],
        [0.3, -0.13],
        [0.05, -0.1],
    ] as const;
    const parts = createParts().add(spun(chest), BLACK).add(spun(shorts), RED);
    for (const side of [-1, 1]) {
        parts.add(spun(leg), RED, { at: [side * 0.3, 0.98, 0], turned: [0, 0, side * 0.14] });
        const button = { at: [side * 0.22, 1.42, 0.575], size: [0.1, 0.135, 0.05] } as const;
        parts.add(ball(), { paint: '#fff6de' }, button);
    }
    return parts.build();
}

function glove(side: 1 | -1, holding: boolean): BufferGeometry {
    const parts = createParts()
        .add(ball(18), GLOVE, { at: [0, 0.2, 0], size: [0.225, 0.24, 0.16] })
        .add(ring(0.125, 0.062), GLOVE, { at: [0, -0.01, 0] });
    for (const finger of [-1, 0, 1]) {
        parts.add(new CapsuleGeometry(0.078, 0.16, 3, 8), GLOVE, {
            at: [finger * 0.145, holding ? 0.3 : 0.45, holding ? 0.14 : 0.02],
            turned: [holding ? 1.75 : -0.1, 0, -finger * (holding ? 0.1 : 0.34)],
        });
        const seam = { paint: '#17151b', inked: false };
        parts.add(new CapsuleGeometry(0.012, 0.11, 1, 5), seam, {
            at: [finger * 0.085, 0.2, -0.158],
        });
    }
    parts.add(new CapsuleGeometry(0.074, 0.13, 3, 8), GLOVE, {
        at: [-side * 0.24, 0.2, 0.07],
        turned: [holding ? 0.7 : 0, 0, side * (holding ? 0.35 : 0.95)],
    });
    if (holding) addBaton(parts);
    return parts.build();
}

function addBaton(parts: ReturnType<typeof createParts>): void {
    const held = { at: [0, 0.3, 0.17], turned: [0.35, 0, 0.42] } as const;
    const stick = new CylinderGeometry(0.018, 0.034, 1.35, 7);
    parts.add(stick, { paint: '#fffdf4' }, { at: [0, 0.62, 0] }, held);
    const grip = { at: [0, -0.06, 0], size: [0.06, 0.09, 0.06] } as const;
    parts.add(ball(), { paint: '#b5532a', gloss: 0.4 }, grip, held);
}

function headGroup(cel: Cel) {
    const mouth = createMouth();
    // The face is painted by position on a ball one unit across.
    const face = new Group().add(drawn(painted(ball(30), BLACK), cel, cel.head));
    face.scale.setScalar(HEAD_SIZE);
    const features = [faceParts(), ...mouth.map(({ geometry }) => geometry)].map((geometry) => {
        const mesh = new Mesh(geometry, cel.solid);
        mesh.frustumCulled = false;
        return mesh;
    });
    const head = new Group().add(face, ...features);
    head.position.y = 0.72;
    head.rotation.order = 'YXZ';
    return { head, open: (amount: number) => mouth.forEach((patch) => patch.open(amount)) };
}

// The ears stay round from every angle, as they do in the old cartoons.
function placeEars(ears: readonly Group[], { turn, head: { yaw, roll } }: Pose): void {
    const [sin, cos] = [Math.sin(turn + yaw), Math.cos(turn + yaw)];
    const tilt = roll * (cos < 0 ? -1 : 1);
    ears.forEach((ear, i) => {
        const side = i ? 1 : -1;
        const x = side * (0.74 - 0.12 * Math.abs(sin)) - sin * 0.2;
        const y = 0.72 - side * sin * 0.04;
        const z = -0.12 - 0.1 * Math.abs(sin) * side;
        const across = x * Math.cos(tilt) - y * Math.sin(tilt);
        ear.position.set(
            across * Math.cos(turn) - z * Math.sin(turn),
            0.72 + x * Math.sin(tilt) + y * Math.cos(tilt),
            across * Math.sin(turn) + z * Math.cos(turn),
        );
        ear.rotation.y = -turn;
    });
}

function createLimbs(cel: Cel) {
    const hoses = {
        legs: [createHose(0.09), createHose(0.09)],
        arms: [createHose(0.085), createHose(0.085)],
        tail: createHose(0.045, 0.55),
    };
    const show = ({ geometry }: { readonly geometry: BufferGeometry }) =>
        drawn(painted(geometry, BLACK), cel);
    return {
        legs: hoses.legs.map(show),
        others: [...hoses.arms, hoses.tail].map(show),
        bend({ body: { x }, steps, right, left, tail }: Pose): void {
            hoses.legs.forEach((leg, i) => {
                const side = i ? 1 : -1;
                const foot: Vec3 = [side * 0.5, 0.44 + (steps[i] ?? 0) * 0.25, 0];
                leg.bend(
                    [side * 0.3 + x, 0.95, 0],
                    [side * 0.34, 0.75, 0.05],
                    [side * 0.5, 0.62, 0.02],
                    foot,
                );
            });
            [right, left].forEach((hand, i) => {
                const side = i ? 1 : -1;
                const [hx, hy, hz] = hand;
                hoses.arms[i]?.bend(
                    [side * 0.36, 2.1, 0.02],
                    [side * 0.95, 1.72, 0.1],
                    [hx + side * 0.02, hy - 0.62, hz * 0.9],
                    hand,
                );
            });
            hoses.tail.bend(
                [0, 1.25, -0.5],
                [-0.2, 0.85, -1.15],
                [-0.95 + tail, 0.75, -1.3],
                [-1.15 + tail, 1.55 + tail * 0.5, -0.95],
            );
        },
    };
}

export function createFigure(light: StageLight) {
    const cel = createCel(light);
    const limbs = createLimbs(cel);
    const { head, open } = headGroup(cel);
    const ears = [0, 1].map(() => drawn(painted(ball(26).scale(0.52, 0.52, 0.2), BLACK), cel));
    const neck = new Group().add(head, ...ears);
    neck.position.y = 2.42;
    const hands = [drawn(glove(-1, true), cel), drawn(glove(1, false), cel)];
    const torso = new Group().add(drawn(body(), cel), neck, ...limbs.others, ...hands);
    const feet = [-1, 1].map((side) => {
        const foot = drawn(shoe(), cel);
        foot.position.set(side * 0.46, 0, 0.1);
        foot.rotation.y = side * 0.42;
        return foot;
    });
    const object = new Group().add(drawn(podium(), cel), torso, ...limbs.legs, ...feet);
    const along = new Vector3();
    return {
        object,
        show(pose: Pose): void {
            const width = 1 / Math.sqrt(pose.squash);
            object.rotation.y = pose.turn;
            torso.scale.set(width, pose.squash, width);
            torso.position.set(pose.body.x, pose.body.lift, 0);
            torso.rotation.z = pose.body.tilt;
            head.rotation.set(pose.head.pitch, pose.head.yaw, pose.head.roll);
            placeEars(ears, pose);
            cel.face.look.value.set(...pose.look);
            cel.face.blink.value = pose.blink;
            open(pose.mouth);
            feet.forEach((foot, i) => {
                const lift = pose.steps[i] ?? 0;
                foot.rotation.x = -lift * 2.2;
                foot.position.y = lift * 0.25;
            });
            limbs.bend(pose);
            [pose.right, pose.left].forEach((at, i) => {
                const hand = hands[i];
                along.set(pose.wrists[i] ?? 0, 1, i ? 0.12 : 0.28).normalize();
                hand?.position.set(...at);
                hand?.quaternion.setFromUnitVectors(UP, along);
                if (i) hand?.rotateY(-0.5);
            });
        },
    };
}
