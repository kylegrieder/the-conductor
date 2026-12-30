import {
    BoxGeometry,
    type CatmullRomCurve3,
    Color,
    CylinderGeometry,
    Float32BufferAttribute,
    Group,
    InstancedMesh,
    Matrix4,
    Quaternion,
    SphereGeometry,
    Vector3,
    type Mesh,
    type Object3D,
} from 'three';

import type { ResortMap } from '../map/types';
import { face } from './facing';
import { evenPace } from './even-pace';
import { instanced } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { monorailCurve, monorailPosts, POST_TOP } from './monorail-line';
import { createPieces } from './pieces';
import { shareNear } from './ride-hours';
import { sweep } from './sweep';

const TRAINS = ['#9c1b2a', '#1c4e7c', '#e2461e'].map((colour) => new Color(colour));
const CARS = 5;
const CAR_LENGTH = 0.74;
export const SPEED = 0.8;
// The middles of its platforms, in Tomorrowland and in Downtown Disney.
const STATIONS = [
    [21.1, -41.24],
    [-51.6, -3.7],
] as const;

function build(uniforms: Uniforms, draw: (put: ReturnType<typeof group>) => void): Mesh {
    const pieces = createPieces();
    draw(group(pieces));
    return pieces.build(uniforms);
}
const group = (pieces: ReturnType<typeof createPieces>) => pieces.group(0, 0);

// White parts take the colour of their train, so whatever stays white is drawn as trim.
const bodyParts = (uniforms: Uniforms) =>
    build(uniforms, (put) => {
        put(new BoxGeometry(0.3, 0.2, CAR_LENGTH * 0.94), '#ffffff', [0, 0.19, 0]);
        put(new BoxGeometry(0.305, 0.085, CAR_LENGTH * 0.86), '#2a2434', [0, 0.235, 0]);
        put(new BoxGeometry(0.24, 0.04, CAR_LENGTH * 0.94), '#e8e8e8', [0, 0.305, 0]);
        put(new BoxGeometry(0.22, 0.2, CAR_LENGTH), '#15141a', [0, 0.18, 0]);
    });
const trimParts = (uniforms: Uniforms) =>
    build(uniforms, (put) => {
        put(new BoxGeometry(0.31, 0.04, CAR_LENGTH * 0.94), '#b9bec4', [0, 0.155, 0]);
        put(new BoxGeometry(0.33, 0.055, CAR_LENGTH * 0.94), '#f0f0ec', [0, 0.065, 0]);
    });

// A round nose: tinted glass above, a white chin below.
function noseParts(uniforms: Uniforms): Mesh {
    const nose = new SphereGeometry(1, 14, 10).scale(0.152, 0.14, 0.3).toNonIndexed();
    const position = nose.getAttribute('position');
    const [glass, chin] = [new Color('#2a1f3a'), new Color('#f0f0ec')];
    const colours = Array.from({ length: position.count }, (_, i) =>
        (position.getY(i - (i % 3)) > -0.02 ? glass : chin).toArray(),
    ).flat();
    nose.setAttribute('color', new Float32BufferAttribute(colours, 3));
    return build(uniforms, (put) => put(nose, 'painted', [0, 0.19, 0]));
}

function fleet({ geometry, material }: Mesh, count: number, name: string): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    return mesh;
}

function createBeam(curve: CatmullRomCurve3, map: ResortMap, uniforms: Uniforms): Object3D {
    const length = curve.getLength();
    const beam = build(uniforms, (put) =>
        put(sweep(curve, Math.ceil(length / 0.3), 0.09, 0.14), '#d9d6cc', [0, 0, 0]),
    );
    const posts = instanced(
        new CylinderGeometry(0.1, 0.055, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
        litMaterial(uniforms, { surface: 'plain', colour: '#c6cfcb' }),
        monorailPosts(map).map(([x, z]) => ({ at: [x, 0, z], size: [1, POST_TOP, 1] })),
    );
    return new Group().add(beam, posts);
}

export interface Monorail {
    readonly object: Object3D;
    // At rest, a train stands at each station and the last one is put away.
    move(seconds: number, resting?: boolean): void;
}

export function createMonorail(map: ResortMap, uniforms: Uniforms): Monorail {
    const curve = evenPace(monorailCurve(map));
    const length = curve.getLength();
    const cars = TRAINS.length * CARS;
    const bodies = fleet(bodyParts(uniforms), cars, 'bodies');
    const trim = fleet(trimParts(uniforms), cars, 'trim');
    const noses = fleet(noseParts(uniforms), TRAINS.length * 2, 'noses');
    const matrix = new Matrix4();
    const [rotation, at, ahead] = [new Quaternion(), new Vector3(), new Vector3()];
    const whole = new Vector3(1, 1, 1);
    const placeAt = (distance: number) => {
        const along = (((distance / length) % 1) + 1) % 1;
        curve.getPointAt(along, at);
        curve.getTangentAt(along, ahead);
        face(rotation, ahead);
        return matrix.compose(at, rotation, whole);
    };
    TRAINS.forEach((colour, train) => {
        for (let car = 0; car < CARS; car++) bodies.setColorAt(train * CARS + car, colour);
    });
    const berths = STATIONS.map(
        (station) => shareNear(curve, station) * length + ((CARS - 1) / 2) * CAR_LENGTH,
    );
    function move(seconds: number, resting = false): void {
        TRAINS.forEach((_, train) => {
            const berth = berths[train];
            const running = seconds * SPEED + (train / TRAINS.length) * length;
            const front = resting ? (berth ?? 0) : running;
            whole.setScalar(resting && berth === undefined ? 0 : 1);
            for (let car = 0; car < CARS; car++) {
                const place = placeAt(front - car * CAR_LENGTH);
                bodies.setMatrixAt(train * CARS + car, place);
                trim.setMatrixAt(train * CARS + car, place);
            }
            const half = CAR_LENGTH * 0.47;
            noses.setMatrixAt(train * 2, placeAt(front + half));
            noses.setMatrixAt(train * 2 + 1, placeAt(front - (CARS - 1) * CAR_LENGTH - half));
        });
        for (const mesh of [bodies, trim, noses]) mesh.instanceMatrix.needsUpdate = true;
    }
    move(0);
    return { object: new Group().add(createBeam(curve, map, uniforms), bodies, trim, noses), move };
}
